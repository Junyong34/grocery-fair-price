// 단위가격 계산기(.scratch/unit-price-calculator/spec.md 2장)의 계산과 판단. React · DOM 없음.
// 사용자가 적은 결제 총액을 받은 총량으로 나눠 단위가격(GLOSSARY)을 내고, 두 상품을 견주거나 품종 시세(기준 단위)와 견준다.
// 판정 · 순위 · 절약률은 반올림 전 값(raw)으로 하고, 반올림은 표시(formatUnitPrice)에서만 한다(스펙 Q10).

import { lookupBaseUnit } from "./base-units"
import { comparesMyPrice } from "./detail-picture"
import type { SearchIndex, SearchVariety, VarietyDetail, Verdict } from "./types"
import { verdictOf } from "./verdict"

export type PhysicalDimension = "weight" | "volume" | "length"
export type UnitDimension = PhysicalDimension | "count"

export type PhysicalUnit = "g" | "kg" | "ml" | "L" | "m"
export type CountUnit = "ea" | "gu" | "pogi" | "mari" | "jang" | "mae" | "bong" | "pack" | "bottle" | "can" | "roll"
export type InputUnit = PhysicalUnit | CountUnit

type UnitInfo = { dimension: UnitDimension; label: string; /** 차원의 내부 단위(g · ml · m · 그 수량 단위)로 바꾸는 배수 */ factor: number }

/** 입력 단위. 수량 단위는 라벨이 곧 의미다: 라벨이 같아야 견준다(스펙 Q7). 근 · 단 · 망 · 손 · 판은 1차에서 받지 않는다. */
export const UNITS: Record<InputUnit, UnitInfo> = {
  g: { dimension: "weight", label: "g", factor: 1 },
  kg: { dimension: "weight", label: "kg", factor: 1000 },
  ml: { dimension: "volume", label: "ml", factor: 1 },
  L: { dimension: "volume", label: "L", factor: 1000 },
  m: { dimension: "length", label: "m", factor: 1 },
  ea: { dimension: "count", label: "개", factor: 1 },
  gu: { dimension: "count", label: "구", factor: 1 },
  pogi: { dimension: "count", label: "포기", factor: 1 },
  mari: { dimension: "count", label: "마리", factor: 1 },
  jang: { dimension: "count", label: "장", factor: 1 },
  mae: { dimension: "count", label: "매", factor: 1 },
  bong: { dimension: "count", label: "봉", factor: 1 },
  pack: { dimension: "count", label: "팩", factor: 1 },
  bottle: { dimension: "count", label: "병", factor: 1 },
  can: { dimension: "count", label: "캔", factor: 1 },
  roll: { dimension: "count", label: "롤", factor: 1 },
}

/** 단위 고르기에 늘어놓는 순서. */
export const INPUT_UNITS: readonly InputUnit[] = ["g", "kg", "ml", "L", "ea", "gu", "pogi", "mari", "jang", "mae", "roll", "m", "bong", "pack", "bottle", "can"]

/** 차원별 단위가격의 "몇 단위당"(물리 단위는 내부 단위 기준). 매는 10매당(물티슈 등). */
const PER: Record<PhysicalDimension, { qty: number; unit: PhysicalUnit }> = {
  weight: { qty: 100, unit: "g" },
  volume: { qty: 100, unit: "ml" },
  length: { qty: 10, unit: "m" },
}

/** 가격 입력의 상한(원). 넘으면 잘못 적은 것으로 보고 계산하지 않는다. */
export const MAX_PRICE = 100_000_000

export type PriceItemInput = {
  /** 실제 결제 총액(원). 양수 */
  price: number
  /** 낱개(또는 단일 포장) 용량 · 수량. 양수, 소수 허용(1.5kg, 1.8L) */
  amount: number
  unit: InputUnit
  /** 묶음 수(정수 ≥ 1). 총량 = amount × packCount */
  packCount: number
}

