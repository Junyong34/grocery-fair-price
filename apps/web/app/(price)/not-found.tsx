import type { Metadata } from "next"

import { NotFoundView } from "@/shared/not-found-view"

// 시세 영역에서 notFound()가 불렸을 때(없는 품종 · 상품 등). 셸은 app/(price)/layout.tsx가 그린다.
export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" }

export default function PriceNotFound() {
  return <NotFoundView />
}
