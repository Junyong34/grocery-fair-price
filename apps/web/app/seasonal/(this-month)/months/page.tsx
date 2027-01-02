import { MONTHS_INDEX_COPY } from "@workspace/seasonal/data/copy"

import { MonthsIndex } from "@/features/seasonal/month-timeline/months-index"
import { createMetadata } from "@/shared/meta"
import { breadcrumb, JsonLd, webPageWithPrimaryImage } from "@/shared/seo/json-ld"
import { YEAR_IMAGE } from "@/shared/seo/search-images"
import { monthsIndexSeo } from "@/shared/seo/titles"
import { routes } from "@/shared/routes"

export const metadata = createMetadata({
  ...monthsIndexSeo(),
  path: routes.seasonal.months,
  ogImage: YEAR_IMAGE,
})

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumb([{ name: MONTHS_INDEX_COPY.title, path: routes.seasonal.months }])} />
      <JsonLd data={webPageWithPrimaryImage(routes.seasonal.months, YEAR_IMAGE.url)} />
      <MonthsIndex />
    </>
  )
}
