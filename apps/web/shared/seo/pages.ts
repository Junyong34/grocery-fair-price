// 색인 정책의 단일 출처. 모든 페이지는 아래 셋 가운데 한 곳에 등록한다.
// 빠뜨리면 pages.test.ts(가드 테스트)가 실패한다. 절차와 근거: apps/web/docs/seo.md, .scratch/seo/spec.md

import { FESTIVALS } from "@workspace/seasonal/data/festivals"
import { BABY_FRUIT_STAGES } from "@workspace/seasonal/data/infant-fruits"
import { INDEXABLE_PAIRINGS } from "@workspace/seasonal/data/infant-pairings"
import { FOODS, isDrawn } from "@workspace/seasonal/data/foods"
import { MONTHLY_INGREDIENT_CATEGORIES } from "@workspace/seasonal/data/ingredient-calendar"
import { MONTHS } from "@workspace/seasonal/data/months"
import { monthImagePath, YEAR_IMAGE_PATH } from "@workspace/seasonal/data/search-images"
import { SEASONS } from "@workspace/seasonal/data/seasons"

import type { ManifestEntry } from "@workspace/seasonal/print/edition"
import { calendarPreview } from "@workspace/seasonal/print/listing"

import { DOWNLOADS } from "@/shared/downloads-manifest"
import { routes } from "@/shared/routes"

/** 다운로드 목록의 사이트맵 항목. 최신 게시 연도 달력 미리보기가 있으면 이미지로 알린다. */
export function downloadsSitemapEntry(editions: readonly ManifestEntry[]): SitemapEntry {
  const preview = calendarPreview(editions)
  return {
    path: routes.seasonal.downloads,
    ...(preview && { images: [preview.thumbnail.path] }),
  }
}

/** sitemap의 한 줄. 경로는 routes로 만든 상대 경로이고, sitemap.ts가 절대 주소로 바꾼다. */
export type SitemapEntry = {
  path: string
  /** 페이지의 대표 그림(상대 경로). 이미지 sitemap이 된다. */
  images?: readonly string[]
  /** 본문·구조화 데이터·링크가 실제로 바뀐 날짜(YYYY-MM-DD). 모르면 비운다. 빌드 시각을 넣지 않는다. */
  lastModified?: string
}

/**
 * 색인 대상. 키는 Next 라우트 패턴(app/ 폴더 구조에서 라우트 그룹을 뺀 것), 값은 그 패턴이 만드는 sitemap 줄이다.
 * 동적 세그먼트는 generateStaticParams와 같은 목록을 펼친다. 키의 오타는 가드 테스트가 잡는다.
 */
export const SEO_PAGES: Readonly<Record<string, () => readonly SitemapEntry[]>> = {
  // P1 시세 메인
  "/": () => [{ path: routes.home }],
  "/seasonal": () => [{ path: routes.seasonal.root, images: [YEAR_IMAGE_PATH] }],
  // 2a를 (연, 월)마다 미리 그린 내부 경로. proxy.ts가 /seasonal을 여기로 rewrite하므로 공개 주소는 위의 /seasonal 하나다.
  // 메타데이터는 /seasonal의 것(색인, canonical /seasonal)이고 sitemap 줄은 없다.
  "/seasonal/at/[yearMonth]": () => [],
  "/seasonal/months": () => [{ path: routes.seasonal.months, images: [YEAR_IMAGE_PATH] }],
  "/seasonal/months/[month]": () => MONTHS.map((month) => ({ path: routes.seasonal.month(month), images: [monthImagePath(month)] })),
  "/seasonal/seasons": () => [{ path: routes.seasonal.seasons }],
  "/seasonal/downloads": () => [downloadsSitemapEntry(DOWNLOADS.editions)],
  "/baby-food/pairings": () => [{ path: routes.babyFood.pairings }],
  // 재료별 궁합. 관계가 적은 재료는 페이지만 두고 noindex라 펼치지 않는다(isPairingPageIndexable).
  "/baby-food/pairings/[ingredient]": () => INDEXABLE_PAIRINGS.map(({ id }) => ({ path: routes.babyFood.ingredient(id) })),
  // 월령별 과일 시기 메인 허브
  "/baby-food/fruits": () => [{ path: routes.babyFood.fruits }],
  // 월령 단계별 과일 시기 (6단계)
  "/baby-food/fruits/[stage]": () => BABY_FRUIT_STAGES.map((stage) => ({ path: routes.babyFood.fruitsStage(stage.id) })),
  // 단위가격 계산기. 정적 예시 · 가격표시제 안내가 서버 HTML에 있다(.scratch/unit-price-calculator/spec.md Q14)
  "/unit-price": () => [{ path: routes.price.unitPrice }],
  // 상품 목록(상품 카테고리 고르기)
  "/products": () => [{ path: routes.price.products }],
  "/privacy": () => [{ path: routes.privacy }],
  // 게시된 에디션 상세. 썸네일을 이미지 sitemap으로 알린다. PDF 파일 주소는 색인하지 않는다(ADR 0003).
  "/seasonal/downloads/[edition]": () =>
    DOWNLOADS.editions.map((edition) => ({ path: routes.seasonal.download(edition.id), images: edition.thumbnails.map((thumbnail) => thumbnail.path) })),
  "/seasonal/seasons/[season]": () => SEASONS.map((season) => ({ path: routes.seasonal.season(season) })),
  "/seasonal/ingredients": () => [{ path: routes.seasonal.ingredients }],
  "/seasonal/ingredients/[category]/[month]": () =>
    MONTHLY_INGREDIENT_CATEGORIES.flatMap(({ slug }) =>
      MONTHS.map((month) => ({ path: routes.seasonal.ingredientMonth(slug, month) }))
    ),
  "/seasonal/sashimi/[month]": () => MONTHS.map((month) => ({ path: routes.seasonal.sashimiMonth(month) })),
  "/seasonal/festivals/[festival]": () => FESTIVALS.map(({ slug }) => ({ path: routes.seasonal.festival(slug) })),
  // 그림이 있는 품종은 일러스트를 이미지 sitemap으로 알린다(FoodImage가 그리는 그 파일).
  "/seasonal/foods/[food]": () =>
    FOODS.map((food) => ({
      path: routes.seasonal.food(food.id),
      ...(isDrawn(food.id) && { images: [`/foods/${food.id}/color.svg`] }),
    })),
}

