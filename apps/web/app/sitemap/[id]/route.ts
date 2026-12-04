import { productCategories } from "@workspace/price/list"

import { getPriceSource } from "@/features/price/data/price-source"
import { absoluteUrl } from "@/shared/meta"
import { routes } from "@/shared/routes"
import {
  buildSitemapXml,
  isSitemapSection,
  SITEMAP_SECTIONS,
  staticSitemapEntries,
  type SitemapEntry,
  type SitemapSection,
} from "@/shared/seo/pages"

// 섹션별 하위 사이트맵(/sitemap/<id>.xml). 전체 인덱스는 app/sitemap.xml/route.ts가 낸다.
// Next 메타데이터 규약 app/sitemap.ts에 generateSitemaps를 쓰면 /sitemap.xml이 404가 되고
// app/sitemap.xml/route.ts와도 충돌하므로, 인덱스와 하위 사이트맵을 Route Handler 한 쌍으로 둔다.
export function generateStaticParams(): { id: string }[] {
  return SITEMAP_SECTIONS.map((section) => ({ id: `${section}.xml` }))
}

async function dataEntriesOf(section: SitemapSection): Promise<SitemapEntry[]> {
  if (section === "prices") {
    const varieties = await getPriceSource().listVarieties()
    return varieties.map((variety) => ({ path: routes.price.variety(variety.id) }))
  }
  if (section === "products") {
    const source = getPriceSource()
    const [products, categories] = await Promise.all([source.listProducts(), source.listCategories()])
    return [
      ...productCategories(categories, products).map(({ slug }) => ({ path: routes.price.productCategory(slug) })),
      ...products.map((product) => ({ path: routes.price.product(product.id) })),
    ]
  }
  return []
}

export async function GET(_request: Request, props: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await props.params
  if (!id.endsWith(".xml")) return new Response(null, { status: 404 })
  const section = id.slice(0, -".xml".length)
  if (!isSitemapSection(section)) return new Response(null, { status: 404 })

  const entries: SitemapEntry[] = [...staticSitemapEntries(section), ...(await dataEntriesOf(section))]
  const xml = buildSitemapXml(
    entries.map(({ path, images, lastModified }) => ({
      url: absoluteUrl(path),
      ...(lastModified && { lastModified }),
      ...(images && { images: images.map(absoluteUrl) }),
    })),
  )
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  })
}
