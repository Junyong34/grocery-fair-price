import { describe, expect, it } from "vitest"

import { DOWNLOADS_COPY } from "../data/copy"
import type { ManifestEntry } from "./edition"
import {
  attachmentDisposition,
  calendarPreview,
  defaultDownloadYear,
  downloadFileName,
  editionDisplayTitle,
  editionMeta,
  editionName,
  editionsOfYear,
  editionYears,
  featuredEdition,
  latestCalendarSummary,
  megabytes,
  primaryThumbnail,
  relatedEditions,
  replacementFor,
  resolveDownload,
  shelvesOf,
  yearChoices,
  yearlessEditions,
} from "./listing"

const entry = (id: string, kind: ManifestEntry["kind"], extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  id,
  kind,
  title: id,
  description: "",
  orientation: "portrait",
  pages: 1,
  specHash: "h",
  generatedAt: "2026-10-29",
  files: { A4: { bytes: 0 } },
  thumbnails: [],
  ...extra,
})

describe("shelvesOf", () => {
  it("인쇄물 종류 순서(월간 · 연간 · 계절 · 월별)로 줄을 만들고 빈 종류는 뺀다", () => {
    const shelves = shelvesOf([entry("p", "month-poster"), entry("m", "monthly", { year: 2027 })])
    expect(shelves.map((shelf) => shelf.kind)).toEqual(["monthly", "month-poster"])
  })

  it("줄 안에서는 새 연도가 앞이고, 같으면 id 순서다", () => {
    const shelves = shelvesOf([
      entry("monthly-3", "monthly", { year: 2026 }),
      entry("monthly-2", "monthly", { year: 2027 }),
      entry("monthly-1", "monthly", { year: 2027 }),
    ])
    expect(shelves[0]!.editions.map((edition) => edition.id)).toEqual(["monthly-1", "monthly-2", "monthly-3"])
  })
})

describe("editionYears", () => {
  it("에디션에 있는 연도를 겹침 없이 최신순으로 준다. 연도 없는 포스터는 세지 않는다", () => {
    const editions = [entry("a", "monthly", { year: 2026 }), entry("p", "month-poster"), entry("b", "year-sheet", { year: 2027 }), entry("c", "monthly", { year: 2027 })]
    expect(editionYears(editions)).toEqual([2027, 2026])
  })

  it("에디션이 없으면 빈 목록", () => {
    expect(editionYears([])).toEqual([])
  })
})

describe("yearChoices", () => {
  it("에디션 연도와 현재 연도의 합집합을 최신순으로 준다", () => {
    expect(yearChoices([2027, 2026], 2026)).toEqual([2027, 2026])
    expect(yearChoices([2027], 2026)).toEqual([2027, 2026])
    expect(yearChoices([2025], 2026)).toEqual([2026, 2025])
  })

  it("에디션 연도가 없어도 현재 연도 하나는 있다", () => {
    expect(yearChoices([], 2026)).toEqual([2026])
  })
})

describe("defaultDownloadYear", () => {
  it.each([
    { today: { year: 2026, month: 10, day: 31 }, expected: 2026 },
    { today: { year: 2026, month: 11, day: 1 }, expected: 2027 },
    { today: { year: 2026, month: 12, day: 31 }, expected: 2027 },
    { today: { year: 2027, month: 1, day: 1 }, expected: 2027 },
    { today: { year: 2027, month: 11, day: 1 }, expected: 2028 },
  ])("$today 기준으로 $expected 달력을 먼저 고른다", ({ today, expected }) => {
    expect(defaultDownloadYear(today, [2028, 2027, 2026])).toBe(expected)
  })

  it("11월이 되어도 다음 해 달력이 아직 게시되지 않았으면 올해를 고른다", () => {
    expect(defaultDownloadYear({ year: 2026, month: 11, day: 1 }, [2028, 2026])).toBe(2026)
  })

  it("올해가 게시 목록에 없으면 가장 최신 게시 연도로 폴백한다", () => {
    expect(defaultDownloadYear({ year: 2026, month: 5, day: 1 }, [2027])).toBe(2027)
    expect(defaultDownloadYear({ year: 2026, month: 5, day: 1 }, [2025, 2024])).toBe(2025)
  })

  it("게시 연도가 하나도 없으면 오늘 연도를 돌려준다", () => {
    expect(defaultDownloadYear({ year: 2026, month: 5, day: 1 }, [])).toBe(2026)
  })
})

