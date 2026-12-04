import { describe, expect, it } from "vitest"

import { findFood } from "@workspace/seasonal/data/foods"

import { cheapestOffer, findPromotion, periodTodayKeys, pricePerKg } from "./find"
import { PROMOTIONS } from "./registry"
import type { Promotion } from "./types"

const promo = (over: Partial<Promotion> = {}): Promotion => ({
  id: "test",
  targets: { foodIds: ["mandarin"], varietyIds: ["mandarin"] },
  placements: ["seasonal-food", "seasonal-sheet", "price-variety"],
  seller: { name: "테스트 농장", region: "제주" },
  headline: "제목",
  body: "본문",
  offers: [
    { label: "가정용", kg: 10, price: 30000 },
    { label: "가정용", kg: 5, price: 20000 },
  ],
  shipping: ["배송비 포함"],
  thumbnail: { src: "/t.jpg", alt: "그림", width: 320, height: 300 },
  cta: { label: "주문", href: "https://example.com" },
  period: { from: "2026-12-01", to: "2027-02-28" },
  ...over,
})

describe("findPromotion", () => {
  const on = "2026-12-04"

  it("자리 · 대상 · 기간이 맞으면 고른다", () => {
    const p = promo()
    expect(findPromotion([p], { placement: "seasonal-food", foodId: "mandarin", on })).toBe(p)
    expect(findPromotion([p], { placement: "price-variety", varietyId: "mandarin", on })).toBe(p)
  })

  it("광고의 자리 목록에 없는 자리면 없다", () => {
    const p = promo({ placements: ["seasonal-food"] })
    expect(findPromotion([p], { placement: "price-variety", varietyId: "mandarin", on })).toBeNull()
    expect(findPromotion([p], { placement: "seasonal-sheet", foodId: "mandarin", on })).toBeNull()
  })

  it("제철 자리는 foodId, 시세 자리는 varietyId로 대상을 본다", () => {
    const p = promo({ targets: { foodIds: ["mandarin"], varietyIds: [] } })
    expect(findPromotion([p], { placement: "seasonal-food", foodId: "apple", on })).toBeNull()
    expect(findPromotion([p], { placement: "price-variety", varietyId: "mandarin", on })).toBeNull()
    expect(findPromotion([p], { placement: "seasonal-food", varietyId: "mandarin", on })).toBeNull()
  })

  it("기간 밖이면 없고, 양 끝 날짜는 포함한다", () => {
    const p = promo()
    const q = { placement: "seasonal-food", foodId: "mandarin" } as const
    expect(findPromotion([p], { ...q, on: "2026-11-30" })).toBeNull()
    expect(findPromotion([p], { ...q, on: "2026-12-01" })).toBe(p)
    expect(findPromotion([p], { ...q, on: "2027-02-28" })).toBe(p)
    expect(findPromotion([p], { ...q, on: "2027-03-01" })).toBeNull()
  })

  it("여러 개가 맞으면 목록 앞쪽 하나", () => {
    const first = promo({ id: "first" })
    const second = promo({ id: "second" })
    expect(findPromotion([first, second], { placement: "seasonal-food", foodId: "mandarin", on })?.id).toBe("first")
  })
})

describe("pricePerKg · cheapestOffer", () => {
  it("kg당 값은 원 단위로 반올림한다", () => {
    expect(pricePerKg({ label: "선물용", kg: 5, price: 27000 })).toBe(5400)
    expect(pricePerKg({ label: "x", kg: 3, price: 10000 })).toBe(3333)
  })

  it("가장 싼 구성을 고른다", () => {
    expect(cheapestOffer(promo())).toEqual({ label: "가정용", kg: 5, price: 20000 })
  })
})

describe("PROMOTIONS 레지스트리", () => {
  it("id가 겹치지 않는다", () => {
    const ids = PROMOTIONS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(PROMOTIONS.map((p) => [p.id, p] as const))("%s: 기간 · 링크 · 구성이 올바르다", (_, p) => {
    expect(p.period.from).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(p.period.to).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(p.period.from <= p.period.to).toBe(true)
    expect(p.cta.href).toMatch(/^https:\/\//)
    expect(p.offers.length).toBeGreaterThan(0)
    for (const offer of p.offers) {
      expect(offer.kg).toBeGreaterThan(0)
      expect(offer.price).toBeGreaterThan(0)
    }
    expect(p.placements.length).toBeGreaterThan(0)
    expect(p.thumbnail.alt).not.toBe("")
  })

  it.each(PROMOTIONS.map((p) => [p.id, p] as const))("%s: 제철 대상 id가 실제 품종이다", (_, p) => {
    for (const id of p.targets.foodIds) expect(findFood(id), id).toBeDefined()
  })
})

describe("periodTodayKeys", () => {
  it("한 달 전체는 달 키, 걸친 달은 날 키로 바꾼다", () => {
    expect(periodTodayKeys({ from: "2026-12-30", to: "2027-02-28" })).toEqual(["d2026-12-30", "d2026-12-31", "ym2027-1", "ym2027-2"])
  })

  it("같은 달 안의 기간은 날 키만", () => {
    expect(periodTodayKeys({ from: "2026-12-01", to: "2026-12-03" })).toEqual(["d2026-12-1", "d2026-12-2", "d2026-12-3"])
  })

  it("윤년 2월 끝을 안다", () => {
    expect(periodTodayKeys({ from: "2028-02-01", to: "2028-02-29" })).toEqual(["ym2028-2"])
  })
})
