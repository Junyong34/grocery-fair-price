import { describe, expect, it } from "vitest"

// 카탈로그 사본(price-ingest)은 테스트에서만 읽는다(base-units.test.ts와 같다).
import snapshot from "../../price-ingest/src/catalog/snapshot.json"

import { PRICE_COPY } from "./copy"
import { detailPicture } from "./detail-picture"
import type { VarietyDetail } from "./types"
import type { VarietyComparisonSubject } from "./unit-price"
import {
  allowedUnitsFor,
  calcUnitPrice,
  calculatorSearchIndex,
  COUNT_VARIETY_UNITS,
  compareItems,
  compareWithVariety,
  convertAmountOnUnitChange,
  formatAmount,
  formatUnitPrice,
  myPriceDefault,
  myPriceFromInput,
  parseAmount,
  parsePackCount,
  parsePrice,
  sanitizeDecimal,
  sanitizePrice,
  varietyUnitLabel,
} from "./unit-price"

const item = (price: number, amount: number, unit: Parameters<typeof calcUnitPrice>[0]["unit"], packCount = 1) => ({ price, amount, unit, packCount })

describe("입력 읽기", () => {
  it("가격: 쉼표를 받고, 0 · 음수 · 빈 값 · 1억 초과는 null", () => {
    expect(parsePrice("15,800")).toBe(15800)
    expect(parsePrice("100000000")).toBe(100_000_000)
    expect(parsePrice("100000001")).toBeNull()
    expect(parsePrice("0")).toBeNull()
    expect(parsePrice("")).toBeNull()
    expect(parsePrice("-5")).toBeNull()
  })

  it("가격 입력칸: 숫자만 남기고 세 자리마다 쉼표", () => {
    expect(sanitizePrice("15800")).toBe("15,800")
    expect(sanitizePrice("1a5,8.0 0")).toBe("15,800")
    expect(sanitizePrice("0012")).toBe("12")
    expect(sanitizePrice("")).toBe("")
  })

  it("용량: 소수를 받고 입력 중간 상태(\"1.\")를 깨지 않는다", () => {
    expect(sanitizeDecimal("1.")).toBe("1.")
    expect(sanitizeDecimal("1.5.2")).toBe("1.52")
    // 쉼표는 천 단위 구분으로 본다("1,500g")
    expect(sanitizeDecimal("1,500")).toBe("1500")
    expect(sanitizeDecimal("abc600g")).toBe("600")
    expect(parseAmount("1.")).toBe(1)
    expect(parseAmount("1.8")).toBe(1.8)
    expect(parseAmount("0")).toBeNull()
    expect(parseAmount(".")).toBeNull()
    expect(parseAmount("")).toBeNull()
  })

  it("묶음 수: 빈 값 · 1 미만 · 정수가 아니면 1", () => {
    expect(parsePackCount("")).toBe(1)
    expect(parsePackCount("0")).toBe(1)
    expect(parsePackCount("5")).toBe(5)
    expect(parsePackCount("2.5")).toBe(1)
  })
})

