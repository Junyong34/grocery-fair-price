import { describe, expect, it } from "vitest"

import { todayKeys } from "../calendar/today-marks"

import { festivalDate, festivalOf, FESTIVALS, festivalsWithFood, nextFestivalDates } from "./festivals"

describe("festivalDate", () => {
  it("연도마다 다른 양력 날짜를 돌려준다", () => {
    // 추석·설날은 holidays-kr(관보)의 날짜와 같아야 한다.
    expect(festivalDate("chuseok", 2026)).toEqual({ year: 2026, month: 9, day: 25 })
    expect(festivalDate("chuseok", 2027)).toEqual({ year: 2027, month: 9, day: 15 })
    expect(festivalDate("seollal", 2027)).toEqual({ year: 2027, month: 2, day: 7 })
  })

  it("표에 없는 먼 연도도 계산한다", () => {
    expect(festivalDate("chuseok", 2028)).toEqual({ year: 2028, month: 10, day: 3 })
    expect(festivalDate("dongji", 2029)).toEqual({ year: 2029, month: 12, day: 21 })
  })

  it("하루로 정할 수 없는 삼복은 null이다", () => {
    expect(festivalDate("sambok", 2026)).toBeNull()
  })
})

describe("nextFestivalDates", () => {
  const shownOn = (year: number, month: number, day: number) =>
    nextFestivalDates("seollal", [2026, 2027])
      .filter(({ keys }) => todayKeys({ year, month, day }).some((key) => keys.includes(key)))
      .map(({ date }) => date)

  it("명절 당일까지는 올해 날짜, 지난 다음 날부터는 다음 해 날짜 하나만 켠다", () => {
    const [y2026, y2027] = [{ year: 2026, month: 2, day: 17 }, { year: 2027, month: 2, day: 7 }]
    expect(shownOn(2026, 1, 1)).toEqual([y2026])
    expect(shownOn(2026, 2, 17)).toEqual([y2026])
    expect(shownOn(2026, 2, 18)).toEqual([y2027])
    expect(shownOn(2026, 12, 20)).toEqual([y2027])
    expect(shownOn(2027, 2, 7)).toEqual([y2027])
  })

  it("마지막 해의 명절이 지나도 그 해 끝까지 다음 날짜가 있다", () => {
    expect(shownOn(2027, 2, 8)).toEqual([festivalDate("seollal", 2028)])
    expect(shownOn(2027, 12, 31)).toEqual([festivalDate("seollal", 2028)])
  })

  it("모든 명절은 어느 날에도 날짜가 하나만 켜진다", () => {
    for (const { slug } of FESTIVALS.filter((festival) => festivalDate(festival.slug, 2026))) {
      const dates = nextFestivalDates(slug, [2026, 2027])
      for (let time = Date.UTC(2026, 0, 1); time < Date.UTC(2028, 0, 1); time += 86_400_000) {
        const day = new Date(time)
        const today = { year: day.getUTCFullYear(), month: day.getUTCMonth() + 1, day: day.getUTCDate() }
        const on = dates.filter(({ keys }) => todayKeys(today).some((key) => keys.includes(key)))
        expect(on).toHaveLength(1)
        const { date } = on[0]!
        expect(Date.UTC(date.year, date.month - 1, date.day)).toBeGreaterThanOrEqual(time)
      }
    }
  })

  it("하루로 정할 수 없는 삼복은 비어 있다", () => {
    expect(nextFestivalDates("sambok", [2026, 2027])).toEqual([])
  })
})

describe("festivalsWithFood", () => {
  it("그 무렵 제철 품종으로 그 품종을 꼽은 명절을 고른다", () => {
    expect(festivalsWithFood("gizzard-shad").map((f) => f.slug)).toEqual(["chuseok"])
    expect(festivalsWithFood("watermelon").map((f) => f.slug)).toEqual(["sambok"])
    expect(festivalsWithFood("persimmon")).toEqual([])
  })
})

describe("festivalOf", () => {
  it("slug로 그 명절을 찾는다", () => {
    for (const festival of FESTIVALS) expect(festivalOf(festival.slug)).toBe(festival)
  })
})