/**
 * 색인 대상이지만 경로 목록을 데이터 입구(features/price/data)에서 읽어야 하는 라우트.
 * shared는 features를 import하지 않으므로 app/sitemap.ts가 목록을 펼친다.
 */
export const DATA_SEO_PAGES: readonly string[] = [
  // P3 품종 상세
  "/prices/[variety]",
  // 상품 카테고리 페이지(상품이 있는 카테고리)
  "/products/categories/[category]",
]

/**
 * 섹션별 사이트맵 id 목록. Search Console에서 영역별 발견·크롤링·색인 현황을 분리해 보기 위해 나눈다.
 * app/sitemap.ts의 generateSitemaps가 /sitemap/[id].xml을 만들고, app/sitemap.xml/route.ts가 이를 묶는 인덱스를 낸다.
 */
export const SITEMAP_SECTIONS = ["seasonal", "prices", "products", "baby-food"] as const

export type SitemapSection = (typeof SITEMAP_SECTIONS)[number]

/** 모든 색인 대상 라우트(SEO_PAGES · DATA_SEO_PAGES)의 사이트맵 섹션 배정. 빠뜨리면 가드 테스트가 실패한다. */
export const SITEMAP_SECTION_OF: Readonly<Record<string, SitemapSection>> = {
  "/": "prices",
  "/privacy": "prices",
  "/unit-price": "prices",
  "/prices/[variety]": "prices",
  "/products": "products",
  "/products/categories/[category]": "products",
  "/baby-food/pairings": "baby-food",
  "/baby-food/pairings/[ingredient]": "baby-food",
  "/baby-food/fruits": "baby-food",
  "/baby-food/fruits/[stage]": "baby-food",
  "/seasonal": "seasonal",
  "/seasonal/at/[yearMonth]": "seasonal",
  "/seasonal/months": "seasonal",
  "/seasonal/months/[month]": "seasonal",
  "/seasonal/seasons": "seasonal",
  "/seasonal/seasons/[season]": "seasonal",
  "/seasonal/downloads": "seasonal",
  "/seasonal/downloads/[edition]": "seasonal",
  "/seasonal/ingredients": "seasonal",
  "/seasonal/ingredients/[category]/[month]": "seasonal",
  "/seasonal/sashimi/[month]": "seasonal",
  "/seasonal/festivals/[festival]": "seasonal",
  "/seasonal/foods/[food]": "seasonal",
}

export function isSitemapSection(value: string): value is SitemapSection {
  return (SITEMAP_SECTIONS as readonly string[]).includes(value)
}

/** Next generateSitemaps()가 만드는 하위 사이트맵 경로(/sitemap/<id>.xml). */
export function sitemapPath(section: SitemapSection): string {
  return `/sitemap/${section}.xml`
}

