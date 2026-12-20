import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { SEASON_COPY } from "@workspace/seasonal/data/copy"
import { isSeason, SEASONS } from "@workspace/seasonal/data/seasons"

import { SeasonDetail } from "@/features/seasonal/seasons/season-detail"
import { createMetadata } from "@/shared/meta"
import { routes } from "@/shared/routes"
import { breadcrumb, JsonLd } from "@/shared/seo/json-ld"
import { seasonSeo, seasonsIndexSeo } from "@/shared/seo/titles"

export function generateStaticParams() {
  return SEASONS.map((season) => ({ season }))
}

export async function generateMetadata(
  props: PageProps<"/seasonal/seasons/[season]">
): Promise<Metadata> {
  const { season } = await props.params
  if (!isSeason(season)) return {}
  const info = SEASON_COPY[season]
  return createMetadata({
    ...seasonSeo(season),
    path: routes.seasonal.season(season),
    ogImage: {
      title: `${info.name}의 제철`,
      subtitle: info.description,
      badge: info.name,
      season,
    },
  })
}

export const instant = false

export default async function Page({ params }: PageProps<"/seasonal/seasons/[season]">) {
  const { season } = await params
  if (!isSeason(season)) notFound()
  return (
    <>
      <JsonLd
        data={breadcrumb([
          { name: seasonsIndexSeo().title, path: routes.seasonal.seasons },
          { name: seasonSeo(season).title, path: routes.seasonal.season(season) },
        ])}
      />
      <SeasonDetail season={season} />
    </>
  )
}