describe("calcUnitPrice", () => {
  it("무게는 100g당, kg는 g로 바꾼다", () => {
    const pork = calcUnitPrice(item(15800, 600, "g"))!
    expect(pork).toMatchObject({ dimension: "weight", totalBase: 600, per: { qty: 100, unit: "g" }, perPack: null })
    expect(pork.raw).toBeCloseTo(2633.33, 2)
    expect(calcUnitPrice(item(15000, 1.5, "kg"))!.raw).toBe(1000)
  })

  it("부피는 100ml당, 묶음 수를 곱하고 묶음당 가격을 함께 낸다", () => {
    const milk = calcUnitPrice(item(4980, 900, "ml", 2))!
    expect(milk).toMatchObject({ dimension: "volume", totalBase: 1800, perPack: 2490 })
    expect(milk.raw).toBeCloseTo(276.67, 2)
    expect(calcUnitPrice(item(3000, 1.8, "L"))!.totalBase).toBe(1800)
  })

  it("길이는 10m당", () => {
    const tissue = calcUnitPrice(item(9900, 30, "m", 30))!
    expect(tissue).toMatchObject({ dimension: "length", totalBase: 900, per: { qty: 10, unit: "m" } })
    expect(tissue.raw).toBe(110)
  })

  it("수량 단위는 1단위당(매는 10매당), 묶음당 가격은 내지 않는다", () => {
    expect(calcUnitPrice(item(4980, 15, "gu"))).toMatchObject({ dimension: "count", unit: "gu", raw: 332, per: { qty: 1, unit: "gu" } })
    expect(calcUnitPrice(item(3000, 100, "mae"))).toMatchObject({ raw: 300, per: { qty: 10, unit: "mae" } })
    expect(calcUnitPrice(item(6000, 3, "ea", 2))).toMatchObject({ totalBase: 6, raw: 1000, perPack: null })
  })

  it("값이 잘못되면 계산하지 않는다", () => {
    expect(calcUnitPrice(item(0, 600, "g"))).toBeNull()
    expect(calcUnitPrice(item(1000, 0, "g"))).toBeNull()
    expect(calcUnitPrice(item(1000, -1, "g"))).toBeNull()
    expect(calcUnitPrice(item(Number.NaN, 1, "g"))).toBeNull()
    expect(calcUnitPrice(item(100_000_001, 1, "g"))).toBeNull()
  })

  it("단위가격은 반올림하지 않는다", () => {
    expect(calcUnitPrice(item(10, 3, "ea"))!.raw).toBeCloseTo(3.3333, 4)
  })
})

describe("formatUnitPrice", () => {
  it("10원 이상은 정수, 10원 미만은 소수 첫째 자리", () => {
    expect(formatUnitPrice(2633.33)).toBe("2,633")
    expect(formatUnitPrice(2633.5)).toBe("2,634")
    expect(formatUnitPrice(8.43)).toBe("8.4")
    expect(formatUnitPrice(8)).toBe("8")
  })
})

describe("단위 바꾸기", () => {
  it("같은 물리 차원이면 총량을 지켜 숫자를 바꾼다", () => {
    expect(convertAmountOnUnitChange("1500", "g", "kg")).toEqual({ amount: "1.5", cleared: false })
    expect(convertAmountOnUnitChange("1.8", "L", "ml")).toEqual({ amount: "1800", cleared: false })
    expect(convertAmountOnUnitChange("0.1", "kg", "g")).toEqual({ amount: "100", cleared: false })
    expect(convertAmountOnUnitChange("", "g", "kg")).toEqual({ amount: "", cleared: false })
    expect(convertAmountOnUnitChange("1.", "g", "kg")).toEqual({ amount: "0.001", cleared: false })
  })

  it("다른 차원이면 비운다. 수량 단위끼리는 숫자를 그대로 둔다", () => {
    expect(convertAmountOnUnitChange("600", "g", "ea")).toEqual({ amount: "", cleared: true })
    expect(convertAmountOnUnitChange("600", "g", "ml")).toEqual({ amount: "", cleared: true })
    expect(convertAmountOnUnitChange("2", "ea", "pogi")).toEqual({ amount: "2", cleared: false })
    expect(convertAmountOnUnitChange("600", "g", "g")).toEqual({ amount: "600", cleared: false })
  })
})

