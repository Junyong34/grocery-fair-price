import { findFood } from "@workspace/seasonal/data/foods"
import type { Month } from "@workspace/seasonal/data/months"
import { MONTH_IMAGE_FOODS, monthImagePath, SEARCH_IMAGE_SIZE, YEAR_IMAGE_FOODS, YEAR_IMAGE_PATH } from "@workspace/seasonal/data/search-images"

import type { OgImageFile } from "@/shared/meta"

// 검색 대표 그림. 본문 그림·og:image·primaryImageOfPage·이미지 사이트맵이 모두 이 주소를 쓴다(apps/web/docs/seo.md "검색 대표 그림").

const names = (ids: readonly string[]) => ids.map((id) => findFood(id)?.name ?? id).join("·")

/** 그림에 든 품종 이름("굴·딸기·시금치…"). 그림 옆 설명에도 쓴다. */
export const monthImageNames = (month: Month) => names(MONTH_IMAGE_FOODS[month])

export const YEAR_IMAGE: OgImageFile = {
  url: YEAR_IMAGE_PATH,
  ...SEARCH_IMAGE_SIZE,
  alt: `제철 달력 대표 식재료: ${names(YEAR_IMAGE_FOODS)}`,
}

export function monthImage(month: Month): OgImageFile {
  return { url: monthImagePath(month), ...SEARCH_IMAGE_SIZE, alt: `${month}월 제철 음식: ${monthImageNames(month)}` }
}
