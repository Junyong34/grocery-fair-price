// 카탈로그 모양 (catalog-scale/04, ADR 0005). 원본은 운영 DB의 price 표이고, snapshot.json은 그 사본이다
// (catalog export가 쓰고 catalog import가 읽는다). 사람이 읽는 표는 grocery-price/docs/30-data/variety-list.md.
//
// 원천 키 표기 (규격마다):
//   KAMIS  `품목-품종-등급` (구분 01 소매만). 품종 `*`는 철마다 바뀌는 코드 (배추·무)
//   축평원 `축종-품목코드-구분명`
//   참가격 goodId (신선식품만, 가공식품은 품종에 잇지 않는다)

import { BASE_UNITS, type BaseUnit } from "@workspace/price/base-units"

// 기준 단위 표는 packages/price/src/base-units.ts가 단일 출처다(unit-price-calculator/01). 수집 코드는 여기서 그대로 읽는다.
export { BASE_UNITS, baseUnitLabel, type BaseUnit } from "@workspace/price/base-units"

export type CategoryDef = { slug: string; name: string }
export type ItemDef = { slug: string; name: string; category: string }

export type SpecDef = {
  slug: string
  name: string
  kamis?: readonly string[]
  ekape?: readonly string[]
  chamga?: readonly number[]
}

export type VarietyDef = {
  slug: string
  name: string
  item: string
  unit: BaseUnit
  status?: "hidden" // 없으면 활성. 숨긴 품종은 화면에 나오지 않지만 관측값·집계가 가리킬 수 있어 지우지 않는다
  specs: readonly SpecDef[] // 첫째가 기본 규격
  seasonal?: readonly string[] // packages/seasonal의 품종 id
  // brand: 매장의 같은 품종 안에서도 품종(쌀의 신동진 · 고시히카리 등) · 브랜드 · 도정일마다 값이 크게 달라
  // 시세 하나로 "이 쌀이 싸다"를 말할 수 없다. 판정은 그대로 두고 화면이 안내 한 줄을 붙인다 (judgment.md 5-3)
  spread?: "brand"
}

// 규격에 잇지 않는 원천 키. ignore: 일부러 잇지 않는다. hold: 근거가 없어 미룬다(pending으로 둔다)
export type CatalogException = { source: "kamis" | "ekape" | "chamga"; key: string; action: "ignore" | "hold"; reason: string }

// 출처 분류 → 카테고리 (price.category_source_map, catalog-scale/05). 새 원천 키·상품의 카테고리를 먼저 정한다.
//   code: 참가격 AL 소분류, KAMIS 부류(ctgry_cd), 축평원 축종(judgeKind). name: 출처 분류 이름 그대로
//   item: 이 출처 분류가 곧 한 품목이면 그 품목. note: 예외나 이유
export type SourceCategoryDef = { source: "kamis" | "ekape" | "chamga"; code: string; name: string; category: string; item?: string; note?: string }

export type CatalogSnapshot = {
  categories: readonly CategoryDef[]
  items: readonly ItemDef[]
  varieties: readonly VarietyDef[]
  exceptions: readonly CatalogException[]
  sourceCategories: readonly SourceCategoryDef[]
}

// 기준 단위 계열마다 단위 규칙 하나 (같은 계열 안에서만 나눈다, pipeline 3-1)
export const UNIT_RULES = [
  { rule_code: "retail-g", from_unit: "g" },
  { rule_code: "retail-ea", from_unit: "ea" },
  { rule_code: "retail-ml", from_unit: "ml" },
] as const

export function unitRuleOf(unit: BaseUnit): string {
  return `retail-${BASE_UNITS[unit].base_unit}`
}
