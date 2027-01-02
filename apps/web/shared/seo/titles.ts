// 검색 결과에 나오는 <title>과 description. 화면의 h1과 OG 이미지 글자는 페이지가 따로 정한다.
// 제목은 사람들이 실제로 치는 검색어 모양으로 쓴다("대게 제철 시기", "3월 제철 음식"). 꼬리 " | 장볼날"은 루트 레이아웃 template이 붙인다.
// 설명은 페이지마다 달라야 하므로 그 페이지에만 있는 품종·음식 이름을 넣는다. 근거: .scratch/seo/spec.md "검색어에 맞춘 제목"

import { withJosa } from "@workspace/price/copy"
import { monthDay, won } from "@workspace/price/format"
import type { ProductDetail } from "@workspace/price/types"
import { explainVerdict, type VerdictSubject } from "@workspace/price/verdict-copy"
import { SEASON_COPY } from "@workspace/seasonal/data/copy"
import { dishNames } from "@workspace/seasonal/data/dishes"
import { type Festival, festivalOf, festivalsWithFood } from "@workspace/seasonal/data/festivals"
import { FOOD_CONTENT } from "@workspace/seasonal/data/food-content.generated"
import { type Food, type FoodCategory, foodsInMonth, foodsInSeasonWith } from "@workspace/seasonal/data/foods"
import { monthHighlights, seasonHighlights } from "@workspace/seasonal/data/featured-foods"
import type { BabyFruitStageId } from "@workspace/seasonal/data/infant-fruits"
import { type PairingRow, pairingDisplayName } from "@workspace/seasonal/data/infant-pairings"
import { sashimiInMonth } from "@workspace/seasonal/data/sashimi"
import { formatSeasonMonths } from "@workspace/seasonal/data/months"
import type { Season } from "@workspace/seasonal/data/seasons"
import type { ManifestEntry } from "@workspace/seasonal/print/edition"
import { editionDisplayTitle, latestCalendarSummary } from "@workspace/seasonal/print/listing"

export type PageSeo = { title: string; description: string }

/**
 * 이유식 궁합표. 구글은 "이유식 궁합(표)", 네이버는 "이유식 조합"·"이유식 상극 음식"으로 많이 찾는다.
 * 설명 앞머리는 "[재료] 이유식 궁합" 검색이 가장 많은 소고기·닭고기로 연다. 재료 수는 PAIRINGS 길이를 페이지가 넘긴다.
 */
export function babyFoodPairingsSeo(count: number): PageSeo {
  return {
    title: "이유식 재료 궁합표 · 잘 맞는 조합과 상극 재료",
    description: `소고기·닭고기·고구마·당근 등 이유식 재료 ${count}개의 궁합표. 재료마다 함께 넣기 좋은 조합과 주의할 상극 재료를 O·X로 정리했어요. 집에 있는 재료를 골라 바로 확인해 보세요.`,
  }
}

/** 앞에서 셋까지 ·로 잇고, 더 있으면 "등"을 붙인다. */
function firstThree(names: readonly string[]): string {
  return names.length > 3 ? `${names.slice(0, 3).join("·")} 등` : names.join("·")
}

/**
 * 재료별 이유식 궁합(baby-food-ingredient-pages). 구글은 "[재료] 이유식 궁합", 네이버는 "[재료] 이유식 조합"으로 찾는다.
 * 제목의 "상극"은 검색어다. 본문은 X를 원본의 주의 목록으로만 보인다.
 */
export function babyFoodIngredientSeo(row: PairingRow): PageSeo {
  const name = pairingDisplayName(row)
  const bad = row.bad.length > 0 ? `, 주의할 재료는 ${firstThree(row.bad)}예요` : "예요"
  return {
    title: row.bad.length > 0 ? `${name} 이유식 궁합 · 잘 맞는 재료와 상극 재료` : `${name} 이유식 궁합 · 잘 맞는 재료 ${row.good.length}가지`,
    description: `${name} 이유식에 잘 맞는 재료는 ${firstThree(row.good)} ${row.good.length}가지${bad}. 이유식 조합을 고를 때 참고하세요.`,
  }
}

/**
 * 이유식 과일 시기 메인 허브.
 */
export function babyFoodFruitsSeo(): PageSeo {
  return {
    title: "월령별 아기 과일 시기 도감 · 초기부터 24개월까지 손질법과 주의 식재료",
    description:
      "생후 4~6개월 초기 이유식부터 24개월 완료기까지, 월령별 추천 과일과 질식 예방 손질법. 사과·배 퓨레부터 포도·블루베리 커팅 가이드, 돌 전 꿀·생우유 금기 정보를 한눈에 확인하세요.",
  }
}

