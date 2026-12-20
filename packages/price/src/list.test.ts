import { describe, expect, it } from "vitest"

import type { VarietySummary } from "./types"

import {
  cheapLevel,
  cheapNow,
  groupByItem,
  latestSurveyedOn,
  pickByIds,
  productCategories,
  relatedInCategory,
  varietiesWithoutProductCategory,
} from "./list"

const row = (id: string, surveyedOn: string) => ({ id, surveyedOn })

describe("latestSurveyedOn", () => {
  it("가장 최근 조사일", () => {
    expect(latestSurveyedOn([row("a", "2026-10-09"), row("b", "2026-10-23"), row("c", "2026-10-20")])).toBe("2026-10-23")
  })

  it("빈 목록이면 null", () => {
    expect(latestSurveyedOn([])).toBeNull()
  })
})

describe("pickByIds", () => {
  it("id 순서대로 고르고 없는 id는 건너뛴다", () => {
    const rows = [row("a", ""), row("b", ""), row("c", "")]
    expect(pickByIds(rows, ["c", "x", "a"]).map((r) => r.id)).toEqual(["c", "a"])
  })
})

describe("relatedInCategory", () => {
  const rows = [
    { id: "a", category: "채소" },
    { id: "x", category: "과일" },
    { id: "b", category: "채소" },
    { id: "c", category: "채소" },
    { id: "d", category: "채소" },
  ]

  it("같은 카테고리에서 그 품종 다음 것부터 돌아가며 고르고 자기 자신은 뺀다", () => {
    expect(relatedInCategory(rows, "c", 2).map((r) => r.id)).toEqual(["d", "a"])
    expect(relatedInCategory(rows, "a", 10).map((r) => r.id)).toEqual(["b", "c", "d"])
  })

  it("같은 카테고리에 다른 품종이 없거나 목록에 없는 id면 빈 배열", () => {
    expect(relatedInCategory(rows, "x", 3)).toEqual([])
    expect(relatedInCategory(rows, "nope", 3)).toEqual([])
  })
})

describe("groupByItem", () => {
  it("품목이 처음 나온 순서로 묶고, 묶음 안 순서는 그대로 둔다", () => {
    const rows = [
      { id: "1", item: "라면" },
      { id: "2", item: "국수" },
      { id: "3", item: "라면" },
    ]
    expect(groupByItem(rows)).toEqual([
      { item: "라면", rows: [rows[0], rows[2]] },
      { item: "국수", rows: [rows[1]] },
    ])
  })

  it("빈 목록이면 빈 배열", () => {
    expect(groupByItem([])).toEqual([])
  })
})

describe("productCategories", () => {
  const categories = [
    { slug: "fruit", name: "과일" },
    { slug: "noodles", name: "라면·면" },
    { slug: "dairy", name: "유제품" },
  ]
  const products = [
    { category: "유제품", item: "우유" },
    { category: "라면·면", item: "라면" },
    { category: "유제품", item: "치즈" },
    { category: "유제품", item: "우유" },
  ]

  it("상품이 있는 카테고리만 카테고리 순서대로, 상품 수와 품목 이름을 단다", () => {
    expect(productCategories(categories, products)).toEqual([
      { slug: "noodles", name: "라면·면", count: 1, items: ["라면"] },
      { slug: "dairy", name: "유제품", count: 3, items: ["우유", "치즈"] },
    ])
  })

  it("카테고리 목록에 없는 이름의 상품은 뺀다(주소를 만들 slug가 없다)", () => {
    expect(productCategories(categories, [{ category: "기타", item: "무엇" }])).toEqual([])
  })
})

describe("varietiesWithoutProductCategory", () => {
  const categories = [
    { slug: "fruit", name: "과일" },
    { slug: "noodles", name: "라면·면" },
    { slug: "dairy", name: "유제품" },
    { slug: "empty", name: "빈 카테고리" },
  ]
  const products = [{ category: "라면·면", item: "라면" }]
  const varieties = [
    { id: "apple", name: "사과", category: "과일" },
    { id: "strawberry", name: "딸기", category: "과일" },
    { id: "milk", name: "우유", category: "유제품" },
    { id: "ramen-v", name: "라면품종", category: "라면·면" },
  ]

  it("상품이 없는 카테고리 가운데 시세 품종이 있는 것만 카테고리 순서대로 묶는다", () => {
    expect(varietiesWithoutProductCategory(categories, products, varieties)).toEqual([
      {
        slug: "fruit",
        name: "과일",
        varieties: [
          { id: "apple", name: "사과", category: "과일" },
          { id: "strawberry", name: "딸기", category: "과일" },
        ],
      },
      {
        slug: "dairy",
        name: "유제품",
        varieties: [{ id: "milk", name: "우유", category: "유제품" }],
      },
    ])
  })
})