export type UnitPrice = {
  dimension: UnitDimension
  /** 입력 단위 */
  unit: InputUnit
  /** 받은 총량(g · ml · m, 수량 단위면 그 개수) */
  totalBase: number
  /** 단위가격의 기준: 100g당이면 { qty: 100, unit: "g" } */
  per: { qty: number; unit: InputUnit }
  /** 단위가격(원, 반올림 전) */
  raw: number
  /** 물리 단위를 여러 묶음 샀을 때 묶음 하나의 가격(원, 반올림 전). 아니면 null */
  perPack: number | null
  /** 원래 입력 */
  input: PriceItemInput
}

const isPositive = (value: number) => Number.isFinite(value) && value > 0

/** 단위가격. 값이 잘못됐으면(0 · 음수 · 상한 초과 · 묶음 수 < 1) null. */
export function calcUnitPrice(input: PriceItemInput): UnitPrice | null {
  const { price, amount, unit, packCount } = input
  if (!isPositive(price) || price > MAX_PRICE || !isPositive(amount) || !Number.isInteger(packCount) || packCount < 1) return null
  const info = UNITS[unit]
  const totalBase = amount * info.factor * packCount
  const per = info.dimension === "count" ? { qty: unit === "mae" ? 10 : 1, unit } : PER[info.dimension]
  return {
    dimension: info.dimension,
    unit,
    totalBase,
    per,
    // 곱셈을 먼저 해 1.5kg → 1000원처럼 딱 떨어지는 값이 부동소수 오차로 흔들리지 않게 한다
    raw: (price * per.qty) / totalBase,
    perPack: info.dimension !== "count" && packCount > 1 ? price / packCount : null,
    input,
  }
}

/** "100g", "10매", "1포기": 단위가격의 기준 표시. */
export function perLabel(per: UnitPrice["per"]): string {
  return `${per.qty}${UNITS[per.unit].label}`
}

/** "600g", "900ml × 2": 적은 용량과 묶음 수. */
export function formatAmount(input: Pick<PriceItemInput, "amount" | "unit" | "packCount">): string {
  const amount = `${AMOUNT.format(input.amount)}${UNITS[input.unit].label}`
  return input.packCount > 1 ? `${amount} × ${input.packCount}` : amount
}

const AMOUNT = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 3, useGrouping: false })
const WON = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 })
const WON_SMALL = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 })

/** 단위가격 표시. 10원 이상은 정수, 10원 미만은 소수 첫째 자리까지("8.4"). "원"은 화면이 붙인다. */
export function formatUnitPrice(raw: number): string {
  return raw < 10 ? WON_SMALL.format(raw) : WON.format(raw)
}

// ── 입력칸 ─────────────────────────────────────────────────────────────

/** 가격 입력칸: 숫자만 남기고 세 자리마다 쉼표("15,800"). */
export function sanitizePrice(text: string): string {
  const digits = text.replace(/\D/g, "").replace(/^0+(?=\d)/, "")
  return digits ? WON.format(Number(digits)) : ""
}

/** 가격 입력칸의 값. 0 · 빈 값 · 상한 초과는 null. */
export function parsePrice(text: string): number | null {
  if (!/^[\d,\s]+$/.test(text)) return null
  const value = Number(text.replace(/[,\s]/g, ""))
  return isPositive(value) && value <= MAX_PRICE ? value : null
}

/** 용량 입력칸: 숫자와 소수점 하나만 남긴다. 쉼표는 천 단위 구분으로 보고 지운다. "1."처럼 적는 중인 값은 그대로 둔다. */
export function sanitizeDecimal(text: string): string {
  const kept = text.replace(/[^\d.]/g, "")
  const dot = kept.indexOf(".")
  return dot < 0 ? kept : kept.slice(0, dot + 1) + kept.slice(dot + 1).replace(/\./g, "")
}

/** 용량 입력칸의 값. 0 · 빈 값은 null. */
export function parseAmount(text: string): number | null {
  if (!/^\d*\.?\d*$/.test(text)) return null
  const value = Number(text)
  return text.replace(".", "") !== "" && isPositive(value) ? value : null
}

/** 묶음 수 입력칸의 값. 빈 값 · 1 미만 · 정수가 아니면 1. */
export function parsePackCount(text: string): number {
  if (!/^\d+$/.test(text)) return 1
  const value = Number(text)
  return value >= 1 ? value : 1
}