/**
 * 월령 단계별 과일 시기 페이지.
 */
export function babyFoodFruitsStageSeo(
  monthRange: string,
  subTitle: string,
  fruitNames: readonly string[],
  stageId?: BabyFruitStageId,
): PageSeo {
  if (stageId === "4-5-months") {
    return {
      title: `${monthRange} 아기 과일 안내 · 시작 전 확인할 점`,
      description: `${monthRange} ${subTitle}는 과일보다 쌀·고기·채소와 이유식 시작 시기를 먼저 확인하는 때예요. 만 6개월 전후 시작 전 주의사항과 손질 기준을 안내해요.`,
    }
  }
  return {
    title: `${monthRange} 아기 과일 시기 · ${subTitle} 추천 과일과 안전 손질법`,
    description:
      fruitNames.length === 0
        ? `${monthRange}(${subTitle}) 아기 과일 안내. 월령별 조리·손질법과 질식 예방 수칙을 확인하세요.`
        : `${monthRange}(${subTitle}) 아기가 먹을 수 있는 ${firstThree(fruitNames)} 과일 ${fruitNames.length}가지. 월령별 조리·손질법과 질식 예방 수칙을 확인하세요.`,
  }
}

/** 무료 PDF를 찾는 검색의 입구. 최신 게시 연도의 달력 구성을 함께 안내한다. */
export function downloadsSeo(editions: readonly ManifestEntry[]): PageSeo {
  const summary = latestCalendarSummary(editions)
  if (!summary) {
    return {
      title: "제철·이유식 인쇄 자료 무료 다운로드 · A4 PDF",
      description:
        "제철 음식 포스터, 이유식 궁합표와 월령별 과일 도감 무료 다운로드. 미리보기를 확인하고 회원가입 없이 A4 PDF를 받아 보세요.",
    }
  }
  if (summary.monthlyCount > 0 && summary.yearSheetCount > 0) {
    return {
      title: `${summary.year}년 제철달력 무료 다운로드 · 월간·연간 A4 PDF`,
      description: `${summary.year}년 제철 음식 달력을 A4 PDF로 무료로 받으세요. 월간 ${summary.monthlyCount}종과 한 장짜리 연간 ${summary.yearSheetCount}종을 미리 보고 회원가입 없이 인쇄할 수 있어요.`,
    }
  }
  if (summary.monthlyCount > 0) {
    return {
      title: `${summary.year}년 제철달력 무료 다운로드 · 월간 A4 PDF`,
      description: `${summary.year}년 제철 음식 월간 달력 ${summary.monthlyCount}종을 A4 PDF로 무료로 받으세요. 미리보기를 확인하고 회원가입 없이 인쇄할 수 있어요.`,
    }
  }
  return {
    title: `${summary.year}년 제철달력 무료 다운로드 · 연간 한 장 A4 PDF`,
    description: `${summary.year}년 제철 음식 연간 달력 ${summary.yearSheetCount}종을 A4 PDF로 무료로 받으세요. 한 장 미리보기를 확인하고 회원가입 없이 인쇄할 수 있어요.`,
  }
}

/** 연도·종류·검수한 제목으로 검색 제목을 합성한다. */
export function editionSeoTitle(edition: Pick<ManifestEntry, "kind" | "title" | "year">): string {
  if (edition.kind === "monthly" && edition.year !== undefined) {
    const skip = new Set([`${edition.year}년`, "제철", "음식", "월간", "달력"])
    const qualifier = edition.title
      .split(/\s+/)
      .filter((token) => token.length > 0 && !skip.has(token))
      .join(" ")
    return qualifier
      ? `${edition.year}년 월간 제철달력 무료 PDF · ${qualifier}`
      : `${edition.year}년 월간 제철달력 무료 PDF`
  }

  if (edition.kind === "year-sheet" && edition.year !== undefined) {
    const skip = new Set([`${edition.year}년`, "연간", "달력", "한", "장", "제철", "음식"])
    const topic = edition.title
      .split(/\s+/)
      .filter((token) => token.length > 0 && !skip.has(token))
      .join(" ")
    if (!topic) {
      return `${edition.year}년 제철 음식 달력 한 장 무료 다운로드`
    }
    return edition.title.includes("제철")
      ? `${editionDisplayTitle(edition)} 무료 PDF`
      : `${edition.year}년 제철 ${topic} 달력 무료 PDF`
  }

  const display = editionDisplayTitle(edition)
  const isBabyFood = edition.kind === "baby-food-pairings" || edition.kind === "baby-food-fruits"
  const prefix = isBabyFood || display.includes("제철") ? "" : "제철 음식 "
  return `${prefix}${display} PDF 무료 다운로드`
}

