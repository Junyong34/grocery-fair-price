import { describe, expect, it } from "vitest"

import { explainVerdict } from "@workspace/price/verdict-copy"
import { FESTIVALS } from "@workspace/seasonal/data/festivals"
import { FOOD_CONTENT } from "@workspace/seasonal/data/food-content.generated"
import { findFood, FOODS } from "@workspace/seasonal/data/foods"
import { BABY_FRUIT_STAGES, getFruitsByStage } from "@workspace/seasonal/data/infant-fruits"
import { findPairing, PAIRINGS } from "@workspace/seasonal/data/infant-pairings"
import { MONTHLY_INGREDIENT_CATEGORIES } from "@workspace/seasonal/data/ingredient-calendar"
import { MONTHS } from "@workspace/seasonal/data/months"
import { SEASONS } from "@workspace/seasonal/data/seasons"

import { DOWNLOADS, findEdition } from "@/shared/downloads-manifest"

import {
  babyFoodFruitsStageSeo,
  babyFoodIngredientSeo,
  babyFoodPairingsSeo,
  downloadsSeo,
  editionSeo,
  editionSeoTitle,
  festivalSeo,
  foodSeo,
  homeSeo,
  ingredientMonthSeo,
  seasonalHomeSeo,
  monthSeo,
  monthsIndexSeo,
  sashimiSeo,
  seasonSeo,
  seasonsIndexSeo,
  productCategorySeo,
  productSeo,
  productsSeo,
  unitPriceSeo,
  varietySeo,
} from "./titles"

const all = [
  homeSeo(),
  productsSeo(),
  unitPriceSeo(),
  productCategorySeo({ name: "김치·반찬·통조림", count: 120, items: ["즉석밥·죽", "냉동만두", "참치 통조림", "단무지·절임", "김치"] }),
  productCategorySeo({ name: "라면·면", count: 31, items: ["라면", "국수"] }),
  seasonalHomeSeo(),
  downloadsSeo(DOWNLOADS.editions),
  ...DOWNLOADS.editions.map(editionSeo),
  babyFoodPairingsSeo(31),
  ...PAIRINGS.map(babyFoodIngredientSeo),
  ...BABY_FRUIT_STAGES.map((stage) =>
    babyFoodFruitsStageSeo(
      stage.monthRange,
      stage.subTitle,
      getFruitsByStage(stage.id).map((fruit) => fruit.name),
      stage.id,
    ),
  ),
  monthsIndexSeo(),
  ...MONTHS.map(monthSeo),
  seasonsIndexSeo(),
  ...SEASONS.map(seasonSeo),
  ...FESTIVALS.map(({ slug }) => festivalSeo(slug)),
  ...FOODS.map(foodSeo),
  ...MONTHS.map(sashimiSeo),
  ...MONTHLY_INGREDIENT_CATEGORIES.flatMap((group) =>
    MONTHS.map((month) => ingredientMonthSeo(group, month)),
  ),
]

