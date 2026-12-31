# 14. 참가격 관측값 4 조사일 보존과 observation 압축

Status: ready-for-human (코드는 끝남. 운영 적용과 압축이 남음)
Type: task
Blocked by: 없음

## 목적

2026-12-31 운영 DB 386MB 중 `observation`이 258MB다. 참가격 보관을 6 조사일에서 4 조사일로 줄이고, 지운 자리를 파일 크기로 돌려받는다. 사용자 결정 (2026-12-31). KAMIS 90일은 이번에 바꾸지 않는다.

## 할 일

- [x] 마이그레이션 `20261231000100_price_chamga_keep_4.sql`: `purge_expired_observations`의 조사일 수 6 → 4, 주석
- [x] 테스트(`loading.db.test.ts`)와 문서의 보존 기간
- [ ] (운영, 소유자) `pnpm exec supabase db push`
- [ ] (운영) `pnpm --filter @workspace/price-ingest run purge --dry-run`으로 참가격 지울 행 수를 본 뒤 `run purge`
- [ ] (운영, 소유자) 수집이 돌지 않는 시간에 `vacuum full analyze price.observation;` 한 번. 트랜잭션 밖에서 돌린다. 도는 동안 표가 잠겨 수집·판정이 기다린다. 웹 화면은 이 표를 읽지 않는다
- [ ] (운영) `pnpm --filter @workspace/price-ingest run size`로 앞뒤 크기를 기록

## 순서를 지킬 것

압축을 먼저 하면 정리로 생긴 빈자리가 다시 남는다. 마이그레이션 → 정리 → 압축 순서다.

## Comments

**2026-12-31 (코드)**

- 로컬 Supabase에서 `pnpm db:test` 258개 통과, `vacuum full analyze price.observation` 실행됨. `pnpm typecheck`·`lint`·`test` 통과.
- `price-ingest test:db`는 6개 파일에서 테스트 8개가 실패한다. 이 마이그레이션을 빼고 DB를 새로 만들어도 **같은 테스트가 똑같이 실패**해 이번 변경 때문이 아니다. 고치지 않았다(예: `db-size.db.test.ts`는 12-09에 450으로 올린 문턱을 아직 400으로 기대한다).
- 확인하지 못한 것: 운영에서 실제로 줄어드는 크기. 추정은 정리 약 40MB, 압축으로 이미 있던 빈자리 약 50~70MB.
