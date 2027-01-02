// 검색 결과 썸네일과 공유 카드에 쓰는 대표 그림(글자 없는 모음 그림)의 품종. 연간 1장, 달마다 1장이다.
// 구글은 글자가 든 그림이나 로고를 대표 이미지로 쓰지 말라고 안내한다(apps/web/docs/seo.md "검색 대표 그림").
// 정렬 규칙으로 뽑지 않고 손으로 골랐다. 여섯 칸 안에서 채소·과일·해산물과 색이 고루 섞여야 작은 썸네일에서 알아볼 수 있다.
// scripts/build-search-images.mjs가 Node로 바로 읽으므로 다른 로컬 모듈을 값으로 import하지 않는다. 바꾸면 `pnpm images:search`를 돌린다.
import type { FoodId } from "./foods"
import type { Month } from "./months"

export const SEARCH_IMAGE_SIZE = { width: 1200, height: 800 } as const

/** 열두 달을 대표하는 여섯 품종. */
export const YEAR_IMAGE_FOODS: readonly FoodId[] = ["strawberry", "napa-cabbage", "watermelon", "snow-crab", "corn", "mandarin"]

/** 달마다 여섯 품종. 모두 그 달 제철이고 그림이 있다(search-images.test.ts). 달 문구(MONTH_NOTES)에 나오는 품종을 먼저 넣는다. */
export const MONTH_IMAGE_FOODS: Readonly<Record<Month, readonly FoodId[]>> = {
  1: ["oyster", "strawberry", "spinach", "yellowtail", "hallabong", "snow-crab"],
  2: ["bomdong", "strawberry", "mussel", "cheonhyehyang", "cockle", "lotus-root"],
  3: ["shepherds-purse", "strawberry", "webfoot-octopus", "wild-chive", "manila-clam", "kumquat"],
  4: ["aralia-shoot", "kara-mandarin", "sea-squirt", "asparagus", "garlic", "long-arm-octopus"],
  5: ["green-pea", "oriental-melon", "abalone", "strawberry", "asparagus", "cabbage"],
  6: ["green-plum", "potato", "cherry", "korean-zucchini", "blueberry", "cherry-tomato"],
  7: ["watermelon", "young-radish", "corn", "tomato", "eggplant", "plum"],
  8: ["peach", "corn", "green-grape", "squid", "eggplant", "watermelon"],
  9: ["apple", "shrimp", "pear", "chestnut", "shine-muscat", "shiitake-mushroom"],
  10: ["chestnut", "sweet-potato", "persimmon", "mackerel", "radish", "blue-crab"],
  11: ["napa-cabbage", "radish", "apple", "oyster", "yuzu", "persimmon"],
  12: ["mandarin", "napa-cabbage", "yellowtail", "broccoli", "snow-crab", "kiwi"],
}

/** 웹 주소(apps/web/public 기준). */
export const YEAR_IMAGE_PATH = "/images/search/seasonal-year.jpg"

export function monthImagePath(month: number): string {
  return `/images/search/seasonal-month-${month}.jpg`
}