describe("compareItems (상품 A vs B)", () => {
  const a = (price: number, amount: number, unit: Parameters<typeof calcUnitPrice>[0]["unit"], packCount = 1) => calcUnitPrice(item(price, amount, unit, packCount))!

  it("같은 물리 차원이면 단위가 달라도(g vs kg) 견주고 절약률을 낸다", () => {
    expect(compareItems(a(15800, 600, "g"), a(12900, 0.6, "kg"))).toEqual({ kind: "cheaper", cheaper: "b", savingPct: 18 })
    expect(compareItems(a(4980, 15, "gu"), a(8900, 30, "gu"))).toEqual({ kind: "cheaper", cheaper: "b", savingPct: 11 })
  })

  it("단위가격 차이가 0.5% 미만이거나 표시값이 같으면 같다", () => {
    expect(compareItems(a(10000, 1000, "g"), a(10040, 1000, "g"))).toMatchObject({ kind: "same" })
    expect(compareItems(a(1000, 100, "g"), a(1000, 100, "g"))).toEqual({ kind: "same", rawDiff: 0 })
    expect(compareItems(a(10000, 1000, "g"), a(10060, 1000, "g"))).toMatchObject({ kind: "cheaper", cheaper: "a", savingPct: 1 })
  })

  it("순위는 반올림 전 값으로 정한다", () => {
    // 1,104.9원과 1,105원: 표시는 같은 "1,105"라 같다고 보고, 차이는 보조 표시용으로 반올림 전 값을 낸다
    expect(compareItems(a(1104.9, 100, "g"), a(1105, 100, "g"))).toEqual({ kind: "same", rawDiff: expect.closeTo(0.1, 5) })
    // 표시값이 둘 다 "8.4"면 내부 차이가 0.5%를 넘어도 같다
    expect(compareItems(a(83.6, 10, "ea"), a(84.4, 10, "ea"))).toMatchObject({ kind: "same" })
    // 표시값이 다르고 0.5% 이상 차이면 반올림 전 값으로 더 싼 쪽을 고른다
    expect(compareItems(a(1006, 100, "g"), a(1000, 100, "g"))).toEqual({ kind: "cheaper", cheaper: "b", savingPct: 1 })
  })

  it("다른 차원 · 다른 수량 단위는 견주지 않는다", () => {
    expect(compareItems(a(3000, 10, "mae"), a(3000, 10, "roll"))).toEqual({ kind: "incomparable" })
    expect(compareItems(a(3000, 500, "g"), a(3000, 500, "ml"))).toEqual({ kind: "incomparable" })
    expect(compareItems(a(3000, 500, "g"), a(3000, 5, "ea"))).toEqual({ kind: "incomparable" })
    expect(compareItems(a(3000, 120, "g", 5), a(3000, 5, "bong"))).toEqual({ kind: "incomparable" })
  })
})

describe("품종 허용 단위", () => {
  it("기준 단위별 허용 단위", () => {
    expect(allowedUnitsFor({ id: "pork-belly", baseUnit: "100g" })).toEqual(["g", "kg"])
    expect(allowedUnitsFor({ id: "rice", baseUnit: "10kg" })).toEqual(["kg", "g"])
    expect(allowedUnitsFor({ id: "milk", baseUnit: "1L" })).toEqual(["ml", "L"])
    expect(allowedUnitsFor({ id: "egg", baseUnit: "30구" })).toEqual(["gu"])
    expect(allowedUnitsFor({ id: "napa-cabbage", baseUnit: "1개" })).toEqual(["pogi", "ea"])
    expect(allowedUnitsFor({ id: "mackerel-kr", baseUnit: "1개" })).toEqual(["mari", "ea"])
    expect(allowedUnitsFor({ id: "roasted-laver", baseUnit: "1개" })).toEqual(["jang"])
    expect(allowedUnitsFor({ id: "korean-zucchini", baseUnit: "1개" })).toEqual(["ea"])
    expect(allowedUnitsFor({ id: "x", baseUnit: "1포기" })).toEqual([])
  })

  it("카탈로그 사본의 1개 품종 42종이 모두 표에 있고, 표에 사본에 없는 품종이 없다", () => {
    const countIds = snapshot.varieties.filter((variety) => variety.unit === "1개").map((variety) => variety.slug)
    expect(countIds).toHaveLength(42)
    expect(Object.keys(COUNT_VARIETY_UNITS).sort()).toEqual([...countIds].sort())
  })

  it("기준 단위 표시: 1개 품종은 실제 단위로", () => {
    expect(varietyUnitLabel({ id: "napa-cabbage", baseUnit: "1개" })).toBe("1포기")
    expect(varietyUnitLabel({ id: "dried-laver", baseUnit: "1개" })).toBe("1장")
    expect(varietyUnitLabel({ id: "apple", baseUnit: "1개" })).toBe("1개")
    expect(varietyUnitLabel({ id: "pork-belly", baseUnit: "100g" })).toBe("100g")
  })
})

