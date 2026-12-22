import type { CalendarDate } from "../calendar/month-calendar"
import type { DownloadManifest, ManifestEntry, Thumbnail } from "./edition"
import { PRINT_KIND_LABELS, PRINT_KINDS, PUBLISHED_PAPERS, type PrintKind, type PublishedPaper } from "./spec"

// 내려받기 화면(목록 2-C, 상세 3-B)이 매니페스트를 보여 주는 규칙. .scratch/calendar-download/spec.md

export type Shelf = { kind: PrintKind; editions: ManifestEntry[] }

/** 종류별 줄. 종류 순서는 PRINT_KINDS, 줄 안은 새 연도가 앞(연도 없는 종류는 id 순서). */
export function shelvesOf(editions: readonly ManifestEntry[]): Shelf[] {
  return PRINT_KINDS.map((kind) => ({
    kind,
    editions: editions
      .filter((edition) => edition.kind === kind)
      .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.id.localeCompare(b.id)),
  })).filter((shelf) => shelf.editions.length > 0)
}

/** 에디션에 있는 연도(최신순). 포스터처럼 연도 없는 종류는 세지 않는다. */
export function editionYears(editions: readonly ManifestEntry[]): number[] {
  return yearChoices(editions.flatMap((edition) => edition.year ?? []))
}

/** 연도 필터의 선택지: 주어진 연도들과 현재 연도(있으면)의 합집합, 최신순. */
export function yearChoices(years: readonly number[], currentYear?: number): number[] {
  return [...new Set(currentYear === undefined ? years : [...years, currentYear])].sort((a, b) => b - a)
}

const NEXT_YEAR_PREVIEW_MONTH = 11

/** 서울 기준 11월부터 다음 해 달력이 게시되어 있으면 먼저 보여 주고, 올해가 없으면 가장 최신 게시 연도로 폴백한다. */
export function defaultDownloadYear(today: CalendarDate, publishedYears: readonly number[]): number {
  const nextYear = today.year + 1
  if (today.month >= NEXT_YEAR_PREVIEW_MONTH && publishedYears.includes(nextYear)) return nextYear
  if (publishedYears.includes(today.year)) return today.year
  if (publishedYears.length > 0) return Math.max(...publishedYears)
  return today.year
}

export type CalendarYearSummary = { year: number; monthlyCount: number; yearSheetCount: number; totalCount: number }

/** 최신 게시 연도의 달력 종류별 개수. 연도가 있는 게시 에디션이 없으면 undefined다. */
export function latestCalendarSummary(editions: readonly ManifestEntry[]): CalendarYearSummary | undefined {
  const [year] = editionYears(editions)
  if (year === undefined) return undefined

  const yearEditions = editions.filter((edition) => edition.year === year)
  const monthlyCount = yearEditions.filter((edition) => edition.kind === "monthly").length
  const yearSheetCount = yearEditions.filter((edition) => edition.kind === "year-sheet").length
  return { year, monthlyCount, yearSheetCount, totalCount: monthlyCount + yearSheetCount }
}

/** 연도가 없는 에디션(포스터). 어느 연도를 골라도 보인다. */
export function yearlessEditions(editions: readonly ManifestEntry[]): ManifestEntry[] {
  return editions.filter((edition) => edition.year === undefined)
}

/** 고른 연도에 보이는 에디션: 그 연도의 것과 연도 없는 것. 포스터를 거르면 어느 연도에서도 볼 수 없게 된다. */
export function editionsOfYear(editions: readonly ManifestEntry[], year: number): ManifestEntry[] {
  return editions.filter((edition) => edition.year === undefined || edition.year === year)
}

/**
 * 줄 밖에서 쓰는 이름. 줄 안의 칸은 종류가 줄 제목에 있어 제목만 쓴다.
 * 제목 끝 단어가 종류 이름에도 있으면 뺀다: "2026년도 달력" + "월간 달력" → "2026년도 월간 달력".
 */
export function editionName({ kind, title }: Pick<ManifestEntry, "kind" | "title">): string {
  const label = PRINT_KIND_LABELS[kind]
  const labelWords = new Set(label.split(" "))
  const words = title.split(" ")
  while (words.length > 0 && labelWords.has(words.at(-1)!)) words.pop()
  return [...words, label].join(" ")
}

const PRINT_KIND_KEYWORDS: Record<PrintKind, string> = {
  monthly: "달력",
  "year-sheet": "달력",
  "season-poster": "포스터",
  "month-poster": "포스터",
  "baby-food-pairings": "궁합표",
  "baby-food-fruits": "도감",
}

/** 화면에 표시할 이름. 제목이 이미 종류 핵심 단어를 담으면 그대로 쓰고, 짧으면 editionName으로 보완한다. */
export function editionDisplayTitle(edition: Pick<ManifestEntry, "kind" | "title">): string {
  return edition.title.includes(PRINT_KIND_KEYWORDS[edition.kind]) ? edition.title : editionName(edition)
}