/** 인쇄물 상세 페이지 메타데이터. */
export function editionSeo(
  edition: Pick<ManifestEntry, "kind" | "title" | "description" | "pages" | "year">,
): PageSeo {
  const display = editionDisplayTitle(edition)
  return {
    title: editionSeoTitle(edition),
    description: `${display} 무료 다운로드. ${edition.description} A4 PDF ${edition.pages}쪽을 회원가입 없이 내려받아 인쇄하세요.`,
  }
}

/** 월별 식재료 카테고리 페이지(/seasonal/ingredients/[category]/[month]). */
export function ingredientMonthSeo(
  group: { label: FoodCategory; title: string },
  month: number,
): PageSeo {
  const noun = group.label === "수산" ? "수산물" : group.label
  return {
    title: `${month}월 ${group.title}`,
    description: `${month}월에 제철인 ${withJosa(noun, "와/과")} 각 식재료의 제철 기간을 확인하세요.`,
  }
}

/** 설명에 넣을 품종 이름 목록. "냉이·달래·주꾸미" */
function names(foods: readonly Food[]): string {
  return foods.map((food) => food.name).join("·")
}

/**
 * 서비스 메인(P1 시세 메인).
 * 설명에 드는 품종은 홈의 "자주 사는 식재료"(FEATURED_IDS)에 있는 것만 쓴다.
 * 조사일은 품종마다 달라 "오늘"이라 하지 않고, 출처는 홈 목록에 나오는 둘을 모두 적는다.
 */
export function homeSeo(): PageSeo {
  return {
    title: "오늘 식재료 시세 · 지금 사도 될까",
    description: "삼겹살·계란·대파, 최근 조사한 시세를 이맘때 평소 가격과 견줘 싸요·보통·비싸요로 알려 드려요. KAMIS·축평원 조사 기준.",
  }
}

/** P3 품종 상세. 설명은 판정 풀이의 검색 설명(그날 시세와 판정)이다. */
export function varietySeo(variety: VerdictSubject): PageSeo {
  return {
    title: `${variety.name} 시세 · 평소 가격`,
    description: explainVerdict(variety, null).seoDescription,
  }
}

/** 상품 상세(catalog-scale/10). 판정이 없어 판매가와 판매처 비교로 쓴다. 사람들은 "상품명 가격", "상품명 최저가"로 찾는다. */
export function productSeo(product: Pick<ProductDetail, "name" | "price" | "surveyedOn" | "range">): PageSeo {
  return {
    title: `${product.name} 가격 비교`,
    description: `${product.name} ${monthDay(product.surveyedOn)} 참가격 조사. 전국 조사 점포 ${product.range.stores}곳의 중간값 ${won(product.price)}원, 최저 ${won(product.range.min)}원, 최고 ${won(product.range.max)}원.`,
  }
}

/**
 * 단위가격 계산기(/unit-price). 사람들은 "단위가격 계산기", "100g당 가격 계산"으로 찾는다.
 * 설명은 120자 이내(스펙 Q14): 계산 단위 · 두 상품 비교 · 시세 비교를 한 문장씩.
 */
export function unitPriceSeo(): PageSeo {
  return {
    title: "단위가격 계산기 · 100g당 가격 비교",
    description: "가격과 용량만 적으면 100g당·100ml당·1개당 가격을 바로 계산해요. 두 상품 중 어느 쪽이 싼지, 장볼날 시세보다 싼지도 함께 확인하세요.",
  }
}

/** 상품 목록(/products). 상품 카테고리를 고르는 입구다. */
export function productsSeo(): PageSeo {
  return {
    title: "마트 상품 가격 비교 · 카테고리별 판매가",
    description: "라면·우유·과자·음료 같은 마트 상품의 전국 판매가를 카테고리별로 모았어요. 참가격 조사 기준으로 대형마트·편의점 등 판매처별 가격을 견줘 보세요.",
  }
}

/** 상품 카테고리 페이지. 사람들은 "라면 가격 비교", "우유 가격"으로 찾는다. 품목 이름을 앞에서 넷까지 넣는다. */
export function productCategorySeo(category: { name: string; count: number; items: readonly string[] }): PageSeo {
  return {
    title: `${category.name} 가격 비교 · 상품 ${category.count}개 판매가`,
    description: `${category.items.slice(0, 4).join("·")} 등 ${category.name} 상품 ${category.count}개의 전국 판매가예요. 참가격 조사 기준으로 판매처별 가격을 견줘 보세요.`,
  }
}