describe("compareWithVariety", () => {
  const BAND = { lower: -10, upper: 10 }
  const variety = (patch: Partial<VarietyComparisonSubject> = {}): VarietyComparisonSubject => ({
    id: "pork-belly",
    baseUnit: "100g",
    usual: 1000,
    band: BAND,
    ...patch,
  })
  const calc = (price: number, amount: number, unit: Parameters<typeof calcUnitPrice>[0]["unit"], packCount = 1) =>
    calcUnitPrice(item(price, amount, unit, packCount))!

  it("judged: 기준 단위로 환산해 평소가와 견준다", () => {
    expect(compareWithVariety(calc(5340, 600, "g"), variety())).toEqual({
      result: "judged",
      converted: 890,
      verdict: { kind: "cheap", pct: -11 },
      suggestedUnit: null,
      perPiece: null,
    })
    expect(compareWithVariety(calc(12000, 1, "kg"), variety({ baseUnit: "1kg", usual: 12000 }))).toMatchObject({ result: "judged", converted: 12000 })
  })

  it("판정은 반올림 전 환산값으로 한다(1,104.9원은 보통, 1,105원은 비싸요)", () => {
    expect(compareWithVariety(calc(1104.9, 100, "g"), variety()).verdict).toEqual({ kind: "normal", pct: 10 })
    expect(compareWithVariety(calc(1105, 100, "g"), variety()).verdict).toEqual({ kind: "pricey", pct: 11 })
    // 표시 반올림값(1105)이 아니라 내부 값(1104.9…)으로 판정한다
    const nearly = calc(11049, 1000, "g")
    expect(nearly.raw).toBeCloseTo(1104.9, 5)
    expect(compareWithVariety(nearly, variety()).verdict).toEqual({ kind: "normal", pct: 10 })
  })

  it("unit_mismatch: 허용 단위가 아니면 판정하지 않고 바꿀 단위를 낸다", () => {
    expect(compareWithVariety(calc(1500, 1, "ea"), variety())).toMatchObject({ result: "unit_mismatch", converted: null, verdict: null, suggestedUnit: "g" })
    expect(compareWithVariety(calc(1500, 300, "g"), variety({ id: "korean-zucchini", baseUnit: "1개" }))).toMatchObject({ result: "unit_mismatch", suggestedUnit: "ea" })
    // 김은 장만 받는다: 봉 · 개로 적으면 판정하지 않는다
    expect(compareWithVariety(calc(5000, 1, "bong"), variety({ id: "roasted-laver", baseUnit: "1개", usual: 100 }))).toMatchObject({ result: "unit_mismatch", suggestedUnit: "jang" })
    expect(compareWithVariety(calc(5000, 1, "ea"), variety({ id: "roasted-laver", baseUnit: "1개", usual: 100 }))).toMatchObject({ result: "unit_mismatch" })
    // 액젓은 기준 단위가 100g이라 ml는 환산하지 않는다
    expect(compareWithVariety(calc(5000, 500, "ml"), variety({ id: "anchovy-sauce" }))).toMatchObject({ result: "unit_mismatch" })
  })

  it("brand_spread: 품종 · 브랜드 편차가 큰 품종은 환산만", () => {
    expect(compareWithVariety(calc(42000, 10, "kg"), variety({ id: "rice", baseUnit: "10kg", usual: 40000, priceSpread: "brand" }))).toEqual({
      result: "brand_spread",
      converted: 42000,
      verdict: null,
      suggestedUnit: null,
      perPiece: null,
    })
  })

  it("no_usual: 평소가가 없거나 0 이하", () => {
    expect(compareWithVariety(calc(1000, 100, "g"), variety({ usual: null }))).toMatchObject({ result: "no_usual", converted: 1000, verdict: null })
    expect(compareWithVariety(calc(1000, 100, "g"), variety({ usual: 0 }))).toMatchObject({ result: "no_usual" })
  })

  it("pack_mismatch: 계란 30구가 아니면 30구 환산과 1구당만", () => {
    const egg = variety({ id: "egg", baseUnit: "30구", usual: 7000 })
    expect(compareWithVariety(calc(4980, 15, "gu"), egg)).toEqual({ result: "pack_mismatch", converted: 9960, verdict: null, suggestedUnit: null, perPiece: 332 })
    expect(compareWithVariety(calc(8900, 30, "gu"), egg)).toMatchObject({ result: "judged", converted: 8900, verdict: { kind: "pricey", pct: 27 } })
    expect(compareWithVariety(calc(8900, 15, "gu", 2), egg)).toMatchObject({ result: "judged" })
  })

  it("outlier: 평소가의 1/5 이하나 5배 이상이면 단위를 확인하게 한다", () => {
    expect(compareWithVariety(calc(15800, 600, "kg"), variety({ usual: 2600 }))).toMatchObject({ result: "outlier", verdict: null })
    expect(compareWithVariety(calc(1000, 100, "g"), variety({ usual: 5000 }))).toMatchObject({ result: "outlier" })
    expect(compareWithVariety(calc(1001, 100, "g"), variety({ usual: 5000 }))).toMatchObject({ result: "judged" })
    expect(compareWithVariety(calc(5000, 100, "g"), variety({ usual: 1000 }))).toMatchObject({ result: "outlier" })
  })

  it("1개 품종: 포기 · 마리 · 개", () => {
    expect(compareWithVariety(calc(9000, 2, "pogi"), variety({ id: "napa-cabbage", baseUnit: "1개", usual: 4500 }))).toMatchObject({ result: "judged", converted: 4500 })
    expect(compareWithVariety(calc(9000, 2, "ea"), variety({ id: "napa-cabbage", baseUnit: "1개", usual: 4500 }))).toMatchObject({ result: "judged" })
    expect(compareWithVariety(calc(6000, 2, "mari"), variety({ id: "mackerel-kr", baseUnit: "1개", usual: 3500 }))).toMatchObject({ result: "judged", verdict: { kind: "cheap" } })
  })

  it("기준 단위 표에 없는 품종은 견주지 않는다", () => {
    expect(compareWithVariety(calc(1000, 1, "ea"), variety({ baseUnit: "1포기" }))).toMatchObject({ result: "unit_mismatch", suggestedUnit: null })
  })
})

