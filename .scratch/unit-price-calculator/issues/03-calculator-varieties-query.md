# 03. `CalculatorVariety` 스키마와 `listCalculatorVarieties()` DB 쿼리

Status: ready-for-human (2026-12-06, 코드 커밋됨 · `pnpm db:test`만 남음, 로컬 Docker DB 사용 불가)
Type: task (AFK)
Blocked by: 01

## 목적

계산기의 시세 비교가 판정에 필요한 필드(`band`, `priceSpread` 등)를 목록 한 번으로 읽게 한다(스펙 Q11, 3장). DB 스키마와 수집 배치는 바꾸지 않는다.

## 할 일

- [x] `packages/price/src/schema.ts`: `calculatorVarietySchema`(`varietyDetailSchema.pick`, 스펙 3장 16필드), `CALCULATOR_VARIETY_KEYS`. `types.ts`에 `CalculatorVariety`. `schema.test.ts`에 키 목록 테스트
- [x] `apps/web/features/price/data/queries/list-calculator-varieties.ts`: `price.current_judgment`에서 `CALCULATOR_VARIETY_KEYS`만 읽어 검사, 어긋난 행은 로그 후 제외. 순서는 `readVarieties`와 같다
- [ ] `queries.db.test.ts` (테스트는 썼다. 실행 못 함): 정상 행(키 목록), 누락 키 행 제외 + 로그, 빈 목록(현재 묶음의 행이 없을 때 `[]`). `web_reader`로 읽는다
- [x] `price-source.ts` · `db-source.ts`: `listCalculatorVarieties()` (`"use cache"`, `cacheLife("hours")`)
- [x] 직렬화 크기 실측(로컬 DB 기준 JSON 바이트, 행 수)을 Comments에 적는다
- [x] `docs/project-structure.md`에 새 쿼리 파일

## 완료 기준

- `pnpm db:start` 뒤 `pnpm db:test` 통과, 루트 `pnpm typecheck` · `pnpm lint` · `pnpm test` 통과.

## Comments

2026-12-06 한 일
- `packages/price/src/schema.ts`: `calculatorVarietySchema`(스펙 3장 16필드), `CALCULATOR_VARIETY_KEYS`. `types.ts`에 `CalculatorVariety`. `schema.test.ts`에 키 목록(목록 키 + `band` · `priceSpread`) · `band` 필수 테스트.
- `queries/list-varieties.ts`: SQL과 어긋난 행 처리를 `readJudgmentRows(sql, keys, schema, label)`로 빼고, `readVarieties`와 새 `queries/list-calculator-varieties.ts`의 `readCalculatorVarieties`가 같이 쓴다. web은 zod를 직접 의존하지 않아 스키마는 `safeParse` 모양만 받는 구조 타입이다.
- `price-source.ts` · `db-source.ts`: `listCalculatorVarieties()`(`"use cache"`, `cacheLife("hours")`).
- `queries.db.test.ts`: 목록과 같은 행 · 순서 · 계산기 키만, `band` 빠진 행 제외 + 로그, 현재 묶음이 없으면(`judgment_current` 삭제 후 되돌림) 빈 목록. 크기 로그.
- `docs/project-structure.md`: `schema.ts` · `data/` 줄.

직렬화 크기 실측(운영 DB, `web_reader` 읽기 전용, 2026-12-06): 131행 모두 스키마 통과, **44,478바이트**(같은 행의 목록 키만은 40,446바이트, +10%). 기준 단위는 6종(`100g` · `1kg` · `10kg` · `1개` · `30구` · `1L`)뿐, 브랜드 편차 4종(rice · glutinous-rice · brown-rice · mixed-grains), 평소가 없음 32행.

확인
- 루트 `typecheck` · `lint` · `test` 통과.
- 04 화면을 운영 DB로 빌드(`next build`)해 선택기가 이 쿼리의 행으로 삼겹살 · 계란 · 애호박을 찾고 판정까지 내는 것을 봤다.

확인하지 못한 것 (사람이 할 일)
- **`pnpm db:test`를 돌리지 못했다.** Docker Desktop이 꺼져 있어 띄웠는데 Supabase 이미지(그리고 `hello-world`)를 받는 단계에서 40분 넘게 멈췄고, 재시작 뒤에는 `docker info`가 500을 낸다. Docker를 고친 뒤 `pnpm db:start` → `pnpm db:test`를 돌려 위 세 테스트가 통과하면 이 티켓을 `resolved`로 바꾼다.
- 2026-12-06 사용자: 이제 로컬 Docker DB는 쓸 수 없다. 그래서 `ready-for-human`이다. `pnpm db:test`를 돌릴 수 있는 환경(로컬 Supabase 또는 CI)이 생기면 `queries.db.test.ts`의 `readCalculatorVarieties` 세 테스트를 확인하고 `resolved`로 바꾼다.
