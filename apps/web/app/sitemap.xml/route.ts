import { absoluteUrl } from "@/shared/meta"
import { buildSitemapIndexXml, SITEMAP_SECTIONS, sitemapPath } from "@/shared/seo/pages"

// 섹션별 하위 사이트맵(/sitemap/<id>.xml)을 묶는 사이트맵 인덱스.
// 기존 Search Console · robots.txt의 /sitemap.xml 주소를 유지하면서 섹션별 색인 통계를 나눠 본다.
export async function GET(): Promise<Response> {
  const xml = buildSitemapIndexXml(SITEMAP_SECTIONS.map((section) => absoluteUrl(sitemapPath(section))))
  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  })
}