describe("editionsOfYear", () => {
  const editions = [entry("m26", "monthly", { year: 2026 }), entry("m27", "monthly", { year: 2027 }), entry("poster", "month-poster")]

  it("고른 연도의 에디션과 연도 없는 포스터를 함께 준다", () => {
    expect(editionsOfYear(editions, 2026).map((edition) => edition.id)).toEqual(["m26", "poster"])
    expect(editionsOfYear(editions, 2027).map((edition) => edition.id)).toEqual(["m27", "poster"])
  })

  it("어떤 에디션에도 없는 연도면 연도 없는 포스터만 남는다", () => {
    expect(editionsOfYear(editions, 2030).map((edition) => edition.id)).toEqual(["poster"])
  })

  it("남는 것이 없으면 빈 목록", () => {
    expect(editionsOfYear([entry("m26", "monthly", { year: 2026 })], 2027)).toEqual([])
  })
})

describe("yearlessEditions", () => {
  it("연도 없는 에디션만 준다", () => {
    expect(yearlessEditions([entry("m", "monthly", { year: 2026 }), entry("p", "season-poster")]).map((edition) => edition.id)).toEqual(["p"])
  })
})

describe("editionName", () => {
  it("제목 뒤에 종류를 붙인다(줄 밖에서 쓰는 이름: 탭 제목, PDF 파일 이름)", () => {
    expect(editionName({ kind: "monthly", title: "2027 크림" })).toBe("2027 크림 월간 달력")
  })

  it("제목 끝 단어가 종류 이름에 이미 있으면 겹치는 단어를 뺀다(\"달력 월간 달력\" 중복 방지)", () => {
    expect(editionName({ kind: "monthly", title: "2026년도 달력" })).toBe("2026년도 월간 달력")
    expect(editionName({ kind: "year-sheet", title: "2026년 연간 달력" })).toBe("2026년 연간 달력 한 장")
    expect(editionName({ kind: "month-poster", title: "열두 달" })).toBe("열두 달 월별 제철 포스터")
  })

  it("제목이 모두 종류 이름과 겹쳐도 종류 이름은 남는다", () => {
    expect(editionName({ kind: "monthly", title: "월간 달력" })).toBe("월간 달력")
  })
})

describe("editionDisplayTitle", () => {
  it.each([
    { kind: "year-sheet" as const, title: "2027년 제철 해산물 달력" },
    { kind: "month-poster" as const, title: "과일·채소 월별 제철 포스터" },
    { kind: "baby-food-pairings" as const, title: "이유식 궁합표" },
    { kind: "year-sheet" as const, title: "2027년 연간 달력 한 장" },
    { kind: "monthly" as const, title: "2027년 크림색 월간 달력" },
    { kind: "baby-food-fruits" as const, title: "아기 월령별 과일시기 도감" },
  ])("제목($title)이 이미 종류 핵심 단어를 담으면 그대로 쓴다", (edition) => {
    expect(editionDisplayTitle(edition)).toBe(edition.title)
  })

  it("짧은 제목은 editionName으로 폴백한다", () => {
    expect(editionDisplayTitle({ kind: "monthly", title: "2027 크림" })).toBe("2027 크림 월간 달력")
    expect(editionDisplayTitle({ kind: "month-poster", title: "열두 달" })).toBe("열두 달 월별 제철 포스터")
  })
})

describe("latestCalendarSummary", () => {
  it("게시 에디션이 없거나 연도 없는 자료만 있으면 undefined다", () => {
    expect(latestCalendarSummary([])).toBeUndefined()
    expect(latestCalendarSummary([entry("poster", "month-poster"), entry("pair", "baby-food-pairings")])).toBeUndefined()
  })

  it("월간만 있을 때와 연간만 있을 때를 각각 집계한다", () => {
    expect(latestCalendarSummary([entry("m1", "monthly", { year: 2027 }), entry("m2", "monthly", { year: 2027 })])).toEqual({
      year: 2027,
      monthlyCount: 2,
      yearSheetCount: 0,
      totalCount: 2,
    })
    expect(latestCalendarSummary([entry("y1", "year-sheet", { year: 2027 })])).toEqual({
      year: 2027,
      monthlyCount: 0,
      yearSheetCount: 1,
      totalCount: 1,
    })
  })

  it("두 해가 함께 있으면 최신 게시 연도만 집계하고, 새해 게시·철회에 따라 연도가 바뀐다", () => {
    const oldYear = [entry("m26", "monthly", { year: 2026 }), entry("y26", "year-sheet", { year: 2026 })]
    const withNewYear = [...oldYear, entry("m27", "monthly", { year: 2027 }), entry("p", "season-poster")]

    expect(latestCalendarSummary(oldYear)).toEqual({ year: 2026, monthlyCount: 1, yearSheetCount: 1, totalCount: 2 })
    expect(latestCalendarSummary(withNewYear)).toEqual({ year: 2027, monthlyCount: 1, yearSheetCount: 0, totalCount: 1 })
    expect(latestCalendarSummary(withNewYear.filter((item) => item.year !== 2027))).toEqual({
      year: 2026,
      monthlyCount: 1,
      yearSheetCount: 1,
      totalCount: 2,
    })
  })
})

