# 03. `CalculatorVariety` 스키마와 `listCalculatorVarieties()` DB 쿼리

Status: ready-for-agent
Type: task (AFK)
Blocked by: 01

## 목적

계산기의 시세 비교가 판정에 필요한 필드(`band`, `priceSpread` 등)를 목록 한 번으로 읽게 한다(스펙 Q11, 3장). DB 스키마와 수집 배치는 바꾸지 않는다.

## 할 일

- [ ] `packages/price/src/schema.ts`: `calculatorVarietySchema`(`varietyDetailSchema.pick`, 스펙 3장 16필드), `CALCULATOR_VARIETY_KEYS`. `types.ts`에 `CalculatorVariety`. `schema.test.ts`에 키 목록 테스트
- [ ] `apps/web/features/price/data/queries/list-calculator-varieties.ts`: `price.current_judgment`에서 `CALCULATOR_VARIETY_KEYS`만 읽어 검사, 어긋난 행은 로그 후 제외. 순서는 `readVarieties`와 같다
- [ ] `queries.db.test.ts`: 정상 행(키 목록), 누락 키 행 제외 + 로그, 빈 목록(현재 묶음의 행이 없을 때 `[]`). `web_reader`로 읽는다
- [ ] `price-source.ts` · `db-source.ts`: `listCalculatorVarieties()` (`"use cache"`, `cacheLife("hours")`)
- [ ] 직렬화 크기 실측(로컬 DB 기준 JSON 바이트, 행 수)을 Comments에 적는다
- [ ] `docs/project-structure.md`에 새 쿼리 파일

## 완료 기준

- `pnpm db:start` 뒤 `pnpm db:test` 통과, 루트 `pnpm typecheck` · `pnpm lint` · `pnpm test` 통과.

## Comments
