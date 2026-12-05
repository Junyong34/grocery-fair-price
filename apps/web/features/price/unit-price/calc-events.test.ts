import { describe, expect, it } from "vitest"

import { calcEventsToSend, NOTHING_SENT } from "./calc-events"

describe("calcEventsToSend (unit-price-calculator/06)", () => {
  it("유효한 단위가격이 처음 나오면 unit_price_calc를 한 번 보낸다", () => {
    const first = calcEventsToSend(
      { itemCount: 1, variety: null },
      NOTHING_SENT
    )
    expect(first.events).toEqual([["unit_price_calc", { item_count: 1 }]])
    expect(
      calcEventsToSend({ itemCount: 1, variety: null }, first.sent).events
    ).toEqual([])
  })

  it("단건 ↔ 두 상품 비교로 바뀌면 다시 보낸다", () => {
    const one = calcEventsToSend(
      { itemCount: 1, variety: null },
      NOTHING_SENT
    ).sent
    const two = calcEventsToSend({ itemCount: 2, variety: null }, one)
    expect(two.events).toEqual([["unit_price_calc", { item_count: 2 }]])
    expect(
      calcEventsToSend({ itemCount: 1, variety: null }, two.sent).events
    ).toEqual([["unit_price_calc", { item_count: 1 }]])
  })

  it("품종 비교 상태는 (품종, 상태)가 바뀔 때만 보낸다", () => {
    const judged = calcEventsToSend(
      { itemCount: 1, variety: { id: "pork-belly", result: "judged" } },
      NOTHING_SENT
    )
    expect(judged.events).toEqual([
      ["unit_price_calc", { item_count: 1 }],
      [
        "unit_price_variety_result",
        { variety_id: "pork-belly", calc_result: "judged" },
      ],
    ])
    expect(
      calcEventsToSend(
        { itemCount: 1, variety: { id: "pork-belly", result: "judged" } },
        judged.sent
      ).events
    ).toEqual([])
    expect(
      calcEventsToSend(
        { itemCount: 1, variety: { id: "pork-belly", result: "outlier" } },
        judged.sent
      ).events
    ).toEqual([
      [
        "unit_price_variety_result",
        { variety_id: "pork-belly", calc_result: "outlier" },
      ],
    ])
  })

  it("입력이 모자라면 아무것도 보내지 않고 마지막 보낸 값을 지킨다", () => {
    const sent = calcEventsToSend(
      { itemCount: 1, variety: null },
      NOTHING_SENT
    ).sent
    const empty = calcEventsToSend({ itemCount: null, variety: null }, sent)
    expect(empty).toEqual({ events: [], sent })
    expect(
      calcEventsToSend({ itemCount: 1, variety: null }, empty.sent).events
    ).toEqual([])
  })
})