/** 제철 메인(2a 이달) */
export function seasonalHomeSeo(): PageSeo {
  return {
    title: "제철 음식 달력",
    description: "언제 뭐가 맛있을까? 이달의 제철 식재료부터 열두 달·사계절·명절 제철 음식까지 달력으로 확인해 보세요.",
  }
}

export function monthsIndexSeo(): PageSeo {
  return {
    title: "월별 제철 달력 · 1월부터 12월까지 무료로 보기",
    description: "1월부터 12월까지 제철 채소·과일·해산물을 그림으로 보는 무료 제철 달력. 회원가입 없이 달마다 뭐가 맛있는지 확인하고, A4 PDF 달력도 받아 보세요.",
  }
}

export function monthSeo(month: number): PageSeo {
  return {
    // 품종 수는 2b 화면 머리의 "N가지"와 같은 값이다.
    title: `${month}월 제철 음식 ${foodsInMonth(month).length}가지`,
    description: `${month}월 제철 음식은 ${names(monthHighlights(month, 3))} 등. ${month}월에 가장 맛있는 우리 땅 제철 식재료를 모아 보세요.`,
  }
}

export function seasonsIndexSeo(): PageSeo {
  return {
    title: "계절별 제철 음식",
    description: "봄·여름·가을·겨울, 계절마다 가장 맛있는 제철 식재료와 음식 이야기.",
  }
}

export function seasonSeo(season: Season): PageSeo {
  const { name, description } = SEASON_COPY[season]
  return {
    title: `${name} 제철 음식`,
    description: `${name} 제철 음식은 ${names(seasonHighlights(season, 4))} 등. ${description}이에요.`,
  }
}

export function festivalSeo(slug: Festival): PageSeo {
  const { name, period, traditionalDishes } = festivalOf(slug)
  return {
    title: `${name} 음식`,
    description: `${name}(${period})에 먹는 전통 음식 ${dishNames(traditionalDishes).join("·")}, 그리고 ${name} 무렵 제철 식재료를 소개해요.`,
  }
}

/** 제철 회(.scratch/sashimi/spec.md) */
export function sashimiSeo(month: number): PageSeo {
  return {
    title: `${month}월 제철 회`,
    description: `${month}월에 회로 맛있는 생선과 해산물, ${names(sashimiInMonth(month).slice(0, 3))} 등. 맛과 식감을 한 줄씩 소개해요.`,
  }
}

/** 검색 결과 설명문이 잘리지 않는 길이. titles.test.ts가 모든 페이지에 같은 한도를 건다. */
const DESCRIPTION_LIMIT = 120

export function foodSeo(food: Food): PageSeo {
  // 다른 이름으로도 검색되도록 붙인다. 광어 → "광어(넙치)"
  const label = food.aliases.length > 0 ? `${food.name}(${food.aliases.join("·")})` : food.name
  // formatSeasonMonths는 "제철 12·1·2·3월"처럼 앞에 "제철"을 붙인다.
  const months = formatSeasonMonths(food.months).replace(/^제철 /, "")
  return {
    // "언제부터 언제까지"를 찾는 검색이라 제철 달을 제목에 바로 보인다. 화면의 "제철 12~5월"과 같은 표기다.
    title: `${food.name} 제철 시기 · ${months}`,
    description: contentDescription(food, label) ?? generatedDescription(food, label, months),
  }
}

/** 조사 원고의 한 줄 소개. 다른 이름이 없으면 첫 품종명 뒤에 괄호로 붙인다(한도를 넘으면 붙이지 않는다). */
function contentDescription(food: Food, label: string): string | null {
  const summary = FOOD_CONTENT[food.id]?.summary
  if (!summary) return null
  if (label === food.name || food.aliases.some((alias) => summary.includes(alias))) return summary
  const withAliases = summary.replace(food.name, label)
  return withAliases.length <= DESCRIPTION_LIMIT ? withAliases : summary
}

/** 원고가 없는 품종(괴도라치)의 설명. 제철 달, 관련 명절, 같은 때 제철 품종으로 만든다. */
function generatedDescription(food: Food, label: string, months: string): string {
  const together = foodsInSeasonWith(food).slice(0, 2)
  const festivals = festivalsWithFood(food.id).map((festival) => festival.name)
  return [
    `${label} 제철은 ${months}이에요.`,
    festivals.length > 0 && `${festivals.join("·")} 무렵 제철 식재료예요.`,
    together.length > 0 && `같은 때 제철인 ${names(together)}도 함께 확인해 보세요.`,
  ]
    .filter(Boolean)
    .join(" ")
}