describe("primaryThumbnail", () => {
  const cover = { path: "/downloads/cover.webp", width: 480, height: 679 }
  const monthPage = { path: "/downloads/month.webp", width: 480, height: 679 }

  it("월간 달력은 두 번째 썸네일이 있으면 index 1, 하나뿐이면 index 0을 반환한다", () => {
    expect(primaryThumbnail({ kind: "monthly", thumbnails: [cover, monthPage] })).toEqual({ thumbnail: monthPage, index: 1 })
    expect(primaryThumbnail({ kind: "monthly", thumbnails: [cover] })).toEqual({ thumbnail: cover, index: 0 })
  })

  it("연간·포스터 등은 두 번째 썸네일이 있어도 index 0을 반환한다", () => {
    expect(primaryThumbnail({ kind: "year-sheet", thumbnails: [cover, monthPage] })).toEqual({ thumbnail: cover, index: 0 })
    expect(primaryThumbnail({ kind: "month-poster", thumbnails: [cover, monthPage] })).toEqual({ thumbnail: cover, index: 0 })
  })

  it("썸네일이 없으면 undefined를 반환한다", () => {
    expect(primaryThumbnail({ kind: "monthly", thumbnails: [] })).toBeUndefined()
    expect(primaryThumbnail({ kind: "year-sheet", thumbnails: [] })).toBeUndefined()
  })
})

describe("relatedEditions", () => {
  it("연도가 있는 에디션은 같은 연도+같은 종류 → 같은 연도 다른 종류 → 다른 연도 같은 종류 → 나머지(shelvesOf 순서)로 정렬하고 자신은 제외한다", () => {
    const current = entry("m27-a", "monthly", { year: 2027 })
    const sameYearSameKind = entry("m27-b", "monthly", { year: 2027 })
    const sameYearOtherKind = entry("y27", "year-sheet", { year: 2027 })
    const otherYearSameKind = entry("m26", "monthly", { year: 2026 })
    const otherYearOtherKind = entry("y26", "year-sheet", { year: 2026 })
    const seasonPoster = entry("sp", "season-poster")
    const monthPoster = entry("mp", "month-poster")

    const editions = [monthPoster, otherYearOtherKind, seasonPoster, otherYearSameKind, current, sameYearOtherKind, sameYearSameKind]
    expect(relatedEditions(current, editions).map((item) => item.id)).toEqual([
      "m27-b",
      "y27",
      "m26",
      "y26",
      "sp",
      "mp",
    ])
  })

  it("연도가 없는 에디션은 같은 종류 → 나머지(shelvesOf 순서)로 정렬하고 자신은 제외한다", () => {
    const current = entry("sp-a", "season-poster")
    const sameKind = entry("sp-b", "season-poster")
    const monthly = entry("m27", "monthly", { year: 2027 })
    const monthPoster = entry("mp", "month-poster")
    const pairings = entry("bp", "baby-food-pairings")

    const editions = [pairings, monthPoster, current, monthly, sameKind]
    expect(relatedEditions(current, editions).map((item) => item.id)).toEqual([
      "sp-b",
      "m27",
      "mp",
      "bp",
    ])
  })
})

describe("calendarPreview", () => {
  const thumbnail = { path: "/downloads/preview.webp", width: 480, height: 679 }
  const older = entry("older", "year-sheet", { year: 2026, thumbnails: [thumbnail] })
  const annual = entry("annual", "year-sheet", { year: 2027, thumbnails: [thumbnail] })
  const monthly = entry("monthly", "monthly", { year: 2027, thumbnails: [thumbnail] })

  it("최신 게시 연도의 연간 달력과 그 미리보기를 고른다", () => {
    expect(calendarPreview([monthly, older, annual])).toEqual({ edition: annual, thumbnail, index: 0 })
  })

  it("같은 연도에 연간 달력 미리보기가 없으면 월간 달력을 고른다", () => {
    expect(calendarPreview([older, { ...annual, thumbnails: [] }, monthly])).toEqual({ edition: monthly, thumbnail, index: 0 })
  })

  it("월간 달력의 본문 미리보기가 있으면 표지 대신 사용한다", () => {
    const monthPage = { ...thumbnail, path: "/downloads/month.webp" }
    const withMonthPage = { ...monthly, thumbnails: [thumbnail, monthPage] }
    expect(calendarPreview([withMonthPage])).toEqual({ edition: withMonthPage, thumbnail: monthPage, index: 1 })
  })

  it("최신 연도에 사용할 그림이 없거나 달력이 없으면 미리보기를 생략한다", () => {
    expect(calendarPreview([older, { ...annual, thumbnails: [] }])).toBeUndefined()
    expect(calendarPreview([entry("poster", "month-poster", { thumbnails: [thumbnail] })])).toBeUndefined()
  })
})