describe("페이지 제목·설명", () => {
  it("검색어 모양의 제목을 만든다", () => {
    expect(homeSeo().title).toBe("오늘 식재료 시세 · 지금 사도 될까")
    expect(seasonalHomeSeo().title).toBe("제철 음식 달력")
    expect(downloadsSeo(DOWNLOADS.editions).title).toBe("2027년 제철달력 무료 다운로드 · 월간·연간 A4 PDF")
    expect(babyFoodPairingsSeo(31).title).toBe("이유식 재료 궁합표 · 잘 맞는 조합과 상극 재료")
    expect(monthsIndexSeo().title).toBe("월별 제철 달력 · 1월부터 12월까지 무료로 보기")
    expect(monthSeo(3).title).toMatch(/^3월 제철 음식 \d+가지$/)
    expect(seasonsIndexSeo().title).toBe("계절별 제철 음식")
    expect(seasonSeo("spring").title).toBe("봄 제철 음식")
    expect(festivalSeo("chuseok").title).toBe("추석 음식")
    expect(sashimiSeo(12).title).toBe("12월 제철 회")
    expect(unitPriceSeo().title).toBe("단위가격 계산기 · 100g당 가격 비교")
    expect(unitPriceSeo().description.length).toBeLessThanOrEqual(120)
    expect(foodSeo(findFood("snow-crab")!).title).toBe("대게 제철 시기 · 12~5월")
  })

  it("인쇄물 검색 제목을 연도·종류·제목으로 합성하고 오타·내부 id를 노출하지 않는다", () => {
    expect(editionSeoTitle(findEdition("monthly-2")!)).toBe("2027년 월간 제철달력 무료 PDF · 크림색")
    expect(editionSeoTitle(findEdition("monthly-3")!)).toBe("2027년 월간 제철달력 무료 PDF · 흰색")
    expect(editionSeoTitle(findEdition("year-sheet-2")!)).toBe("2027년 제철 음식 달력 한 장 무료 다운로드")
    expect(editionSeoTitle(findEdition("year-sheet-3")!)).toBe("2027년 제철 해산물 달력 무료 PDF")
    expect(editionSeoTitle(findEdition("year-sheet-4")!)).toBe("2027년 제철 과일 달력 무료 PDF")
    expect(editionSeoTitle(findEdition("monthly-1")!)).toBe("2026년 월간 제철달력 무료 PDF")
    expect(editionSeoTitle(findEdition("year-sheet-1")!)).toBe("2026년 제철 음식 달력 한 장 무료 다운로드")
    expect(editionSeoTitle(findEdition("month-poster-3")!)).toBe("과일·채소 월별 제철 포스터 PDF 무료 다운로드")
    expect(editionSeoTitle(findEdition("season-poster-3")!)).toBe("사계절 4칸 계절 제철 포스터 PDF 무료 다운로드")

    for (const edition of DOWNLOADS.editions) {
      const seo = editionSeo(edition)
      expect(seo.title).not.toContain("제출")
      expect(seo.title).not.toContain("포스터-2")
      expect(seo.description).not.toContain("제출")
      expect(seo.description).not.toContain("포스터-2")
      expect(seo.description.length).toBeLessThanOrEqual(120)
    }
  })

  it("월령별 과일 단계 SEO는 준비기 안내형 문구와 중복 없는 나열을 만든다", () => {
    const prep = babyFoodFruitsStageSeo("4~5개월", "준비기", ["사과", "배"], "4-5-months")
    expect(prep.title).toBe("4~5개월 아기 과일 안내 · 시작 전 확인할 점")
    expect(prep.description).toContain("이유식 시작 시기를 먼저 확인하는 때예요")
    expect(prep.description.length).toBeLessThanOrEqual(120)

    const empty = babyFoodFruitsStageSeo("6개월", "초기 이유식", [], "6-months")
    expect(empty.description).toBe("6개월(초기 이유식) 아기 과일 안내. 월령별 조리·손질법과 질식 예방 수칙을 확인하세요.")
    expect(empty.description).not.toContain("과일 0가지")
    expect(empty.description).not.toContain("등 등")

    const two = babyFoodFruitsStageSeo("6개월", "초기 이유식", ["사과", "배"], "6-months")
    expect(two.description).toContain("사과·배 과일 2가지")
    expect(two.description).not.toContain("등 등")

    const many = babyFoodFruitsStageSeo("7~8개월", "중기 이유식", ["사과", "배", "바나나", "자두"], "7-8-months")
    expect(many.description).toContain("사과·배·바나나 등 과일 4가지")
    expect(many.description).not.toContain("등 등")
    expect(many.description.length).toBeLessThanOrEqual(120)
  })

  it("월별 식재료 카테고리 설명은 받침에 맞는 조사를 쓴다", () => {
    for (const group of MONTHLY_INGREDIENT_CATEGORIES) {
      for (const month of MONTHS) {
        const { description } = ingredientMonthSeo(group, month)
        expect(description).not.toContain("채소과")
        expect(description).not.toContain("과일와")
        if (group.label === "채소") expect(description).toContain("채소와")
        if (group.label === "과일") expect(description).toContain("과일과")
        if (group.label === "수산") expect(description).toContain("수산물과")
      }
    }
  })

  it("품종 상세 설명은 판정 풀이의 검색 설명이다(문장은 verdict-copy.test.ts에서 확인)", () => {
    const variety = { name: "녹두", baseUnit: "100g", price: 2700, usual: 2480, verdict: { kind: "pricey", pct: 9 }, surveyedOn: "2026-11-03", sampleSize: 40, stale: false, meetsMinN: true, basis: { source: "KAMIS", scope: "전국 조사 시장" } } as const
    expect(varietySeo(variety).description).toBe(explainVerdict(variety, null).seoDescription)
  })

  it("상품 상세는 조사일과 점포 수, 대표가와 조사 범위를 넣는다", () => {
    const seo = productSeo({ name: "비비고 사골곰탕(500g)", price: 1980, surveyedOn: "2026-10-23", range: { stores: 3, min: 1500, max: 2300 } })
    expect(seo.title).toBe("비비고 사골곰탕(500g) 가격 비교")
    expect(seo.description).toBe(
      "비비고 사골곰탕(500g) 10/23 참가격 조사. 전국 조사 점포 3곳의 중간값 1,980원, 최저 1,500원, 최고 2,300원."
    )
  })

  it("재료별 이유식 궁합은 O·X 수와 앞의 재료 이름을 넣는다", () => {
    const beef = babyFoodIngredientSeo(findPairing("beef")!)
    expect(beef.title).toBe("소고기 이유식 궁합 · 잘 맞는 재료와 상극 재료")
    expect(beef.description).toBe("소고기 이유식에 잘 맞는 재료는 브로콜리·시금치·비타민 등 16가지, 주의할 재료는 부추·밤·고구마예요. 이유식 조합을 고를 때 참고하세요.")
    const onion = babyFoodIngredientSeo(findPairing("onion")!)
    expect(onion.title).toBe("양파 이유식 궁합 · 잘 맞는 재료 8가지")
    expect(onion.description).not.toContain("주의할 재료")
    expect(babyFoodIngredientSeo(findPairing("broccoli")!).title).toContain("브로콜리·콜리플라워 이유식 궁합")
  })

  it("다운로드 설명은 게시 구성(실제·빈 목록·연도 없음·월간만·연간만)을 반영한다", () => {
    const current = downloadsSeo(DOWNLOADS.editions)
    expect(current.description).toContain("2027년")
    expect(current.description).toContain("월간 2종")
    expect(current.description).toContain("연간 3종")
    expect(current.description).toContain("A4 PDF")

    const empty = downloadsSeo([])
    expect(empty.title).toBe("제철·이유식 인쇄 자료 무료 다운로드 · A4 PDF")
    expect(empty.description).toContain("무료 다운로드")
    expect(empty.description).toContain("A4 PDF")

    const yearlessOnly = DOWNLOADS.editions.filter((edition) => edition.year === undefined)
    expect(downloadsSeo(yearlessOnly)).toEqual(empty)

    const monthlyOnly = DOWNLOADS.editions.filter((edition) => edition.year === 2027 && edition.kind === "monthly")
    const monthlySeo = downloadsSeo(monthlyOnly)
    expect(monthlySeo.title).toBe("2027년 제철달력 무료 다운로드 · 월간 A4 PDF")
    expect(monthlySeo.description).toContain("월간 달력 2종")

    const yearSheetOnly = DOWNLOADS.editions.filter((edition) => edition.year === 2027 && edition.kind === "year-sheet")
    const yearSheetSeo = downloadsSeo(yearSheetOnly)
    expect(yearSheetSeo.title).toBe("2027년 제철달력 무료 다운로드 · 연간 한 장 A4 PDF")
    expect(yearSheetSeo.description).toContain("연간 달력 3종")
  })

  it("제목과 설명은 페이지마다 다르다", () => {
    expect(new Set(all.map((seo) => seo.title)).size).toBe(all.length)
    expect(new Set(all.map((seo) => seo.description)).size).toBe(all.length)
  })

  it("설명은 검색 결과에서 잘리지 않을 길이다", () => {
    for (const { description } of all)
      expect(description.length).toBeLessThanOrEqual(120)
  })

  it("품종 설명은 조사 원고의 한 줄 소개를 쓰고, 다른 이름을 첫 품종명 뒤에 붙인다", () => {
    expect(foodSeo(findFood("persimmon")!).description).toBe(FOOD_CONTENT.persimmon!.summary)
    // 소개문에 다른 이름이 없으면 붙이고, 이미 있으면(광어 소개의 "표준명 넙치") 그대로 둔다.
    const ashitaba = foodSeo(findFood("ashitaba")!).description
    expect(ashitaba).toMatch(/^신선초\(명일엽\)는 /)
    expect(ashitaba.replace("신선초(명일엽)", "신선초")).toBe(FOOD_CONTENT.ashitaba!.summary)
    expect(foodSeo(findFood("olive-flounder")!).description).toBe(FOOD_CONTENT["olive-flounder"]!.summary)
  })

  it("원고가 없는 품종은 제철 달과 같은 때 제철 품종으로 설명을 만든다", () => {
    const goedorachi = findFood("goedorachi")!
    expect(FOOD_CONTENT[goedorachi.id]).toBeUndefined()
    expect(foodSeo(goedorachi).description).toMatch(/^괴도라치 제철은 \d+월이에요\./)
  })

  it("달·계절 설명에 대표 품종 이름을 넣는다", () => {
    expect(monthSeo(3).description).toMatch(/냉이|달래/)
    expect(seasonSeo("autumn").description).toMatch(/사과|고등어/)
  })

  it("제철 회 설명에 그 달 횟감 이름을 넣는다", () => {
    expect(sashimiSeo(12).description).toContain("방어")
  })

  it("명절 설명에 전통 음식을 넣는다", () => {
    expect(festivalSeo("seollal").description).toContain("떡국")
  })
})
