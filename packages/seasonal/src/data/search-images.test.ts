import { describe, expect, it } from "vitest"

import { MONTH_NOTE_FOODS } from "./featured-foods"
import { findFood, foodsInMonth, isDrawn } from "./foods"
import { MONTHS } from "./months"
import { MONTH_IMAGE_FOODS, YEAR_IMAGE_FOODS } from "./search-images"

describe("검색 대표 그림의 품종", () => {
  it.each(MONTHS)("%i월은 그 달 제철이고 그림이 있는 서로 다른 여섯 품종이다", (month) => {
    const ids = MONTH_IMAGE_FOODS[month]
    const inSeason = foodsInMonth(month).map((food) => food.id)
    expect(new Set(ids).size).toBe(6)
    for (const id of ids) {
      expect(inSeason, id).toContain(id)
      expect(isDrawn(id), id).toBe(true)
    }
    expect(ids).toEqual(expect.arrayContaining([...(MONTH_NOTE_FOODS[month] ?? [])]))
  })

  it("연간 그림은 제철달력에 있는 서로 다른 여섯 품종이다", () => {
    expect(new Set(YEAR_IMAGE_FOODS).size).toBe(6)
    for (const id of YEAR_IMAGE_FOODS) {
      expect(findFood(id), id).toBeDefined()
      expect(isDrawn(id), id).toBe(true)
    }
  })
})
