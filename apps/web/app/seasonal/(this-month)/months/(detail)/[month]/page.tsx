import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { MONTHS_INDEX_COPY } from "@workspace/seasonal/data/copy"
import { isMonth, MONTHS, type Month } from "@workspace/seasonal/data/months"

import { MonthView } from "@/features/seasonal/month-timeline/month-view"
import { createMetadata } from "@/shared/meta"
import { routes } from "@/shared/routes"
import { breadcrumb, JsonLd, webPageWithPrimaryImage } from "@/shared/seo/json-ld"
import { monthImage } from "@/shared/seo/search-images"
import { monthSeo } from "@/shared/seo/titles"

// 달을 바꿀 때는 새 달이 준비될 때까지 지금 달을 그대로 둔다. 페이지에 Suspense 대체 화면을 두면 그 순간 문서가 짧아져
// 스크롤이 위로 끌려갔다가 돌아온다(고정 줄 상태에서 페이지 상단이 비친다). 열두 달 모두 정적이라 기다림은 짧다.
export const instant = false

export function generateStaticParams() {
  return MONTHS.map((month) => ({ month: String(month) }))
}

export async function generateMetadata(
  props: PageProps<"/seasonal/months/[month]">
): Promise<Metadata> {
  const { month } = await props.params
  if (!isMonth(month)) return {}
  const m = Number(month) as Month
  return createMetadata({
    ...monthSeo(m),
    path: routes.seasonal.month(m),
    ogImage: monthImage(m),
  })
}

export default async function Page({
  params,
}: PageProps<"/seasonal/months/[month]">) {
  const { month } = await params
  if (!isMonth(month)) notFound()
  const m = Number(month) as Month
  return (
    <>
      <JsonLd
        data={breadcrumb([
          { name: MONTHS_INDEX_COPY.title, path: routes.seasonal.months },
          { name: monthSeo(m).title, path: routes.seasonal.month(m) },
        ])}
      />
      <JsonLd data={webPageWithPrimaryImage(routes.seasonal.month(m), monthImage(m).url)} />
      <MonthView month={m} />
    </>
  )
}