describe("megabytes", () => {
  it("소수 한 자리 MB", () => {
    expect(megabytes(7_808_881)).toBe("7.4MB")
    expect(megabytes(0)).toBe("0.0MB")
  })
})

describe("editionMeta", () => {
  it("용지 · 방향 · 쪽 수 · 크기", () => {
    expect(editionMeta(entry("m", "monthly", { pages: 13, files: { A4: { bytes: 7_808_881 } } }))).toEqual(["A4 세로", "13쪽", "7.4MB"])
    expect(editionMeta(entry("y", "year-sheet", { orientation: "landscape", files: { A4: { bytes: 1_048_576 } } }))).toEqual(["A4 가로", "1쪽", "1.0MB"])
  })
})

describe("resolveDownload", () => {
  const manifest = { editions: [entry("monthly-2", "monthly", { year: 2027 })], withdrawn: [{ id: "monthly-1", kind: "monthly" as const, title: "2026 크림", year: 2026 }] }

  it("게시된 에디션의 공개 용지면 파일", () => {
    expect(resolveDownload(manifest, "monthly-2", "a4")).toEqual({ type: "file", edition: manifest.editions[0], paper: "A4" })
  })

  it("공개하지 않은 용지(A3)나 없는 에디션은 없음", () => {
    expect(resolveDownload(manifest, "monthly-2", "a3")).toEqual({ type: "missing" })
    expect(resolveDownload(manifest, "nope", "a4")).toEqual({ type: "missing" })
  })

  it("내린 에디션은 용지와 상관없이 내림(상세 안내로 보낸다)", () => {
    expect(resolveDownload(manifest, "monthly-1", "a4")).toEqual({ type: "withdrawn", id: "monthly-1" })
  })
})

describe("replacementFor", () => {
  it("같은 종류에서 가장 새 연도, 같으면 id 순서로 첫째", () => {
    const editions = [entry("p", "month-poster"), entry("m-3", "monthly", { year: 2027 }), entry("m-2", "monthly", { year: 2027 }), entry("m-9", "monthly", { year: 2026 })]
    expect(replacementFor({ kind: "monthly" }, editions)?.id).toBe("m-2")
  })

  it("같은 종류가 없으면 없음", () => {
    expect(replacementFor({ kind: "year-sheet" }, [entry("p", "month-poster")])).toBeUndefined()
  })
})

describe("downloadFileName", () => {
  it("이름과 용지로 저장 파일 이름을 만든다", () => {
    expect(downloadFileName({ kind: "monthly", title: "2027 크림" }, "A4")).toBe("2027 크림 월간 달력 A4.pdf")
  })
})

describe("attachmentDisposition", () => {
  it("한글 이름은 filename*(RFC 5987)에, 영문 대체 이름은 filename에 넣는다", () => {
    expect(attachmentDisposition({ id: "monthly-1", kind: "monthly", title: "2027 크림" }, "A4")).toBe(
      `attachment; filename="monthly-1-a4.pdf"; filename*=UTF-8''2027%20%ED%81%AC%EB%A6%BC%20%EC%9B%94%EA%B0%84%20%EB%8B%AC%EB%A0%A5%20A4.pdf`,
    )
  })

  it("encodeURIComponent가 남기는 ' ( ) *도 인코딩한다", () => {
    expect(attachmentDisposition({ id: "m", kind: "monthly", title: "it's (봄)*" }, "A4")).toContain("filename*=UTF-8''it%27s%20%28%EB%B4%84%29%2A%20")
  })
})

describe("featuredEdition", () => {
  it("입구 카드에는 월간 달력 줄의 첫 에디션, 없으면 첫 줄의 첫 에디션", () => {
    expect(featuredEdition([entry("p", "month-poster"), entry("m", "monthly", { year: 2027 })])?.id).toBe("m")
    expect(featuredEdition([entry("p", "month-poster"), entry("s", "season-poster")])?.id).toBe("s")
    expect(featuredEdition([])).toBeUndefined()
  })
})

describe("내린 에디션 문구", () => {
  it("이름 끝 받침에 맞춰 은/는을 고른다", () => {
    expect(DOWNLOADS_COPY.withdrawn.body(editionName({ kind: "monthly", title: "2026 크림" }))).toBe("2026 크림 월간 달력은 더 받을 수 없어요.")
    expect(DOWNLOADS_COPY.withdrawn.body(editionName({ kind: "month-poster", title: "열두 달" }))).toBe("열두 달 월별 제철 포스터는 더 받을 수 없어요.")
  })
})
