# 01. `BASE_UNITS` 공유와 용어집 정리

Status: ready-for-agent
Type: task (AFK)
Blocked by: 없음

## 목적

기준 단위 표(`BaseUnit`, `BASE_UNITS`, `baseUnitLabel`)를 `packages/price`로 내려 계산기와 수집(`price-ingest`)이 같은 표를 쓰게 한다(스펙 Q6). 용어집의 `기준 단위` `_Avoid_`에 `단위가격`이 있어 새 도구 이름과 부딪히므로 둘을 구분한다.

## 할 일

- [ ] vitest 먼저: `packages/price/src/base-units.test.ts`
  - 6종(`100g`, `1kg`, `10kg`, `1개`, `30구`, `1L`)의 `base_unit` · `base_unit_qty`
  - `baseUnitLabel("g", 100) === "100g"`, 표에 없는 조합은 `"{qty}{unit}"`
  - `lookupBaseUnit("100g")`는 표의 값, 표에 없는 문자열은 null
  - `packages/price-ingest/src/catalog/snapshot.json`의 모든 품종 `unit`이 표에 있다(스냅숏 전수)
- [ ] `packages/price/src/base-units.ts`: `BaseUnit`, `BASE_UNITS`, `baseUnitLabel`, `lookupBaseUnit`, `isBaseUnit`
- [ ] `packages/price-ingest/src/catalog/types.ts`는 `@workspace/price/base-units`에서 re-export(`UNIT_RULES` · `unitRuleOf`는 수집 규칙이라 그대로 둔다)
- [ ] `grocery-price/GLOSSARY.md`: `단위가격` 정의를 더하고, `기준 단위`의 `_Avoid_`에서 `단위가격`을 빼 둘의 차이를 적는다
- [ ] `docs/project-structure.md`에 새 파일을 적는다

## 완료 기준

- `price-ingest`와 `price`가 같은 `BASE_UNITS`를 쓴다(정의는 한 곳).
- 스냅숏 전수 테스트 포함 `pnpm test`, 루트 `pnpm typecheck` · `pnpm lint` 통과.

## Comments
