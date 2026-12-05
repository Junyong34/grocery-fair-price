import type { CalcResult } from "@workspace/price/unit-price"

import type { AnalyticsEvents } from "@/shared/analytics/events"

// 계산기 분석 이벤트를 언제 보낼지(스펙 2.5). 화면은 입력이 800ms 멈춘 뒤 지금 상태로 이 함수를 부르고, 나온 이벤트만 track()으로 보낸다.
// 이벤트마다 마지막으로 보낸 값과 같으면 다시 보내지 않는다(치는 동안 같은 결과가 여러 번 나와도 한 번). 가격 · 용량 원값은 보내지 않는다.

/** 지금 계산기 상태. itemCount: 단위가격이 나온 상품 수(A만 1, A · B 둘 다 2, 없으면 null). variety: 고른 품종과 A의 시세 비교 상태 */
export type CalcSnapshot = {
  itemCount: 1 | 2 | null
  variety: { id: string; result: CalcResult } | null
}

/** 이벤트마다 마지막으로 보낸 값의 키 */
export type SentKeys = { calc: string | null; variety: string | null }

export const NOTHING_SENT: SentKeys = { calc: null, variety: null }

type CalcEvent =
  | ["unit_price_calc", AnalyticsEvents["unit_price_calc"]]
  | ["unit_price_variety_result", AnalyticsEvents["unit_price_variety_result"]]

export function calcEventsToSend(
  snapshot: CalcSnapshot,
  sent: SentKeys
): { events: CalcEvent[]; sent: SentKeys } {
  const events: CalcEvent[] = []
  const next = { ...sent }
  if (snapshot.itemCount != null && String(snapshot.itemCount) !== sent.calc) {
    events.push(["unit_price_calc", { item_count: snapshot.itemCount }])
    next.calc = String(snapshot.itemCount)
  }
  const { variety } = snapshot
  if (variety && `${variety.id}:${variety.result}` !== sent.variety) {
    events.push([
      "unit_price_variety_result",
      { variety_id: variety.id, calc_result: variety.result },
    ])
    next.variety = `${variety.id}:${variety.result}`
  }
  return { events, sent: events.length ? next : sent }
}