describe("cheapNow", () => {
  const summary = (id: string, name: string, over: Partial<VarietySummary> = {}): VarietySummary => ({
    id,
    name,
    item: name,
    category: "채소",
    spec: null,
    baseUnit: "1kg",
    price: 1000,
    usual: 1500,
    verdict: { kind: "cheap", pct: -20 },
    surveyedOn: "2026-12-03",
    sampleSize: 5,
    stale: false,
    meetsMinN: true,
    basis: { source: "KAMIS", scope: "전국 조사 시장" },
    ...over,
  })
  const never = () => false

  it("싸요이면서 오래되지 않고 표본 기준을 넘지 못한 것이 아닌 품종만 남긴다", () => {
    const rows = [
      summary("a", "가", { verdict: { kind: "normal", pct: -3 } }),
      summary("b", "나", { stale: true }),
      summary("c", "다", { meetsMinN: false }),
      summary("d", "라", { meetsMinN: null }),
      summary("e", "마"),
    ]
    expect(cheapNow(rows, never).rows.map((r) => r.variety.id)).toEqual(["d", "e"])
  })

  it("기준일은 남은 품종 중 가장 최근 조사일이다. 빠진 품종의 날짜는 보지 않는다", () => {
    const rows = [
      summary("a", "가", { surveyedOn: "2026-12-02" }),
      summary("b", "나", { surveyedOn: "2026-12-03" }),
      summary("c", "다", { surveyedOn: "2026-12-04", verdict: { kind: "pricey", pct: 30 } }),
    ]
    expect(cheapNow(rows, never).asOf).toBe("2026-12-03")
  })

  it("since는 남은 품종 중 가장 이른 조사일이다. 품종마다 조사일이 달라도 기준일 줄이 날짜를 뭉뚱그리지 않게 한다", () => {
    const rows = [
      summary("a", "가", { surveyedOn: "2026-12-17" }),
      summary("b", "나", { surveyedOn: "2026-12-18" }),
      summary("c", "다", { surveyedOn: "2026-12-10", stale: true }),
    ]
    expect(cheapNow(rows, never)).toMatchObject({ since: "2026-12-17", asOf: "2026-12-18" })
  })

  it("남은 품종이 없으면 asOf null, rows 빈 배열", () => {
    expect(cheapNow([summary("a", "가", { stale: true })], never)).toEqual({ asOf: null, since: null, rows: [] })
    expect(cheapNow([], never)).toEqual({ asOf: null, since: null, rows: [] })
  })

  it("기준일의 달로 제철을 묻고, 제철 묶음 먼저 · 묶음 안은 pct 오름차순 · 같으면 이름순", () => {
    const asked: [string, number][] = []
    const isInSeason = (id: string, month: number) => {
      asked.push([id, month])
      return id === "s1" || id === "s2"
    }
    const rows = [
      summary("n1", "토마토", { verdict: { kind: "cheap", pct: -29 } }),
      summary("s1", "브로콜리", { verdict: { kind: "cheap", pct: -15 } }),
      summary("n2", "홍고추", { verdict: { kind: "cheap", pct: -36 } }),
      summary("n4", "가지", { verdict: { kind: "cheap", pct: -29 } }),
      summary("s2", "대파", { verdict: { kind: "cheap", pct: -18 } }),
      summary("n3", "쪽파", { verdict: { kind: "cheap", pct: -32 } }),
    ]
    const result = cheapNow(rows, isInSeason)
    expect(result.rows.map((r) => [r.variety.name, r.inSeason])).toEqual([
      ["대파", true],
      ["브로콜리", true],
      ["홍고추", false],
      ["쪽파", false],
      ["가지", false],
      ["토마토", false],
    ])
    expect(new Set(asked.map(([, month]) => month))).toEqual(new Set([12]))
  })

  it("pct가 null인 싸요는 묶음 맨 뒤로 보낸다", () => {
    const rows = [summary("a", "가", { verdict: { kind: "cheap", pct: null } }), summary("b", "나", { verdict: { kind: "cheap", pct: -5 } })]
    expect(cheapNow(rows, never).rows.map((r) => r.variety.id)).toEqual(["b", "a"])
  })
})

describe("cheapLevel", () => {
  it("평소 대비 % 절댓값으로 30 이상 3, 20 이상 2, 그 아래 1", () => {
    expect([-45, -30, -29, -20, -19, -1].map(cheapLevel)).toEqual([3, 3, 2, 2, 1, 1])
  })

  it("pct가 null이면 가장 연한 단계", () => {
    expect(cheapLevel(null)).toBe(1)
  })
})
