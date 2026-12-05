# 01. `BASE_UNITS` 공유와 용어집 정리

Status: resolved (2026-12-05)
Type: task (AFK)
Blocked by: 없음

## 목적

기준 단위 표(`BaseUnit`, `BASE_UNITS`, `baseUnitLabel`)를 `packages/price`로 내려 계산기와 수집(`price-ingest`)이 같은 표를 쓰게 한다(스펙 Q6). 용어집의 `기준 단위` `_Avoid_`에 `단위가격`이 있어 새 도구 이름과 부딪히므로 둘을 구분한다.

## 할 일

- [x] vitest 먼저: `packages/price/src/base-units.test.ts`
  - 6종(`100g`, `1kg`, `10kg`, `1개`, `30구`, `1L`)의 `base_unit` · `base_unit_qty`
  - `baseUnitLabel("g", 100) === "100g"`, 표에 없는 조합은 `"{qty}{unit}"`
  - `lookupBaseUnit("100g")`는 표의 값, 표에 없는 문자열은 null
  - `packages/price-ingest/src/catalog/snapshot.json`의 모든 품종 `unit`이 표에 있다(스냅숏 전수)
- [x] `packages/price/src/base-units.ts`: `BaseUnit`, `BASE_UNITS`, `baseUnitLabel`, `lookupBaseUnit`, `isBaseUnit`
- [x] `packages/price-ingest/src/catalog/types.ts`는 `@workspace/price/base-units`에서 re-export(`UNIT_RULES` · `unitRuleOf`는 수집 규칙이라 그대로 둔다)
- [x] `grocery-price/GLOSSARY.md`: `단위가격` 정의를 더하고, `기준 단위`의 `_Avoid_`에서 `단위가격`을 빼 둘의 차이를 적는다
- [x] `docs/project-structure.md`에 새 파일을 적는다

## 완료 기준

- `price-ingest`와 `price`가 같은 `BASE_UNITS`를 쓴다(정의는 한 곳).
- 스냅숏 전수 테스트 포함 `pnpm test`, 루트 `pnpm typecheck` · `pnpm lint` 통과.

## Comments

2026-12-05 한 일
- `packages/price/src/base-units.ts`: `BaseUnit`, `BaseUnitSpec`, `BASE_UNITS`, `isBaseUnit`, `lookupBaseUnit`, `baseUnitLabel`. 테스트 먼저(`base-units.test.ts` 4개).
- `price-ingest` `catalog/types.ts`는 `BASE_UNITS` · `baseUnitLabel` · `BaseUnit`을 `@workspace/price/base-units`에서 다시 내보낸다. `UNIT_RULES` · `unitRuleOf`는 수집 규칙이라 그대로 뒀다. 부르는 곳(`catalog/db.ts`, `judgment/cli.ts`)은 그대로다.
- 스냅숏 전수 테스트는 `packages/price` 테스트가 `../../price-ingest/src/catalog/snapshot.json`을 직접 읽는다(테스트에서만, 패키지 의존은 없음). 02의 `1개` 42종 매핑 테스트도 같은 방식으로 쓴다.
- `GLOSSARY.md`: `단위가격`을 더하고 `기준 단위`의 `_Avoid_`에서 `단위가격`을 뺐다. 둘의 차이(계산 결과 vs 품종마다 정해진 비교 단위)를 적었다.
- `docs/project-structure.md`: `packages/price` 표에 `base-units.ts`, `price-ingest` catalog 줄에 다시 내보냄.

확인: `node`로 `price-ingest/src/catalog/types.ts`를 바로 불러 `baseUnitLabel("g", 100) === "100g"`(수집 CLI가 타입 스트리핑으로 도는 방식). 루트 `typegen` · `typecheck` · `lint`(오류 0, ui 기존 경고 4) · `test`(price 139, price-ingest 403, web 377, seasonal 413) 통과.

하지 않은 것: DB를 건드리지 않아 `pnpm db:test`는 돌리지 않았다.
