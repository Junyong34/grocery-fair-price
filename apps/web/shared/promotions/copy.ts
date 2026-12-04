// 광고 카드 문구. 판매처 문구(제목 · 본문 · 구성)는 registry.ts에 있다.

import { won } from "@workspace/price/format"

import type { PromoOffer } from "./types"

export const PROMO_COPY = {
  label: "광고",
  /** 장볼날이 판매에 관여하지 않는다는 각주(스펙 D1) */
  disclaimer: "판매처가 직접 판매하며 장볼날은 주문 · 배송에 관여하지 않아요.",
  detailsButton: "규격별 가격 · 전단 크게 보기",
  newWindow: "(새 창)",
  fromPrice: (offer: PromoOffer) => ({ lead: `${offer.label} ${offer.kg}kg`, price: `${won(offer.price)}원`, tail: "부터" }),
  table: { spec: "구성", price: "가격", perKg: "kg당" },
  offerName: (offer: PromoOffer) => `${offer.label} ${offer.kg}kg`,
  lineSub: (offer: PromoOffer, shipping: string | undefined) =>
    [`${offer.kg}kg ${won(offer.price)}원부터`, shipping].filter(Boolean).join(" · "),
}