/** 입력칸 글자로 단위가격. 하나라도 잘못됐으면 null. */
export function calcFromText(fields: { price: string; amount: string; unit: InputUnit; packCount: string }): UnitPrice | null {
  const price = parsePrice(fields.price)
  const amount = parseAmount(fields.amount)
  if (price == null || amount == null) return null
  return calcUnitPrice({ price, amount, unit: fields.unit, packCount: parsePackCount(fields.packCount) })
}

/**
 * 단위를 바꿀 때 용량 입력칸. 같은 물리 차원(g ↔ kg, ml ↔ L)이면 총량을 지켜 숫자를 바꾸고(1500g → 1.5kg),
 * 다른 차원이면 옛 숫자를 새 단위로 오해하지 않게 비운다(cleared: 화면이 입력칸에 포커스를 준다). 수량 단위끼리는 숫자를 그대로 둔다.
 */
export function convertAmountOnUnitChange(amount: string, from: InputUnit, to: InputUnit): { amount: string; cleared: boolean } {
  if (from === to) return { amount, cleared: false }
  const a = UNITS[from]
  const b = UNITS[to]
  if (a.dimension !== b.dimension) return { amount: "", cleared: true }
  const value = parseAmount(amount)
  if (value == null || a.dimension === "count") return { amount, cleared: false }
  return { amount: String(Number(((value * a.factor) / b.factor).toFixed(6))), cleared: false }
}

// ── 상품 A vs B ────────────────────────────────────────────────────────

export type ItemComparison =
  | { kind: "incomparable" }
  /** 단위가격이 같다. rawDiff는 반올림 전 차이(원, 절댓값): 0보다 크면 화면이 소수 첫째 자리로 보조 표시한다 */
  | { kind: "same"; rawDiff: number }
  | { kind: "cheaper"; cheaper: "a" | "b"; savingPct: number }

/** 같은 기준으로 견줄 수 있나: 같은 물리 차원, 또는 같은 수량 단위. */
export function sameBasis(a: UnitPrice, b: UnitPrice): boolean {
  return a.dimension === b.dimension && (a.dimension !== "count" || a.unit === b.unit)
}

/** 두 상품의 단위가격 비교(스펙 2.3). 표시값이 같거나 차이가 0.5% 미만이면 같다. */
export function compareItems(a: UnitPrice, b: UnitPrice): ItemComparison {
  if (!sameBasis(a, b)) return { kind: "incomparable" }
  const cheap = Math.min(a.raw, b.raw)
  const expensive = Math.max(a.raw, b.raw)
  const gap = (expensive - cheap) / expensive
  if (formatUnitPrice(a.raw) === formatUnitPrice(b.raw) || gap < 0.005) return { kind: "same", rawDiff: expensive - cheap }
  return { kind: "cheaper", cheaper: a.raw < b.raw ? "a" : "b", savingPct: Math.round(gap * 100) }
}

// ── 품종 시세와 견주기 ─────────────────────────────────────────────────

/**
 * 기준 단위가 "1개"인 품종(카탈로그 42종)이 받는 수량 단위. 첫째가 기본 표시다(스펙 Q8).
 * 사본에 "1개"로 합쳐졌지만 실제 의미가 포기 · 마리 · 장 · 개로 다르다. 김은 장만 받는다(1봉 = 1장 오판정을 막는다).
 * 테스트가 카탈로그 사본의 "1개" 품종 전체가 여기 있는지 본다. 새 "1개" 품종을 더하면 여기도 더한다.
 */
