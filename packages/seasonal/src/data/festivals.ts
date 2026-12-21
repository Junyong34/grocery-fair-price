import { daysInMonth } from "../calendar/date-utils"
import { lunarToSolar, winterSolstice } from "../calendar/lunar"
import type { CalendarDate } from "../calendar/month-calendar"
import { todayKey } from "../calendar/today-marks"
import type { DishId } from "./dishes"
import type { FoodId } from "./foods"

/** 양력 날짜를 구하는 규칙. 음력 [월, 일] 또는 동지. */
type FestivalDateRule = { lunar: readonly [month: number, day: number] } | "solstice"

/**
 * 명절 목록. month는 대표 양력 월로, 다가오는 명절을 고를 때 쓴다.
 * date는 양력 날짜를 구하는 규칙이다(calendar/lunar). 음력이면 [월, 일], 동지는 "solstice"다. 해마다 계산하므로 연도별 표를 손으로 고치지 않는다.
 * 삼복처럼 하루로 정할 수 없으면 비워 둔다. traditionalDishes는 전통 음식 id(dishes.ts)다. 전통 음식 출처: prototypes/seasonal-food/scripts/build_seasonal_lists.py의 DISHES와 docs/holiday-food-expansion-research-2026-11-01.md.
 * 요즘 흔히 차려 먹지 않는 음식(귀밝이술, 화양적, 수리취떡, 제호탕)은 넣지 않고, 그런 음식만 남는 단오는 명절에서 뺐다(2026-11-01).
 */
export const FESTIVALS = [
  {
    slug: "seollal",
    name: "설날",
    month: 2,
    period: "음력 1월 1일",
    date: { lunar: [1, 1] },
    traditionalDishes: [
      "tteokguk",
      "mandu",
      "sikhye",
      "sujeonggwa",
      "japchae",
      "sogalbijjim",
      "donggeurangttaeng",
    ],
    seasonalFoodIds: ["spinach", "snow-crab", "hallabong", "bomdong"],
  },
  {
    slug: "daeboreum",
    name: "정월대보름",
    month: 3,
    period: "음력 1월 15일",
    date: { lunar: [1, 15] },
    traditionalDishes: ["ogokbap", "mugeun-namul", "bureom"],
    seasonalFoodIds: ["shepherds-purse", "wild-chive", "mugwort", "water-dropwort"],
  },
  {
    slug: "sambok",
    name: "삼복",
    month: 7,
    period: "초복(하지 뒤 셋째 경일)부터 말복(입추 뒤 첫 경일)까지, 7월 중순~8월 중순",
    traditionalDishes: ["samgyetang", "yukgaejang", "patjuk"],
    seasonalFoodIds: ["corn", "watermelon", "croaker", "conger-eel"],
  },
  {
    slug: "chuseok",
    name: "추석",
    month: 9,
    period: "음력 8월 15일",
    date: { lunar: [8, 15] },
    traditionalDishes: [
      "songpyeon",
      "toran-tang",
      "dakjjim",
      "japchae",
      "sogalbijjim",
      "la-galbi-gui",
      "donggeurangttaeng",
      "dongtae-jeon",
    ],
    seasonalFoodIds: ["gizzard-shad", "pear", "apple", "chestnut"],
  },
  {
    slug: "dongji",
    name: "동지",
    month: 12,
    period: "양력 12월 22일 무렵",
    date: "solstice",
    traditionalDishes: ["patjuk", "dongchimi"],
    seasonalFoodIds: ["yellowtail", "mandarin", "oyster", "napa-cabbage"],
  },
] as const satisfies readonly {
  slug: string
  name: string
  month: number
  period: string
  date?: FestivalDateRule
  traditionalDishes: readonly DishId[]
  seasonalFoodIds: readonly FoodId[]
}[]

export type Festival = (typeof FESTIVALS)[number]["slug"]

export type FestivalInfo = (typeof FESTIVALS)[number]

export function isFestival(value: string): value is Festival {
  return FESTIVALS.some((festival) => festival.slug === value)
}

/** slug로 명절 하나. Festival 타입이면 언제나 있다. */
export function festivalOf(slug: Festival): FestivalInfo {
  return FESTIVALS.find((festival) => festival.slug === slug)!
}

/** month(1~12) 이후 가장 가까운 명절. 그해 명절이 다 지났으면 다음 해 첫 명절. */
export function upcomingFestival(month: number): Festival {
  return (FESTIVALS.find((festival) => festival.month >= month) ?? FESTIVALS[0]).slug
}

/** 그해 명절의 양력 날짜. 하루로 정할 수 없는 명절(삼복)이면 null이다. */
export function festivalDate(slug: Festival, year: number): CalendarDate | null {
  const festival = festivalOf(slug)
  const rule = (festival as { date?: FestivalDateRule }).date
  if (!rule) return null
  return rule === "solstice" ? winterSolstice(year) : lunarToSolar(year, rule.lunar[0], rule.lunar[1])
}

/**
 * 명절의 다가오는 날짜들과, 각 날짜를 켤 오늘 표시 키(today-marks). 명절 당일까지는 그해 날짜, 다음 날부터는 다음 해 날짜가 켜진다.
 * years는 미리 그리는 해(오름차순)다. 마지막 해의 명절이 지난 뒤에도 비지 않게 그다음 해 날짜까지 준다. 삼복이면 빈 배열이다.
 */
export function nextFestivalDates(slug: Festival, years: readonly number[]): { date: CalendarDate; keys: string[] }[] {
  const last = years.at(-1)
  if (last === undefined) return []
  return [...years, last + 1].flatMap((year) => {
    const date = festivalDate(slug, year)
    const previous = festivalDate(slug, year - 1)
    return date && previous ? [{ date, keys: keysBetween(previous, date) }] : []
  })
}

/** after 다음 날부터 until까지를 켜는 키. 통째로 든 달은 연-월 키 하나, 걸친 달은 날짜 키로 적는다. */
function keysBetween(after: CalendarDate, until: CalendarDate): string[] {
  const keys: string[] = []
  let { year, month } = after
  let day = after.day + 1
  while (year < until.year || (year === until.year && month <= until.month)) {
    const lastDay = daysInMonth(year, month)
    const end = year === until.year && month === until.month ? until.day : lastDay
    if (day === 1 && end === lastDay) keys.push(todayKey.yearMonth(year, month))
    else for (; day <= end; day++) keys.push(todayKey.day({ year, month, day }))
    day = 1
    month = month === 12 ? 1 : month + 1
    if (month === 1) year += 1
  }
  return keys
}

/** 그 무렵 제철 품종으로 그 품종을 꼽은 명절(품종 상세의 관련 명절). */
export function festivalsWithFood(foodId: string): readonly FestivalInfo[] {
  return FESTIVALS.filter((festival) => (festival.seasonalFoodIds as readonly string[]).includes(foodId))
}
