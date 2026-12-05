// 기준 단위 표의 단일 출처(GLOSSARY: 기준 단위). 수집(price-ingest catalog/types.ts)이 여기서 다시 내보내고,
// 단위가격 계산기(unit-price.ts)가 품종 시세와 견줄 때 같은 표를 쓴다. 규칙은 grocery-price/docs/30-data/variety-list.md 규칙 5.
// 판정 payload의 baseUnit 문자열("100g", "1개")은 이 표의 키다(price-ingest judgment가 baseUnitLabel로 만든다).

/** 기준 단위 표시 이름. */
export type BaseUnit = "100g" | "1kg" | "10kg" | "1개" | "30구" | "1L"

/** DB에 저장하는 기준 단위: 단위(g · ea · ml)와 그 수량. */
export type BaseUnitSpec = { base_unit: "g" | "ea" | "ml"; base_unit_qty: number }

export const BASE_UNITS: Record<BaseUnit, BaseUnitSpec> = {
  "100g": { base_unit: "g", base_unit_qty: 100 },
  "1kg": { base_unit: "g", base_unit_qty: 1000 },
  "10kg": { base_unit: "g", base_unit_qty: 10000 },
  "1개": { base_unit: "ea", base_unit_qty: 1 },
  "30구": { base_unit: "ea", base_unit_qty: 30 },
  "1L": { base_unit: "ml", base_unit_qty: 1000 },
}

/** 표시 이름이 기준 단위 표에 있나. */
export function isBaseUnit(label: string): label is BaseUnit {
  return Object.hasOwn(BASE_UNITS, label)
}

/** 표시 이름의 기준 단위. 표에 없으면 null. */
export function lookupBaseUnit(label: string): BaseUnitSpec | null {
  return isBaseUnit(label) ? BASE_UNITS[label] : null
}

/** DB의 (단위, 수량) → 표시 이름("g", 100 → "100g"). 표에 없으면 수량과 단위를 그대로 잇는다. */
export function baseUnitLabel(baseUnit: string, qty: number): string {
  return (Object.entries(BASE_UNITS) as [BaseUnit, BaseUnitSpec][]).find(
    ([, u]) => u.base_unit === baseUnit && u.base_unit_qty === qty,
  )?.[0] ?? `${qty}${baseUnit}`
}
