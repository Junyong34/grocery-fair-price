// 품종 목록을 다루는 순수 함수(P1 · P2 · P4).

import type { VarietySummary } from "./types"

/** 목록에서 가장 최근 조사일. 근거 한 줄("시세는 10/23 조사")에 쓴다. 빈 목록이면 null. */
export function latestSurveyedOn(rows: readonly { surveyedOn: string }[]): string | null {
  return rows.reduce<string | null>((latest, row) => (latest == null || row.surveyedOn > latest ? row.surveyedOn : latest), null)
}

/** ids 순서대로 행을 고른다. 목록에 없는 id(지운 품종 등)는 건너뛴다. */
export function pickByIds<T extends { id: string }>(rows: readonly T[], ids: readonly string[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]))
  return ids.flatMap((id) => {
    const row = byId.get(id)
    return row ? [row] : []
  })
}

/**
 * 같은 카테고리의 다른 품종 limit개(P3 아래 "다른 품종"). 그 품종 바로 다음부터 목록 끝에서 처음으로 돌아가며 고른다.
 * 맨 앞 몇 개만 고르면 모든 상세가 같은 품종으로만 이어지므로, 품종마다 이웃을 달리해 카테고리 안 모든 상세가 서로 이어지게 한다.
 * 목록에 없는 id면 빈 배열.
 */
export function relatedInCategory<T extends { id: string; category: string }>(rows: readonly T[], id: string, limit: number): T[] {
  const category = rows.find((row) => row.id === id)?.category
  if (category == null) return []
  const same = rows.filter((row) => row.category === category)
  const at = same.findIndex((row) => row.id === id)
  return [...same.slice(at + 1), ...same.slice(0, at)].slice(0, limit)
}

/** 품목이 처음 나온 순서로 묶는다(카테고리 둘러보기 · 상품 카테고리 페이지). 묶음 안 순서는 받은 그대로다. */
export function groupByItem<T extends { item: string }>(rows: readonly T[]): { item: string; rows: T[] }[] {
  const out = new Map<string, T[]>()
  for (const row of rows) {
    const list = out.get(row.item)
    if (list) list.push(row)
    else out.set(row.item, [row])
  }
  return [...out].map(([item, list]) => ({ item, rows: list }))
}

/** 상품이 있는 카테고리 하나(상품 목록 · 카테고리 페이지). items는 품목 이름, 상품이 처음 나온 순서. */
export type ProductCategory = { slug: string; name: string; count: number; items: string[] }

/**
 * 상품이 하나라도 있는 카테고리만 받은 카테고리 순서대로 고르고, 상품 수와 품목 이름을 단다.
 * 카테고리 목록에 없는 이름의 상품은 뺀다(주소를 만들 slug가 없다).
 */
export function productCategories(
  categories: readonly { slug: string; name: string }[],
  products: readonly { category: string; item: string }[]
): ProductCategory[] {
  return categories.flatMap(({ slug, name }) => {
    const own = products.filter((product) => product.category === name)
    return own.length ? [{ slug, name, count: own.length, items: [...new Set(own.map((product) => product.item))] }] : []
  })
}

/** 상품 카테고리는 없지만 시세 품종이 있는 카테고리 묶음(예: 과일). 상품 목록 허브에서 시세 상세로 잇는 길에 쓴다. */
export type VarietyCategoryGroup<T extends { category: string }> = {
  slug: string
  name: string
  varieties: T[]
}

/**
 * 상품이 없어 productCategories에서 빠진 카테고리 가운데, 시세 품종이 하나 이상 있는 카테고리를 추린다.
 * 카테고리 순서와 품종 순서는 받은 그대로 유지한다.
 */
export function varietiesWithoutProductCategory<T extends { category: string }>(
  categories: readonly { slug: string; name: string }[],
  products: readonly { category: string }[],
  varieties: readonly T[]
): VarietyCategoryGroup<T>[] {
  const withProducts = new Set(products.map((product) => product.category))
  return categories.flatMap(({ slug, name }) => {
    if (withProducts.has(name)) return []
    const own = varieties.filter((variety) => variety.category === name)
    return own.length ? [{ slug, name, varieties: own }] : []
  })
}

/** 시세 홈 "평소보다 싼 식재료" 섹션. rows는 정렬된 전체이고, 화면이 앞 몇 개와 나머지로 나눈다. */
export type CheapNow = {
  /** 섹션 기준일. 고른 품종이 없으면 null */
  asOf: string | null
  /** 고른 품종 중 가장 이른 조사일. 품종마다 조사일이 다르면 기준일 줄을 기간으로 쓴다. 고른 품종이 없으면 null */
  since: string | null
  rows: { variety: VarietySummary; inSeason: boolean }[]
}

/**
 * 평소보다 싼 품종을 고르고 정렬한다(price-home-cheap-now 스펙 2장).
 * 오래되거나 표본이 모자란 값은 "싸다"고 내세우지 않는다. 기준일의 달에 제철인 품종이 먼저, 묶음 안은 더 싼 것 먼저.
 * 제철 여부는 받아서 쓴다: 같은 층인 packages/seasonal을 import하지 않는다.
 */
export function cheapNow(
  rows: readonly VarietySummary[],
  isInSeason: (id: string, month: number) => boolean
): CheapNow {
  const cheap = rows.filter((row) => row.verdict.kind === "cheap" && !row.stale && row.meetsMinN !== false)
  const asOf = latestSurveyedOn(cheap)
  if (asOf == null) return { asOf: null, since: null, rows: [] }
  const since = cheap.reduce((min, row) => (row.surveyedOn < min ? row.surveyedOn : min), asOf)
  const month = Number(asOf.slice(5, 7))
  const pct = (row: VarietySummary) => row.verdict.pct ?? Number.POSITIVE_INFINITY
  return {
    asOf,
    since,
    rows: cheap
      .map((variety) => ({ variety, inSeason: isInSeason(variety.id, month) }))
      .sort(
        (a, b) =>
          Number(b.inSeason) - Number(a.inSeason) ||
          pct(a.variety) - pct(b.variety) ||
          a.variety.name.localeCompare(b.variety.name, "ko")
      ),
  }
}

/** 히트맵 타일의 진하기. 평소 대비 % 절댓값이 30 이상이면 3, 20 이상이면 2, 그 아래(또는 판정 전)는 1. */
export function cheapLevel(pct: number | null): 1 | 2 | 3 {
  const off = Math.abs(pct ?? 0)
  return off >= 30 ? 3 : off >= 20 ? 2 : 1
}