export const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)}MB`

const ORIENTATION_LABELS = { portrait: "세로", landscape: "가로" } as const

/** 상세의 한 줄 정보. 공개 용지는 A4 하나다. */
export function editionMeta(edition: ManifestEntry): string[] {
  return [`A4 ${ORIENTATION_LABELS[edition.orientation]}`, `${edition.pages}쪽`, megabytes(edition.files.A4.bytes)]
}

export type DownloadTarget = { type: "file"; edition: ManifestEntry; paper: PublishedPaper } | { type: "withdrawn"; id: string } | { type: "missing" }

/** 내려받기 주소(/seasonal/downloads/<id>/<용지>)가 가리키는 것. paper는 주소의 소문자 용지다. */
export function resolveDownload(manifest: DownloadManifest, id: string, paper: string): DownloadTarget {
  if (manifest.withdrawn.some((edition) => edition.id === id)) return { type: "withdrawn", id }
  const edition = manifest.editions.find((edition) => edition.id === id)
  const published = PUBLISHED_PAPERS.find((candidate) => candidate.toLowerCase() === paper)
  return edition && published ? { type: "file", edition, paper: published } : { type: "missing" }
}

/** 내린 에디션 대신 안내할 것: 같은 종류에서 가장 새것(shelvesOf의 줄 순서 첫째). */
export function replacementFor({ kind }: Pick<ManifestEntry, "kind">, editions: readonly ManifestEntry[]): ManifestEntry | undefined {
  return shelvesOf(editions.filter((edition) => edition.kind === kind))[0]?.editions[0]
}

/** 저장되는 PDF 파일 이름 */
export function downloadFileName(edition: Pick<ManifestEntry, "kind" | "title">, paper: PublishedPaper): string {
  return `${editionName(edition)} ${paper}.pdf`
}

/**
 * 저장소 서명 링크에 넣는 Content-Disposition. 링크의 download 속성은 다른 출처로 302되면 무시되므로 여기서 이름을 정한다.
 * 한글 이름은 filename*(RFC 5987), 이를 못 읽는 클라이언트용 영문 이름은 filename에 둔다.
 */
export function attachmentDisposition(edition: Pick<ManifestEntry, "id" | "kind" | "title">, paper: PublishedPaper): string {
  const encoded = encodeURIComponent(downloadFileName(edition, paper)).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
  return `attachment; filename="${edition.id}-${paper.toLowerCase()}.pdf"; filename*=UTF-8''${encoded}`
}

/** 2a · 2b 입구 카드의 대표 에디션. 첫 줄(월간 달력이 있으면 그 줄)의 첫째. */
export function featuredEdition(editions: readonly ManifestEntry[]): ManifestEntry | undefined {
  return shelvesOf(editions)[0]?.editions[0]
}

export type PrimaryThumbnail = { thumbnail: Thumbnail; index: number }

/** 목록·상세의 대표 미리보기. 월간 달력에 두 번째 이미지가 있으면 표지 대신 본문 쪽을 고른다. */
export function primaryThumbnail(edition: Pick<ManifestEntry, "kind" | "thumbnails">): PrimaryThumbnail | undefined {
  const index = edition.kind === "monthly" && edition.thumbnails[1] ? 1 : 0
  const thumbnail = edition.thumbnails[index]
  return thumbnail ? { thumbnail, index } : undefined
}

export type CalendarPreview = { edition: ManifestEntry; thumbnail: Thumbnail; index: number }

/** 다운로드 목록에서는 최신 게시 연도의 연간 달력, 월간 달력 순으로 실제 쪽을 보여 준다. */
export function calendarPreview(editions: readonly ManifestEntry[]): CalendarPreview | undefined {
  const [latestYear] = editionYears(editions)
  if (latestYear === undefined) return undefined

  const shelves = shelvesOf(editions.filter((edition) => edition.year === latestYear && edition.thumbnails.length > 0))
  const edition = shelves.find(({ kind }) => kind === "year-sheet")?.editions[0]
    ?? shelves.find(({ kind }) => kind === "monthly")?.editions[0]
  if (!edition) return undefined

  const primary = primaryThumbnail(edition)
  return primary ? { edition, ...primary } : undefined
}

/** 현재 에디션을 제외한 관련 인쇄물. 같은 연도·종류 관련도 순으로 정렬하고 같은 순위는 shelvesOf 순서를 유지한다. */
export function relatedEditions(current: ManifestEntry, editions: readonly ManifestEntry[]): ManifestEntry[] {
  const candidates = shelvesOf(editions.filter((edition) => edition.id !== current.id)).flatMap((shelf) => shelf.editions)
  const rank = (edition: ManifestEntry): number => {
    const sameKind = edition.kind === current.kind
    if (current.year === undefined) return sameKind ? 0 : 1
    const sameYear = edition.year === current.year
    if (sameYear && sameKind) return 0
    if (sameYear) return 1
    if (sameKind) return 2
    return 3
  }
  return candidates.sort((a, b) => rank(a) - rank(b))
}
