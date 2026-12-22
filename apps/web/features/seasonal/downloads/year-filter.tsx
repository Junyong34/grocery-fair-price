"use client"

import { useState } from "react"

import type { CalendarDate } from "@workspace/seasonal/calendar/month-calendar"
import { DOWNLOADS_COPY } from "@workspace/seasonal/data/copy"
import { defaultDownloadYear, yearChoices } from "@workspace/seasonal/print/listing"
import { Segmented } from "@workspace/ui/components/segmented"

import { useSeoulToday } from "@/shared/today-context"

type YearPanel = { year: number; count: number; content: React.ReactNode }

/**
 * 포스터와 이유식 자료는 이 필터 밖에서 그린다.
 * 서버 HTML과 하이드레이션 첫 렌더에서는 모든 연도를 그대로 노출하고, 하이드레이션 뒤에는 서울 기준 기본 연도를 먼저 보여 준다.
 */
export function YearFilter({ panels, latestYear }: { panels: readonly YearPanel[]; latestYear?: number }) {
  const today = useSeoulToday()
  if (!today) {
    return (
      <>
        {panels.length >= 2 && (
          <nav aria-label={DOWNLOADS_COPY.yearFilter} className="flex flex-wrap gap-2">
            {panels.map((panel) => (
              <a
                key={panel.year}
                href={`#calendars-${panel.year}`}
                className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-stone no-underline transition-colors hover:border-gold-pale hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep"
              >
                {DOWNLOADS_COPY.yearLabel(panel.year)}
              </a>
            ))}
          </nav>
        )}
        {panels.map((panel) => (
          <section key={panel.year} id={`calendars-${panel.year}`} aria-labelledby={`calendars-year-${panel.year}`} className="flex flex-col gap-5">
            <h3 id={`calendars-year-${panel.year}`} className="font-heading text-lg font-bold text-ink">
              {DOWNLOADS_COPY.yearSectionTitle(panel.year)}
            </h3>
            {panel.content}
          </section>
        ))}
      </>
    )
  }
  return <Filtered panels={panels} latestYear={latestYear} today={today} />
}

function Filtered({ panels, latestYear, today }: { panels: readonly YearPanel[]; latestYear?: number; today: CalendarDate }) {
  const publishedYears = panels.map((panel) => panel.year)
  const [picked, setPicked] = useState<number | null>(null)
  const year = picked ?? defaultDownloadYear(today, publishedYears)
  const options = yearChoices(publishedYears, today.year).map((value) => ({ value, label: DOWNLOADS_COPY.yearLabel(value) }))
  const activePanel = panels.find((panel) => panel.year === year)
  const otherPanels = panels.filter((panel) => panel.year !== year)
  return (
    <>
      <Segmented aria-label={DOWNLOADS_COPY.yearFilter} options={options} value={year} onValueChange={setPicked} className="max-w-full flex-wrap self-start" />
      {latestYear !== undefined && year !== latestYear && publishedYears.includes(latestYear) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-gold-pale bg-gold-wash/60 px-4 py-3 text-sm text-ink">
          <p>{DOWNLOADS_COPY.latestYearNotice(latestYear)}</p>
          <button
            type="button"
            onClick={() => setPicked(latestYear)}
            className="font-semibold text-gold-deep underline underline-offset-4 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep"
          >
            {DOWNLOADS_COPY.latestYearAction(latestYear)}
          </button>
        </div>
      )}
      {activePanel ? (
        <section id={`calendars-${activePanel.year}`} aria-labelledby={`calendars-year-${activePanel.year}`} className="flex flex-col gap-5">
          <h3 id={`calendars-year-${activePanel.year}`} className="font-heading text-lg font-bold text-ink">
            {DOWNLOADS_COPY.yearSectionTitle(activePanel.year)}
          </h3>
          {activePanel.content}
        </section>
      ) : (
        <p className="text-sm text-caption">{DOWNLOADS_COPY.yearEmpty(year)}</p>
      )}
      {otherPanels.map((panel) => (
        <details key={panel.year} className="rounded-2xl border border-hairline bg-surface/60 p-4 sm:p-5">
          <summary className="cursor-pointer text-sm font-semibold text-stone hover:text-ink">
            {DOWNLOADS_COPY.otherYearSummary(panel.year, panel.count)}
          </summary>
          <div className="mt-5 flex flex-col gap-5">
            <h3 className="font-heading text-lg font-bold text-ink">
              {DOWNLOADS_COPY.yearSectionTitle(panel.year)}
            </h3>
            {panel.content}
          </div>
        </details>
      ))}
    </>
  )
}
