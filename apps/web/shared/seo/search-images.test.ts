import { existsSync } from "node:fs"
import { join } from "node:path"

import { describe, expect, it } from "vitest"

import { MONTHS } from "@workspace/seasonal/data/months"

import { SEO_PAGES } from "./pages"
import { monthImage, YEAR_IMAGE } from "./search-images"

const publicFile = (url: string) => join(import.meta.dirname, "../../public", url)

describe("검색 대표 그림", () => {
  it("연간 1장과 월별 12장의 파일이 있다(없으면 pnpm images:search)", () => {
    for (const { url } of [YEAR_IMAGE, ...MONTHS.map(monthImage)]) expect(existsSync(publicFile(url)), url).toBe(true)
  })

  it("대체 글에 그림 속 품종 이름을 적는다", () => {
    expect(monthImage(1).alt).toBe("1월 제철 음식: 굴·딸기·시금치·방어·한라봉·대게")
  })

  it("이미지 사이트맵이 본문과 같은 그림을 알린다", () => {
    expect(SEO_PAGES["/seasonal"]!()[0]!.images).toEqual([YEAR_IMAGE.url])
    expect(SEO_PAGES["/seasonal/months"]!()[0]!.images).toEqual([YEAR_IMAGE.url])
    expect(SEO_PAGES["/seasonal/months/[month]"]!().map((entry) => entry.images)).toEqual(MONTHS.map((month) => [monthImage(month).url]))
  })
})
