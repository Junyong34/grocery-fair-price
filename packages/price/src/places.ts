// 장소별 시세(P3 "어디서 얼마에 팔까")의 순수 계산. 판정을 매기지 않는다(judgment.md 0장 ①).

import type { MarketType, PlaceQuote, VarietyDetail } from "./types"

/** 업태별로 나누고 각각 싼 순으로. */
export function placesByType(places: readonly PlaceQuote[]): Record<MarketType, PlaceQuote[]> {
  const cheapFirst = [...places].sort((a, b) => a.price - b.price)
  return {
    large_retail: cheapFirst.filter((place) => place.type === "large_retail"),
    traditional: cheapFirst.filter((place) => place.type === "traditional"),
  }
}

/** 여러 조사 시장이 모두 같은 값인 체인("대형마트 C 9곳 · 전국 같은 값"). */
export function sameEverywhere(place: PlaceQuote): boolean {
  return place.samples.length > 1 && place.samples.every((price) => price === place.samples[0])
}

/**
 * "어디서"에 보여 줄 것. 축산물처럼 출처가 전국 평균만 내면 조사 시장별 시세가 없다.
 * 그때는 판매처별 판매가(참가격)가 대신하고, 그것도 없으면 섹션을 뺀다(null).
 */
export function placesShown(detail: Pick<VarietyDetail, "places" | "marketTypes" | "shelf">): "markets" | "shelf" | null {
  if (detail.places.length > 0 || detail.marketTypes.length > 0) return "markets"
  return detail.shelf ? "shelf" : null
}
