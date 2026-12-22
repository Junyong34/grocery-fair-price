import { readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

import { FESTIVALS } from "@workspace/seasonal/data/festivals"
import { FOODS, isDrawn } from "@workspace/seasonal/data/foods"
import { BABY_FRUIT_STAGES } from "@workspace/seasonal/data/infant-fruits"
import { INDEXABLE_PAIRINGS } from "@workspace/seasonal/data/infant-pairings"
import { calendarPreview } from "@workspace/seasonal/print/listing"

import { DOWNLOADS } from "@/shared/downloads-manifest"

import {
  buildSitemapIndexXml,
  buildSitemapXml,
  DATA_SEO_PAGES,
  downloadsSitemapEntry,
  isSitemapSection,
  NOINDEX_PAGES,
  NOINDEX_ROUTES,
  REDIRECT_ROUTES,
  SEO_PAGES,
  SITEMAP_SECTION_OF,
  SITEMAP_SECTIONS,
  seoPolicyOf,
  sitemapPath,
  staticSitemapEntries,
} from "./pages"
import { routePatternOf } from "./route-pattern"

const APP_DIR = fileURLToPath(new URL("../../app", import.meta.url))

// app/ 아래 모든 page 파일의 라우트 패턴. @slot·가로채기 라우트는 자기 주소가 없어 뺀다.
const pagePatterns = readdirSync(APP_DIR, { recursive: true, encoding: "utf8" })
  .filter((file) => /(^|[\\/])page\.(tsx|ts|jsx|js|mdx)$/.test(file))
  .map(routePatternOf)
  .filter((pattern): pattern is string => pattern !== null)

const HINT = "새 페이지는 apps/web/shared/seo/pages.ts에 등록한다. 절차: apps/web/docs/seo.md"

describe("SEO 레지스트리 가드", () => {
  it("모든 페이지가 색인 대상·noindex·리디렉션 가운데 하나로 등록되어 있다", () => {
    const missing = pagePatterns.filter((pattern) => seoPolicyOf(pattern) === undefined)
    expect(missing, HINT).toEqual([])
  })

  it("레지스트리에 적힌 라우트는 실제 페이지가 있다", () => {
    const registered = [...Object.keys(SEO_PAGES), ...DATA_SEO_PAGES, ...REDIRECT_ROUTES, ...NOINDEX_PAGES]
    const orphans = registered.filter((pattern) => !pagePatterns.includes(pattern))
    expect(orphans, "지운 페이지는 pages.ts에서도 지운다").toEqual([])
    const unusedPrefixes = NOINDEX_ROUTES.filter((prefix) => !pagePatterns.some((pattern) => pattern === prefix || pattern.startsWith(`${prefix}/`)))
    expect(unusedPrefixes, "지운 페이지는 pages.ts에서도 지운다").toEqual([])
  })

  it("색인 대상은 noindex 접두 경로 아래에 있지 않다", () => {
    const both = Object.keys(SEO_PAGES).filter((pattern) => NOINDEX_PAGES.includes(pattern) || NOINDEX_ROUTES.some((prefix) => pattern === prefix || pattern.startsWith(`${prefix}/`)))
    expect(both).toEqual([])
  })
})

describe("상품 색인", () => {
  it("상품 상세는 noindex, 상품 목록과 카테고리 페이지는 색인한다", () => {
    expect(seoPolicyOf("/products/[product]")).toBe("noindex")
    expect(seoPolicyOf("/products")).toBe("index")
    expect(seoPolicyOf("/products/categories/[category]")).toBe("index")
  })
})

describe("SEO_PAGES", () => {
  const paths = Object.values(SEO_PAGES).flatMap((entries) => entries().map((entry) => entry.path))

  it("sitemap 경로는 겹치지 않는 절대 경로다", () => {
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.every((path) => path.startsWith("/") && !path.includes("#"))).toBe(true)
  })

  it("품종 페이지는 그림이 있을 때만 일러스트를 이미지로 알린다", () => {
    const foods = SEO_PAGES["/seasonal/foods/[food]"]!()
    const crab = foods.find((entry) => entry.path === "/seasonal/foods/snow-crab")!
    expect(crab.images).toEqual(["/foods/snow-crab/color.svg"])
    // 2026-10-23부터 모든 품종에 그림이 있다. 그림 없는 품종이 다시 생기면 그 페이지에는 이미지가 없어야 한다.
    for (const food of FOODS.filter((food) => !isDrawn(food.id)))
      expect(foods.find((entry) => entry.path === `/seasonal/foods/${food.id}`)!.images).toBeUndefined()
  })

  it("재료별 궁합은 색인하는 재료만 펼친다", () => {
    const pairings = SEO_PAGES["/baby-food/pairings/[ingredient]"]!().map((entry) => entry.path)
    expect(pairings).toContain("/baby-food/pairings/beef")
    expect(pairings).not.toContain("/baby-food/pairings/napa-cabbage")
  })

  it("다운로드 허브는 최신 게시 연도 대표 달력 미리보기가 있을 때만 이미지로 알린다", () => {
    const [entry] = SEO_PAGES["/seasonal/downloads"]!()
    const preview = calendarPreview(DOWNLOADS.editions)
    expect(entry).toEqual({
      path: "/seasonal/downloads",
      ...(preview && { images: [preview.thumbnail.path] }),
    })

    expect(downloadsSitemapEntry([])).toEqual({ path: "/seasonal/downloads" })

    const yearlessOnly = DOWNLOADS.editions.filter((edition) => edition.year === undefined)
    expect(downloadsSitemapEntry(yearlessOnly)).toEqual({ path: "/seasonal/downloads" })

    const withoutThumbnails = DOWNLOADS.editions.map((edition) => ({ ...edition, thumbnails: [] }))
    expect(downloadsSitemapEntry(withoutThumbnails)).toEqual({ path: "/seasonal/downloads" })
  })

  it("정적 사이트맵에 noindex 경로나 PDF 파일 경로가 섞이지 않는다", () => {
    for (const forbidden of [
      "/products/1786",
      "/search",
      "/basket",
      "/settings",
      "/seasonal/my-table",
      "/baby-food",
    ]) {
      expect(paths).not.toContain(forbidden)
    }
    expect(paths.some((path) => path.endsWith("/a4"))).toBe(false)
  })

  it("정적 생성되는 상세 페이지를 모두 담는다", () => {
    // P1 1 + 2a 1 + 2b 목록 1 + 월 12 + 3a 목록 1 + 계절 4 + 식재료 1 + 카테고리별 월 36 + 제철 회 12 + 이유식 궁합표 1 + 색인하는 재료별 궁합 + 과일 시기 1 + 과일 6단계 + PDF 내려받기 1 + 개인정보 처리방침 1 + 상품 목록 1 + 단위가격 계산기 1 + 게시된 에디션 + 명절 + 품종
    expect(paths).toHaveLength(
      1 +
        1 +
        1 +
        12 +
        1 +
        4 +
        1 +
        36 +
        12 +
        1 +
        1 +
        1 +
        1 +
        1 +
        1 +
        BABY_FRUIT_STAGES.length +
        DOWNLOADS.editions.length +
        FESTIVALS.length +
        FOODS.length +
        INDEXABLE_PAIRINGS.length,
    )
  })
})