describe("myPriceDefault (내가 본 가격 시트의 처음 용량 · 단위)", () => {
  it("기준 단위의 수량과 단위를 그대로 채운다", () => {
    expect(myPriceDefault({ id: "pork-belly", baseUnit: "100g" })).toEqual({ amount: 100, unit: "g" })
    expect(myPriceDefault({ id: "beef", baseUnit: "1kg" })).toEqual({ amount: 1, unit: "kg" })
    expect(myPriceDefault({ id: "rice", baseUnit: "10kg" })).toEqual({ amount: 10, unit: "kg" })
    expect(myPriceDefault({ id: "milk", baseUnit: "1L" })).toEqual({ amount: 1, unit: "L" })
    expect(myPriceDefault({ id: "egg", baseUnit: "30구" })).toEqual({ amount: 30, unit: "gu" })
  })

  it("1개 품종은 품종의 실제 단위 1개(1포기 · 1마리 · 1장 · 1개)", () => {
    expect(myPriceDefault({ id: "napa-cabbage", baseUnit: "1개" })).toEqual({ amount: 1, unit: "pogi" })
    expect(myPriceDefault({ id: "mackerel-kr", baseUnit: "1개" })).toEqual({ amount: 1, unit: "mari" })
    expect(myPriceDefault({ id: "roasted-laver", baseUnit: "1개" })).toEqual({ amount: 1, unit: "jang" })
    expect(myPriceDefault({ id: "korean-zucchini", baseUnit: "1개" })).toEqual({ amount: 1, unit: "ea" })
  })

  it("기준 단위 표에 없으면 null", () => {
    expect(myPriceDefault({ id: "x", baseUnit: "1포기" })).toBeNull()
  })
})

