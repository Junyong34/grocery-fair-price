import { todayKey } from "@workspace/seasonal/calendar/today-marks"

import type { PromoOffer, PromoPlacement, Promotion } from "./types"

type Query = {
  placement: PromoPlacement
  /** 제철 자리(seasonal-*)의 품종 id */
  foodId?: string
  /** 시세 자리(price-variety)의 품종 id */
  varietyId?: string
  /**
   * 서울 날짜 YYYY-MM-DD. 정적 페이지는 서버가 오늘을 모르므로 비우고, 기간은 화면이 periodTodayKeys로 가린다.
   */
  on?: string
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
        (query.on === undefined || (promo.period.from <= query.on && query.on <= promo.period.to))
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

const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

/**
 * 기간을 오늘 표시 키(shared/today-mark.tsx)로 바꾼다. 한 달을 다 덮는 달은 달 키 하나, 걸친 달은 날 키들.
 * 정적 HTML에 광고를 숨겨 두고 브라우저가 첫 그리기 전에 그날 키로 켠다(스펙 D9). 깜빡임 · 하이드레이션 불일치가 없다.
 */
export function periodTodayKeys(period: Promotion["period"]): string[] {
  const [fy, fm, fd] = period.from.split("-").map(Number) as [number, number, number]
  const [ty, tm, td] = period.to.split("-").map(Number) as [number, number, number]
  const keys: string[] = []
  // 달 번호를 이어 센다(연 * 12 + 달 - 1).
  for (let index = fy * 12 + fm - 1; index <= ty * 12 + tm - 1; index++) {
    const y = Math.floor(index / 12)
    const m = (index % 12) + 1
    const first = y === fy && m === fm ? fd : 1
    const last = y === ty && m === tm ? td : daysIn(y, m)
    if (first === 1 && last === daysIn(y, m)) {
      keys.push(todayKey.yearMonth(y, m))
      continue
    }
    for (let d = first; d <= last; d++) keys.push(todayKey.day({ year: y, month: m, day: d }))
  }
  return keys
}