describe("섹션별 사이트맵", () => {
  it("모든 색인 대상 라우트(SEO_PAGES · DATA_SEO_PAGES)는 정확히 한 섹션에 속한다", () => {
    const indexable = [...Object.keys(SEO_PAGES), ...DATA_SEO_PAGES].sort()
    const mapped = Object.keys(SITEMAP_SECTION_OF).sort()
    expect(mapped).toEqual(indexable)
    for (const section of Object.values(SITEMAP_SECTION_OF)) {
      expect(isSitemapSection(section)).toBe(true)
    }
  })

  it("섹션별 정적 경로를 모두 합치면 SEO_PAGES 전체와 중복 없이 같다", () => {
    const allFromPages = Object.values(SEO_PAGES)
      .flatMap((entries) => entries().map((entry) => entry.path))
      .sort()
    const allFromSections = SITEMAP_SECTIONS.flatMap((section) =>
      staticSitemapEntries(section).map((entry) => entry.path),
    ).sort()
    expect(allFromSections).toEqual(allFromPages)
    expect(new Set(allFromSections).size).toBe(allFromSections.length)
  })

  it("주요 경로가 의도한 섹션에 배치된다", () => {
    expect(staticSitemapEntries("seasonal").map((e) => e.path)).toContain("/seasonal")
    expect(staticSitemapEntries("seasonal").map((e) => e.path)).toContain("/seasonal/foods/apple")
    expect(staticSitemapEntries("prices").map((e) => e.path)).toContain("/")
    expect(staticSitemapEntries("products").map((e) => e.path)).toContain("/products")
    expect(staticSitemapEntries("baby-food").map((e) => e.path)).toContain("/baby-food/pairings")
    expect(staticSitemapEntries("baby-food").map((e) => e.path)).toContain("/baby-food/fruits")
  })

  it("사이트맵 인덱스 XML을 올바르게 만든다", () => {
    const urls = SITEMAP_SECTIONS.map((section) => `https://jangbol.kr${sitemapPath(section)}`)
    const xml = buildSitemapIndexXml(urls)
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
    expect(xml).toContain('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(xml).toContain("<loc>https://jangbol.kr/sitemap/seasonal.xml</loc>")
    expect(xml).toContain("<loc>https://jangbol.kr/sitemap/prices.xml</loc>")
    expect(xml).toContain("<loc>https://jangbol.kr/sitemap/products.xml</loc>")
    expect(xml).toContain("<loc>https://jangbol.kr/sitemap/baby-food.xml</loc>")
    expect(xml).toContain("</sitemapindex>")
  })

  it("하위 사이트맵 XML은 이미지·수정일·XML 이스케이프를 올바르게 낸다", () => {
    const plain = buildSitemapXml([{ url: "https://jangbol.kr/prices/apple?a=1&b=2" }])
    expect(plain).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    expect(plain).not.toContain("xmlns:image")
    expect(plain).toContain("<loc>https://jangbol.kr/prices/apple?a=1&amp;b=2</loc>")

    const withImage = buildSitemapXml([
      {
        url: "https://jangbol.kr/seasonal/foods/apple",
        lastModified: "2026-12-04",
        images: ["https://jangbol.kr/foods/apple/color.svg"],
      },
    ])
    expect(withImage).toContain('xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"')
    expect(withImage).toContain("<lastmod>2026-12-04</lastmod>")
    expect(withImage).toContain("<image:image><image:loc>https://jangbol.kr/foods/apple/color.svg</image:loc></image:image>")
  })
})
