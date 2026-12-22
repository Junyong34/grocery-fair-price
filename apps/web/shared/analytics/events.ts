import type { CalcResult } from "@workspace/price/unit-price"
import type { PublishedPaper, PrintKind } from "@workspace/seasonal/print/spec"

import type { PromoPlacement } from "@/shared/promotions/types"

// 분석 이벤트 카탈로그. 화면은 track(이름, 매개변수)만 부른다(./track.ts).
// 더하기: AnalyticsEvents에 한 줄 + EVENT_SAMPLES에 표본 + 부르는 곳. 새 매개변수면 GA 관리 → 맞춤 정의에 등록하고 REGISTERED_PARAMS에 더한다.
// 지우기: AnalyticsEvents에서 지우면 부르는 곳이 타입 오류로 드러난다. 고치기도 같다. 규칙은 events.test.ts가 검사한다.

/** 이벤트 이름 → 매개변수. 주석은 언제 보내는지다. */
export type AnalyticsEvents = {
  /** 인쇄물 상세의 "PDF 내려받기" · 받은 뒤 "다시 내려받기" */
  print_download: { edition_id: string; edition_kind: PrintKind; paper: PublishedPaper; placement: "sheet" | "page" }
  /** "A3도 원해요"를 이 기기에서 처음 누를 때만 */
  print_a3_request: { edition_id: string; edition_kind: PrintKind }
  /** 인쇄물 상세의 "공유", 받은 뒤 "링크 복사" · "공유하기" */
  print_share: { edition_id: string; method: "copy" | "share" }
  /** 2a · 2b · P1 시세 메인의 "제철 달력 · 포스터 PDF 받기" 카드 */
  print_entry_click: { placement: "this-month" | "months-index" | "month-timeline" | "price-home" | "baby-food-pairings" | "baby-food-fruits" }
  /** 품종 상세 광고(카드 · 한 줄 배너)가 화면에 처음 들어올 때. 페이지(자리)당 한 번 */
  promo_view: { promo_id: string; placement: PromoPlacement }
  /** 광고의 주문 링크(카드 · 가격표 시트). "전단 크게 보기"는 세지 않는다 */
  promo_click: { promo_id: string; placement: PromoPlacement }
  /** P1 시세 메인 "평소보다 싼 식재료" 섹션이 화면에 처음 들어올 때. 페이지당 한 번, 빈 상태면 item_count 0 */
  price_cheap_view: { item_count: number }
  /** 그 섹션의 타일을 눌러 품종 상세로 갈 때. position은 1부터. 담기 버튼은 세지 않는다 */
  price_cheap_click: { variety_id: string; position: number }
  /** 단위가격 계산기(/unit-price)에서 단위가격이 처음 나오거나 단건 ↔ 두 상품 비교로 바뀌어 다시 나올 때. 입력이 800ms 멈춘 뒤, 직전과 같으면 보내지 않는다 */
  unit_price_calc: { item_count: 1 | 2 }
  /** 계산기에서 품종을 골라 시세 비교 상태가 나올 때. (품종, 상태)가 직전과 같으면 보내지 않는다 */
  unit_price_variety_result: { variety_id: string; calc_result: CalcResult }
  /** 계산기 시세 비교 카드의 "[품종] 시세 보기" */
  unit_price_variety_click: { variety_id: string }
  /** 시세 홈(/)의 단위가격 계산기 링크 */
  unit_price_entry_click: { placement: "price-home" }
}

export type AnalyticsEventName = keyof AnalyticsEvents

/** GA 관리 → 맞춤 정의에 등록한 이벤트 매개변수. 등록하지 않은 매개변수는 보고서에 나오지 않는다. */
export const REGISTERED_PARAMS = ["edition_id", "edition_kind", "paper", "placement", "method", "promo_id", "item_count", "variety_id", "position", "calc_result"] as const

/** 이벤트마다 표본 하나. 규칙 테스트가 읽는다. 이벤트를 더하면 타입이 표본을 요구한다. */
export const EVENT_SAMPLES: { [N in AnalyticsEventName]: AnalyticsEvents[N] } = {
  print_download: { edition_id: "monthly-1", edition_kind: "monthly", paper: "A4", placement: "sheet" },
  print_a3_request: { edition_id: "monthly-1", edition_kind: "monthly" },
  print_share: { edition_id: "monthly-1", method: "copy" },
  print_entry_click: { placement: "this-month" },
  promo_view: { promo_id: "jeju-namwon-tyvek-mandarin", placement: "seasonal-food" },
  promo_click: { promo_id: "jeju-namwon-tyvek-mandarin", placement: "price-variety" },
  price_cheap_view: { item_count: 14 },
  price_cheap_click: { variety_id: "red-chili", position: 3 },
  unit_price_calc: { item_count: 2 },
  unit_price_variety_result: { variety_id: "pork-belly", calc_result: "judged" },
  unit_price_variety_click: { variety_id: "pork-belly" },
  unit_price_entry_click: { placement: "price-home" },
}
