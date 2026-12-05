import { describe, expect, it } from "vitest"

// 카탈로그 사본(price-ingest)은 테스트에서만 읽는다. 이 패키지는 price-ingest에 기대지 않는다.
import snapshot from "../../price-ingest/src/catalog/snapshot.json"

import { BASE_UNITS, baseUnitLabel, isBaseUnit, lookupBaseUnit } from "./base-units"

describe("기준 단위 표", () => {
  it("6종의 내부 단위와 수량", () => {
    expect(BASE_UNITS).toEqual({
      "100g": { base_unit: "g", base_unit_qty: 100 },
      "1kg": { base_unit: "g", base_unit_qty: 1000 },
      "10kg": { base_unit: "g", base_unit_qty: 10000 },
      "1개": { base_unit: "ea", base_unit_qty: 1 },
      "30구": { base_unit: "ea", base_unit_qty: 30 },
      "1L": { base_unit: "ml", base_unit_qty: 1000 },
    })
  })

  it("baseUnitLabel: DB의 (단위, 수량)을 표시 이름으로, 표에 없으면 그대로 잇는다", () => {
    expect(baseUnitLabel("g", 100)).toBe("100g")
    expect(baseUnitLabel("g", 10000)).toBe("10kg")
    expect(baseUnitLabel("ea", 30)).toBe("30구")
    expect(baseUnitLabel("ml", 1000)).toBe("1L")
    expect(baseUnitLabel("g", 500)).toBe("500g")
  })

  it("lookupBaseUnit · isBaseUnit: 표시 이름으로 찾고, 표에 없으면 null", () => {
    expect(lookupBaseUnit("100g")).toEqual({ base_unit: "g", base_unit_qty: 100 })
    expect(lookupBaseUnit("30구")).toEqual({ base_unit: "ea", base_unit_qty: 30 })
    expect(lookupBaseUnit("1포기")).toBeNull()
    expect(lookupBaseUnit("constructor")).toBeNull()
    expect(isBaseUnit("1L")).toBe(true)
    expect(isBaseUnit("500g")).toBe(false)
  })

  it("카탈로그 사본의 모든 품종 기준 단위가 표에 있다", () => {
    const missing = snapshot.varieties.filter((variety) => !isBaseUnit(variety.unit)).map((variety) => `${variety.slug}: ${variety.unit}`)
    expect(missing).toEqual([])
    expect(new Set(snapshot.varieties.map((variety) => variety.unit))).toEqual(new Set(Object.keys(BASE_UNITS)))
  })
})