export const COUNT_VARIETY_UNITS: Readonly<Record<string, readonly CountUnit[]>> = {
  ...Object.fromEntries(["napa-cabbage", "baby-napa-cabbage", "cabbage"].map((id) => [id, ["pogi", "ea"]])),
  ...Object.fromEntries(
    [
      "mackerel-kr", "mackerel-imported", "hairtail-kr", "hairtail-imported", "yellow-croaker", "gulbi", "imported-croaker",
      "pollock", "spanish-mackerel", "imported-saury", "coastal-squid", "ocean-squid", "whiteleg-shrimp", "abalone", "dried-squid",
    ].map((id) => [id, ["mari", "ea"]])
  ),
  "dried-laver": ["jang"],
  "roasted-laver": ["jang"],
  ...Object.fromEntries(
    [
      "radish", "cucumber", "korean-zucchini", "zucchini", "eggplant", "paprika", "broccoli", "apple", "pear", "peach", "mandarin",
      "sweet-persimmon", "watermelon", "oriental-melon", "melon", "gold-kiwi", "pineapple", "orange", "lemon", "mango", "avocado", "orange-us",
    ].map((id) => [id, ["ea"]])
  ),
}

/** 기준 단위별 받는 입력 단위. 첫째가 기본(단위 바꾸기 버튼이 고르는 단위)이다. */
const BASE_UNIT_INPUTS: Record<string, readonly InputUnit[]> = {
  "100g": ["g", "kg"],
  "1kg": ["kg", "g"],
  "10kg": ["kg", "g"],
  "1L": ["ml", "L"],
  "30구": ["gu"],
}

type VarietyUnitSubject = Pick<VarietyDetail, "id" | "baseUnit">

/** 품종 시세와 견줄 때 받는 입력 단위. 기준 단위 표에 없으면 빈 목록. */
export function allowedUnitsFor(variety: VarietyUnitSubject): readonly InputUnit[] {
  if (variety.baseUnit === "1개") return COUNT_VARIETY_UNITS[variety.id] ?? ["ea"]
  return BASE_UNIT_INPUTS[variety.baseUnit] ?? []
}

/** 계산기에서 보이는 품종의 기준 단위: "1개" 품종은 실제 단위로("1포기", "1마리", "1장"). */
export function varietyUnitLabel(variety: VarietyUnitSubject): string {
  if (variety.baseUnit !== "1개") return variety.baseUnit
  const [first] = allowedUnitsFor(variety)
  return `1${UNITS[first ?? "ea"].label}`
}

/** 시세 비교 상태(스펙 2.2 표). 분석 이벤트의 calc_result 값이기도 하다. */
export type CalcResult = "judged" | "no_usual" | "brand_spread" | "unit_mismatch" | "pack_mismatch" | "outlier"

export type VarietyComparison = {
  result: CalcResult
  /** 기준 단위로 환산한 가격(원, 반올림 전). 단위가 맞지 않으면 null */
  converted: number | null
  /** 평소가 판정. judged일 때만 */
  verdict: Verdict | null
  /** unit_mismatch일 때 바꿀 단위(품종의 기본 단위). 받는 단위가 없으면 null */
  suggestedUnit: InputUnit | null
  /** pack_mismatch(계란 소포장)일 때 1구당 가격(원, 반올림 전) */
  perPiece: number | null
}

export type VarietyComparisonSubject = Pick<VarietyDetail, "id" | "baseUnit" | "usual" | "band"> & Partial<Pick<VarietyDetail, "priceSpread">>

/** 평소가의 1/5 이하 또는 5배 이상이면 단위를 잘못 적은 것으로 보고 판정하지 않는다(스펙 Q9). */
const OUTLIER_RATIO = 5

/**
 * 적은 상품을 품종 시세의 기준 단위로 환산해 평소가와 견준다. 순서는 스펙 2.2 표:
 * 단위 불일치 → 브랜드 편차 → 평소가 없음 → 계란 소포장 → 지나친 차이 → 판정.
 * 견줄 수 있는가는 품종 상세 "내가 본 가격"과 같은 규칙(comparesMyPrice)이다.
 */
