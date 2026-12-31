# 14. 참가격 관측값 4 조사일 보존과 observation 압축

Status: resolved (2026-12-31 운영 적용)
Type: task
Blocked by: 없음

## 목적

2026-12-31 운영 DB 386MB 중 `observation`이 258MB다. 참가격 보관을 6 조사일에서 4 조사일로 줄이고, 지운 자리를 파일 크기로 돌려받는다. 사용자 결정 (2026-12-31). KAMIS 90일은 이번에 바꾸지 않는다.

## 할 일

- [x] 마이그레이션 `20261231000100_price_chamga_keep_4.sql`: `purge_expired_observations`의 조사일 수 6 → 4, 주석
- [x] 테스트(`loading.db.test.ts`)와 문서의 보존 기간
- [x] (운영, 소유자) `pnpm exec supabase db push`
- [x] (운영) `pnpm --filter @workspace/price-ingest run purge --dry-run`으로 참가격 지울 행 수를 본 뒤 `run purge`
- [x] (운영, 소유자) 수집이 돌지 않는 시간에 `vacuum full analyze price.observation;` 한 번. 트랜잭션 밖에서 돌린다. 도는 동안 표가 잠겨 수집·판정이 기다린다. 웹 화면은 이 표를 읽지 않는다
- [x] (운영) `pnpm --filter @workspace/price-ingest run size`로 앞뒤 크기를 기록

## 순서를 지킬 것

압축을 먼저 하면 정리로 생긴 빈자리가 다시 남는다. 마이그레이션 → 정리 → 압축 순서다.

## Comments

**2026-12-31 (코드)**

- 로컬 Supabase에서 `pnpm db:test` 258개 통과, `vacuum full analyze price.observation` 실행됨. `pnpm typecheck`·`lint`·`test` 통과.
- `price-ingest test:db`는 6개 파일에서 테스트 8개가 실패한다. 이 마이그레이션을 빼고 DB를 새로 만들어도 **같은 테스트가 똑같이 실패**해 이번 변경 때문이 아니다. 고치지 않았다(예: `db-size.db.test.ts`는 12-09에 450으로 올린 문턱을 아직 400으로 기대한다).

**2026-12-31 (운영 적용)**

- 마이그레이션 → `purge` → `vacuum full analyze` 순서로 적용. DB 391MB → **250MB**, `observation` 258MB → **117MB**. 압축은 약 11초.
- 참가격 10-09·10-23 조사분 189,866행을 지웠다. 남은 조사일은 11-06, 11-20, 12-04, 12-18. 지운 두 날의 상품 요약은 남아 있다.
- 기존 주간 정리 몫(KAMIS 90일 밖 15,644행, 182일 밖 시세 요약 758행)도 함께 지워졌다.
- 현재 판정 행은 앞뒤 모두 132. 화면은 직접 열어 보지 않았다.
- 발견: 12-18 참가격 조사분이 36,114행으로 다른 조사일(약 8.7만~9.5만)의 절반이 안 된다. 작업 전부터 그랬고 원인은 확인하지 않았다.
