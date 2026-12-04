import type { PromoOffer, PromoPlacement, Promotion } from "./types"

type Query = {
  placement: PromoPlacement
  /** 제철 자리(seasonal-*)의 품종 id */
  foodId?: string
  /** 시세 자리(price-variety)의 품종 id */
  varietyId?: string
  /** 서울 날짜 YYYY-MM-DD */
  on: string
}

/** 자리 · 대상 · 기간이 맞는 광고 중 목록 앞쪽 하나. 없으면 null */
export function findPromotion(promotions: readonly Promotion[], query: Query): Promotion | null {
  const isPrice = query.placement === "price-variety"
  const id = isPrice ? query.varietyId : query.foodId
  if (!id) return null
  return (
    promotions.find((promo) => {
      const ids = isPrice ? promo.targets.varietyIds : promo.targets.foodIds
      return (
        promo.placements.includes(query.placement) &&
        ids.includes(id) &&
        promo.period.from <= query.on &&
        query.on <= promo.period.to
      )
    }) ?? null
  )
}

/** kg당 값(원 단위 반올림). 판정이 아니라 계산만 보인다(스펙 D2) */
export function pricePerKg(offer: PromoOffer): number {
  return Math.round(offer.price / offer.kg)
}

/** "N원부터"에 쓰는 가장 싼 구성 */
export function cheapestOffer(promo: Promotion): PromoOffer {
  return promo.offers.reduce((min, offer) => (offer.price < min.price ? offer : min))
}