export function compareWithVariety(item: UnitPrice, variety: VarietyComparisonSubject): VarietyComparison {
  const none = { converted: null, verdict: null, suggestedUnit: null, perPiece: null }
  const spec = lookupBaseUnit(variety.baseUnit)
  const allowed = allowedUnitsFor(variety)
  if (spec == null || !allowed.includes(item.unit)) return { ...none, result: "unit_mismatch", suggestedUnit: allowed[0] ?? null }

  const converted = (item.input.price * spec.base_unit_qty) / item.totalBase
  const shown = { ...none, converted }
  if (!comparesMyPrice(variety)) return { ...shown, result: variety.priceSpread === "brand" ? "brand_spread" : "no_usual" }
  if (variety.baseUnit === "30구" && item.totalBase !== spec.base_unit_qty) {
    return { ...shown, result: "pack_mismatch", perPiece: item.input.price / item.totalBase }
  }
  // comparesMyPrice가 참이면 평소가가 0보다 크다
  const usual = variety.usual!
  if (converted <= usual / OUTLIER_RATIO || converted >= usual * OUTLIER_RATIO) return { ...shown, result: "outlier" }
  return { ...shown, result: "judged", verdict: verdictOf(converted, usual, variety.band) }
}

// ── 품종 상세 "내가 본 가격" ───────────────────────────────────────────

/**
 * "내가 본 가격" 시트의 처음 용량 · 단위: 품종의 기준 단위 그대로(100g → 100 g, 1L → 1 L, 30구 → 30 구, 1개 → 1 포기 · 마리 · 장 · 개).
 * 가격만 적고 비교하면 예전의 원 하나 입력과 같은 판정이 난다. 기준 단위 표에 없거나 받는 단위가 없으면 null.
 */
export function myPriceDefault(variety: VarietyUnitSubject): { amount: number; unit: InputUnit } | null {
  const spec = lookupBaseUnit(variety.baseUnit)
  const allowed = allowedUnitsFor(variety)
  if (spec == null || allowed.length === 0) return null
  // 물리 단위는 라벨이 같은 단위(1L → L), 수량 단위는 품종의 기본 단위(1개 → 포기)
  const unit = (spec.base_unit === "ea" ? undefined : allowed.find((u) => variety.baseUnit.endsWith(UNITS[u].label))) ?? allowed[0]!
  return { amount: spec.base_unit_qty / UNITS[unit].factor, unit }
}

export type MyPriceResult = {
  /** 품종 시세와 견준 결과(카드가 그린다) */
  comparison: VarietyComparison
  /** 범위 막대의 "내가 본" 핀 값(기준 단위, 반올림 전). judged일 때만, 아니면 null */
  pinPrice: number | null
}

/**
 * 품종 상세 "내가 본 가격": 적은 가격 · 용량을 기준 단위로 바꿔 판정한다. 판정은 계산기의 시세 비교와 같은 규칙(compareWithVariety)이고,
 * 판정이 난 경우만 핀을 꽂는다. 계란 소포장 · 지나친 차이 · 단위 불일치는 핀 없이 안내만 한다.
 * 브랜드 편차 · 평소가 없음은 품종 상세가 섹션을 아예 빼므로(comparesMyPrice) 여기 오지 않는다.
 */
export function myPriceFromInput(item: UnitPrice, variety: VarietyComparisonSubject): MyPriceResult {
  const comparison = compareWithVariety(item, variety)
  return { comparison, pinPrice: comparison.result === "judged" ? comparison.converted : null }
}

/**
 * 계산기 품종 선택기의 검색 재료. 검증된 계산기 품종(rows)만 검색 대상으로 두고, 별칭 · 카테고리도 그 안을 가리키는 것만 남긴다
 * (스펙 Q11: 검색 결과에 시세 행이 없는 품종이 나오지 않게).
 */
export function calculatorSearchIndex(rows: readonly SearchVariety[], extras: Pick<SearchIndex, "aliases" | "categories">): SearchIndex {
  const varieties = rows.map(({ id, name, item, category }) => ({ id, name, item, category }))
  const ids = new Set(varieties.map((v) => v.id))
  const items = new Set(varieties.map((v) => v.item))
  const categories = new Set(varieties.map((v) => v.category))
  return {
    varieties,
    aliases: extras.aliases.filter((alias) => ("varietyId" in alias ? ids.has(alias.varietyId) : items.has(alias.item))),
    categories: extras.categories.filter((name) => categories.has(name)),
  }
}
