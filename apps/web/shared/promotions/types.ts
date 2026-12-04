// 품종 상세에 넣는 판매처 광고. 스펙: .scratch/promo-banner/spec.md

/**
 * 광고가 보이는 자리. 1i 전체 페이지 · 1i 바텀시트(@sheet) · P3 시세 상세.
 * 분석 이벤트의 placement 값으로도 쓴다.
 */
export type PromoPlacement = "seasonal-food" | "seasonal-sheet" | "price-variety"

/** 판매 구성 하나. label은 판매처가 붙인 이름(선물용 · 가정용 · 주스용), note는 크기 같은 덧말 */
export type PromoOffer = { label: string; kg: number; price: number; note?: string }

export type PromoImage = { src: string; alt: string; width: number; height: number }

export type Promotion = {
  id: string
  /** foodIds는 제철 자리(1i), varietyIds는 시세 자리(P3)에서 본다 */
  targets: { foodIds: readonly string[]; varietyIds: readonly string[] }
  placements: readonly PromoPlacement[]
  seller: { name: string; region: string }
  headline: string
  body: string
  offers: readonly PromoOffer[]
  /** 배송 안내 줄. 첫 항목을 강조한다 */
  shipping: readonly string[]
  thumbnail: PromoImage
  /** 판매처 원본 전단. 바텀시트에서만 불러온다 */
  poster?: PromoImage
  /** 주문 링크. 새 창, rel="sponsored" */
  cta: { label: string; href: string }
  /** 서울 날짜 YYYY-MM-DD, 양 끝 포함 */
  period: { from: string; to: string }
}