describe("myPriceFromInput (품종 상세 내가 본 가격)", () => {
  const BAND = { lower: -10, upper: 10 }
  const pork = { id: "pork-belly", baseUnit: "100g", usual: 2750, band: BAND } satisfies VarietyComparisonSubject
  const from = (price: number, amount: number, unit: Parameters<typeof calcUnitPrice>[0]["unit"], variety: VarietyComparisonSubject = pork) =>
    myPriceFromInput(calcUnitPrice(item(price, amount, unit))!, variety)

  it("judged: 핀은 반올림 전 환산가(15,800원 · 600g → 100g 2,633.3…원)", () => {
    const mine = from(15800, 600, "g")
    expect(mine.comparison).toMatchObject({ result: "judged", verdict: { kind: "normal", pct: -4 } })
    expect(mine.pinPrice).toBeCloseTo(2633.333, 3)
    expect(mine.pinPrice).toBe(mine.comparison.converted)
  })

  it("배추 2포기 9,000원 → 1포기 4,500원", () => {
    const cabbage = { id: "napa-cabbage", baseUnit: "1개", usual: 4500, band: BAND } satisfies VarietyComparisonSubject
    expect(from(9000, 2, "pogi", cabbage)).toMatchObject({ comparison: { result: "judged", converted: 4500 }, pinPrice: 4500 })
  })

  it("계란 소포장 · 지나친 차이 · 단위 불일치는 핀을 그리지 않는다", () => {
    const egg = { id: "egg", baseUnit: "30구", usual: 7000, band: BAND } satisfies VarietyComparisonSubject
    expect(from(4980, 15, "gu", egg)).toMatchObject({ comparison: { result: "pack_mismatch", converted: 9960, perPiece: 332 }, pinPrice: null })
    expect(from(15800, 600, "kg")).toMatchObject({ comparison: { result: "outlier" }, pinPrice: null })
    expect(from(15800, 1, "ea")).toMatchObject({ comparison: { result: "unit_mismatch" }, pinPrice: null })
  })

  it("기준 단위 그대로 적으면 원 하나만 적던 때와 같은 판정 · 같은 핀", () => {
    const detail = {
      ...pork,
      price: 2750,
      range: { min: 2400, max: 3100, n: 10 },
      verdict: { kind: "normal", pct: 0 },
    } as unknown as VarietyDetail
    for (const price of [2000, 2600, 2750, 3100, 3500]) {
      const mine = from(price, 100, "g")
      expect(mine.pinPrice).toBe(price)
      // 핀(detailPicture)과 카드(comparison)가 같은 판정
      expect(mine.comparison.verdict).toEqual(detailPicture(detail, price).mine?.verdict)
      expect(detailPicture(detail, mine.pinPrice).mine?.verdict).toEqual(mine.comparison.verdict)
    }
    const cabbage = { id: "napa-cabbage", baseUnit: "1개", usual: 4500, band: BAND } satisfies VarietyComparisonSubject
    expect(from(5200, 1, "pogi", cabbage).pinPrice).toBe(5200)
    expect(from(5200, 1, "ea", cabbage).pinPrice).toBe(5200)
  })
})

describe("정적 예시(PRICE_COPY.unitPrice.examples)", () => {
  it("예시의 계산 결과", () => {
    const [pork, milk, egg] = PRICE_COPY.unitPrice.examples.list.map((example) => example.items.map((input) => calcUnitPrice(input)!))
    expect(formatUnitPrice(pork![0]!.raw)).toBe("2,633")
    expect(formatUnitPrice(milk![0]!.raw)).toBe("277")
    expect(milk![0]!.perPack).toBe(2490)
    expect(formatUnitPrice(egg![0]!.raw)).toBe("332")
    expect(compareItems(egg![0]!, egg![1]!)).toEqual({ kind: "cheaper", cheaper: "b", savingPct: 11 })
  })
})

describe("calculatorSearchIndex", () => {
  it("검증된 계산기 품종만 검색 대상으로 두고, 그 밖을 가리키는 별칭은 버린다", () => {
    const rows = [
      { id: "pork-belly", name: "삼겹살", item: "돼지고기", category: "육류" },
      { id: "egg", name: "계란", item: "계란", category: "축산물" },
    ]
    const index = calculatorSearchIndex(rows, {
      aliases: [
        { text: "대패삼겹", varietyId: "pork-belly" },
        { text: "목살", varietyId: "pork-neck" },
        { text: "돼지", item: "돼지고기" },
        { text: "소", item: "소고기" },
      ],
      categories: ["채소", "육류", "축산물"],
    })
    expect(index).toEqual({
      varieties: rows,
      aliases: [
        { text: "대패삼겹", varietyId: "pork-belly" },
        { text: "돼지", item: "돼지고기" },
      ],
      categories: ["육류", "축산물"],
    })
  })
})

describe("formatAmount", () => {
  it("용량과 묶음 수", () => {
    expect(formatAmount({ amount: 600, unit: "g", packCount: 1 })).toBe("600g")
    expect(formatAmount({ amount: 900, unit: "ml", packCount: 2 })).toBe("900ml × 2")
    expect(formatAmount({ amount: 1.5, unit: "kg", packCount: 1 })).toBe("1.5kg")
    expect(formatAmount({ amount: 15, unit: "gu", packCount: 1 })).toBe("15구")
  })
})
