-- 참가격 관측값 보존을 최근 6 조사일에서 4 조사일로 줄인다 (catalog-scale/14, pipeline 3-9 보관 2).
-- 2026-12-31 운영 386MB 중 observation이 258MB다. 참가격 조사일 하나가 약 9만~10만 행이라 둘을 빼면 약 40MB가 준다.
-- 화면용 계산(판정 배치)은 42일 안의 가장 최근 조사일만 읽는다. 지운 날은 상품 요약과 원본 파일(Storage)로 남는다.
-- 바뀐 것은 참가격 조사일 수(6 → 4)뿐이고, 안전장치(그날 요약이 있을 때만 지운다)와 KAMIS 90일은 20261026000100 그대로다.
-- 지운 자리는 파일 크기로 돌아오지 않는다. 줄이려면 정리 뒤 소유자 접속으로 vacuum full을 한 번 돌린다 (트랜잭션 안에서 못 돌려 여기 두지 않는다).
create or replace function price.purge_expired_observations(
  p_today date default (now() at time zone 'Asia/Seoul')::date
)
returns table (source text, deleted bigint)
language plpgsql
set search_path = ''
as $$
declare
  v_chamga_keep_from date;
  v_count bigint;
begin
  delete from price.observation o
  using price.source_item si
  where si.id = o.source_item_id and si.source = 'kamis'
    and o.obs_date < p_today - 90
    and (
      exists (select 1 from price.daily_quote q where q.obs_date = o.obs_date and 'kamis' = any(q.sources))
      or not exists (
        select 1 from price.observation k
          join price.source_item ks on ks.id = k.source_item_id and ks.source = 'kamis'
          join price.source_code_map m on m.source_item_id = k.source_item_id and m.status = 'mapped' and m.role = 'primary'
           and daterange(m.valid_from, m.valid_to) @> k.obs_date
         where k.obs_date = o.obs_date and k.price_per_base is not null)
    );
  get diagnostics v_count = row_count;
  source := 'kamis'; deleted := v_count;
  return next;

  -- 최근 4 조사일 중 가장 이른 날. 조사일이 4개보다 적으면 지우지 않는다.
  select min(d.obs_date) into v_chamga_keep_from
  from (
    select distinct o.obs_date
    from price.observation o
    join price.source_item si on si.id = o.source_item_id
    where si.source = 'chamga' and o.obs_date <= p_today
    order by o.obs_date desc
    limit 4
  ) d
  having count(*) = 4;

  v_count := 0;
  if v_chamga_keep_from is not null then
    delete from price.observation o
    using price.source_item si
    where si.id = o.source_item_id and si.source = 'chamga'
      and o.obs_date < v_chamga_keep_from
      and exists (select 1 from price.product_daily_summary s where s.obs_date = o.obs_date);
    get diagnostics v_count = row_count;
  end if;
  source := 'chamga'; deleted := v_count;
  return next;
end
$$;

revoke execute on function price.purge_expired_observations(date) from public, anon, authenticated;
grant execute on function price.purge_expired_observations(date) to ingest_writer;

comment on function price.purge_expired_observations(date) is '주 1회 보존 정리: KAMIS 관측값은 p_today − 90일보다 오래된 것(그날 KAMIS 시세 요약이 있거나 대표로 집계될 행이 없는 날만), 참가격은 최근 4 조사일보다 오래된 것(그 조사일의 상품 요약이 있는 날만)을 지운다. 축평원은 건드리지 않는다. 출처별 지운 행 수를 돌려준다. ingest_writer만 실행 (3-9)';

comment on table price.observation is '가격 관측 한 건: 한 번의 조사에서 나온 가격 하나. 세 출처가 같은 표에 들어간다. 보존: KAMIS 90일, 참가격 4 조사일, 축평원 영구 (3-3, 3-9)';
