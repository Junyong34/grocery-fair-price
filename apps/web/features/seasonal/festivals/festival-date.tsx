import Link from "next/link"
import { WEEKDAY_NAMES, weekdayOf } from "@workspace/seasonal/calendar/date-utils"
import { STATIC_YEARS } from "@workspace/seasonal/calendar/static-years"
import { festivalOf, nextFestivalDates, type Festival } from "@workspace/seasonal/data/festivals"
import { Button } from "@workspace/ui/components/button"

import { routes } from "@/shared/routes"
import { TodayHide, TodayShow } from "@/shared/today-mark"

/**
 * 다가오는 양력 날짜(서울). 명절이 지나면 다음 해 날짜로 바뀐다. 하루로 정할 수 없는 명절(삼복)이면 시기만 보인다.
 * 날짜마다 숨겨 두고 브라우저가 오늘 맞는 것 하나를 켠다(shared/today-mark).
 */
export function FestivalPeriod({ slug }: { slug: Festival }) {
  return (
    <p className="text-sm text-stone">
      시기 {festivalOf(slug).period}
      {nextFestivalDates(slug, STATIC_YEARS).map(({ date, keys }) => (
        <TodayShow key={date.year} when={keys}>
          {" · "}
          <strong className="font-semibold text-ink">
            {date.year}. {date.month}. {date.day} ({WEEKDAY_NAMES[weekdayOf(date)]})
          </strong>
        </TodayShow>
      ))}
    </p>
  )
}

/** "{m}월 달력에서 보기". 다가오는 날짜가 든 달로 간다(정월대보름은 해마다 2월이거나 3월). 날짜가 없으면 대표 달. */
export function CalendarLink({ slug }: { slug: Festival }) {
  const dates = nextFestivalDates(slug, STATIC_YEARS)
  return (
    <>
      {dates.map(({ date, keys }) => (
        <TodayShow key={date.year} when={keys}>
          <CalendarButton month={date.month} />
        </TodayShow>
      ))}
      <TodayHide when={dates.flatMap(({ keys }) => keys)}>
        <CalendarButton month={festivalOf(slug).month} />
      </TodayHide>
    </>
  )
}

function CalendarButton({ month }: { month: number }) {
  return (
    <Button asChild fullWidth>
      <Link href={routes.seasonal.rootAt(month)} className="no-underline">
        {month}월 달력에서 보기 →
      </Link>
    </Button>
  )
}
