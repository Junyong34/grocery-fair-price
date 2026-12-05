import type { Metadata } from "next"

import { UnitPriceView } from "@/features/price/unit-price/unit-price-view"
import { createMetadata } from "@/shared/meta"
import { routes } from "@/shared/routes"
import { breadcrumb, JsonLd } from "@/shared/seo/json-ld"
import { unitPriceSeo } from "@/shared/seo/titles"

export const metadata: Metadata = createMetadata({
  ...unitPriceSeo(),
  path: routes.price.unitPrice,
  ogImage: {
    title: "단위가격 계산기",
    subtitle: "100g당 · 100ml당 · 1개당 가격 비교",
    badge: "계산기",
  },
})

// 단위가격 계산기. 시세를 읽는 자리만 화면 안에서 <Suspense>로 나뉜다(UnitPriceView). JSON-LD는 이동 경로만 둔다(스펙 Q14).
export default function Page() {
  return (
    <>
      <JsonLd
        data={breadcrumb([
          { name: unitPriceSeo().title, path: routes.price.unitPrice },
        ])}
      />
      <UnitPriceView />
    </>
  )
}