/** 한 섹션에 속한 정적 사이트맵 줄(SEO_PAGES). 동적 데이터 경로(DATA_SEO_PAGES)는 app/sitemap.ts가 더한다. */
export function staticSitemapEntries(section: SitemapSection): SitemapEntry[] {
  return Object.entries(SEO_PAGES)
    .filter(([pattern]) => SITEMAP_SECTION_OF[pattern] === section)
    .flatMap(([, entries]) => entries())
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;")
}

/** 하위 사이트맵 절대 주소 목록으로 표준 sitemapindex XML을 만든다. */
export function buildSitemapIndexXml(sitemapUrls: readonly string[]): string {
  const items = sitemapUrls.map((url) => `<sitemap><loc>${escapeXml(url)}</loc></sitemap>`).join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`
}

export type ResolvedSitemapEntry = {
  url: string
  images?: readonly string[]
  lastModified?: string
}

/** 절대 주소로 펼친 항목 목록으로 표준 urlset XML을 만든다. 이미지가 하나라도 있으면 image 네임스페이스를 붙인다. */
export function buildSitemapXml(entries: readonly ResolvedSitemapEntry[]): string {
  const hasImages = entries.some((entry) => entry.images && entry.images.length > 0)
  const attrs = hasImages
    ? 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
  const items = entries
    .map(({ url, images, lastModified }) => {
      const parts = [`<loc>${escapeXml(url)}</loc>`]
      if (images?.length) {
        for (const image of images) parts.push(`<image:image><image:loc>${escapeXml(image)}</image:loc></image:image>`)
      }
      if (lastModified) parts.push(`<lastmod>${escapeXml(lastModified)}</lastmod>`)
      return `<url>\n${parts.join("\n")}\n</url>`
    })
    .join("\n")
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset ${attrs}>\n${items}\n</urlset>\n`
}

/**
 * 색인하지 않는 라우트(접두 경로). 페이지는 createMetadata({ noIndex: true })나 layout의 robots로 noindex를 낸다.
 * robots.txt의 Disallow로 막지 않는다. 막으면 크롤러가 noindex를 읽지 못해 주소만 색인에 남을 수 있다.
 */
export const NOINDEX_ROUTES: readonly string[] = [
  // P2 품종 검색: 검색어마다 다른 결과라 색인할 본문이 없다.
  "/search",
  "/baby-food/result",
  // P4 담은 품종: 기기에 저장된 목록으로 채워져 크롤러에게는 빈 화면이다.
  "/basket",
  // 설정 · 데이터 출처: 기기 값으로 채워지는 화면이고 검색으로 찾아올 내용이 아니다.
  "/settings",
  // 1h 나의 식탁: 기기에 저장된 기록으로 채워져 크롤러에게는 빈 화면이다.
  "/seasonal/my-table",
  // PDF 인쇄 페이지. 개발 서버에서만 열리고 운영에서는 404다(.scratch/calendar-print/spec.md).
  "/print",
  // 인쇄물 어드민. 개발 서버에서만 열린다.
  "/admin",
]

/** 형제 · 자식 주소가 색인 대상이라 접두 경로로 묶을 수 없는 경우, 이 라우트 패턴 자체에만 noindex를 적용한다. */
export const NOINDEX_PAGES: readonly string[] = [
  routes.babyFood.root,
  // 참가격 상품 상세 454개(2026-12-21). 판정이 없고 본문이 서로 비슷해, 색인은 카테고리 페이지와 품종 상세에 모은다. 페이지와 내부 링크는 그대로 둔다.
  "/products/[product]",
]

/** 다른 페이지로 보내기만 하는 라우트. sitemap에 넣지 않는다. */
// 지금은 없다. "/"는 2026-10-27부터 P1 시세 메인이다.
export const REDIRECT_ROUTES: readonly string[] = []

export type SeoPolicy = "index" | "noindex" | "redirect"

/** 라우트 패턴의 색인 정책. 어디에도 없으면 undefined(가드 테스트가 실패한다). */
export function seoPolicyOf(pattern: string): SeoPolicy | undefined {
  if (pattern in SEO_PAGES || DATA_SEO_PAGES.includes(pattern)) return "index"
  if (NOINDEX_PAGES.includes(pattern) || NOINDEX_ROUTES.some((prefix) => pattern === prefix || pattern.startsWith(`${prefix}/`))) return "noindex"
  if (REDIRECT_ROUTES.includes(pattern)) return "redirect"
  return undefined
}
