import Link from "next/link"

import { PatternBackground } from "@workspace/ui/components/pattern-background"
import { MONTHS_INDEX_COPY } from "@workspace/seasonal/data/copy"
import { FOODS, foodsInMonth } from "@workspace/seasonal/data/foods"
import { MONTHS, type Month } from "@workspace/seasonal/data/months"

import { DownloadsCard } from "@/shared/downloads/downloads-card"
import { routes } from "@/shared/routes"
import { YEAR_IMAGE } from "@/shared/seo/search-images"

import { FoodImage } from "../components/food-image"
import { MonthFoodFold } from "./month-food-fold"
import { SearchImage } from "./search-image"
import { ThisMonthTag } from "./this-month-tag"

/**
 * 2b 월별 보기 첫 화면: 열두 달 도감. 달마다 카드 하나에 그 달 제철 품종을 모두 그림·이름으로 늘어놓는다.
 * 카드 머리(달·개수)를 누르면 그 달 상세로, 품종을 누르면 품종 상세(시트)로 간다.
 * 모바일 2열(품종 2개씩), 태블릿 2열·데스크톱 3열(품종 3개씩).
 * 품종이 많은 달은 카드가 정해진 높이에서 아래를 접어 두고, 펼치기로 모두 본다(MonthFoodFold).
 */
export function MonthsIndex() {
  return (
    // 바탕에 옅은 모눈(cojeev grid). 달력·도감 종이 느낌. 위쪽은 탭과 겹치지 않게 서서히 나타난다.
    <div className="relative isolate">
      <PatternBackground
        variant="grid"
        spacing={28}
        color="var(--color-silver)"
        opacity={0.55}
        className="[mask-image:linear-gradient(to_bottom,transparent,black_96px)]"
      />
      <div className="mx-auto max-w-[1080px] px-[18px] pt-2 pb-8 lg:px-6 lg:pt-6">
        <header className="mb-4 flex flex-col gap-4 pt-3 lg:mb-6 lg:grid lg:grid-cols-[1fr_300px] lg:items-center lg:gap-x-10 lg:pt-0">
          <div className="flex flex-col gap-2">
            <h1 className="font-heading text-[34px] leading-tight break-keep text-ink lg:text-[40px]">{MONTHS_INDEX_COPY.title}</h1>
            <p className="text-[15px] leading-relaxed break-keep text-stone lg:max-w-[560px]">{MONTHS_INDEX_COPY.intro(FOODS.length)}</p>
          </div>
          <SearchImage image={YEAR_IMAGE} className="w-full max-w-[300px] max-lg:mx-auto lg:row-span-2" />
          <DownloadsCard placement="months-index" className="lg:max-w-[460px]" />
        </header>
        {/* items-start: 펼친 카드만 길어지고 같은 줄 카드는 늘어나지 않게 */}
        <ul className="grid grid-cols-2 items-start gap-2.5 lg:grid-cols-3 lg:gap-4">
          {MONTHS.map((month) => (
            <li key={month}>
              <MonthCard month={month} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function MonthCard({ month }: { month: Month }) {
  const foods = foodsInMonth(month)
  return (
    <section
      aria-labelledby={`month-card-${month}`}
      className="@container flex flex-col rounded-lg border border-hairline bg-pair-light px-2.5 pb-4 text-pair-light-foreground sm:px-4 sm:pb-5"
    >
      {/* 카드 자체를 고정 범위로 삼아 한쪽만 펼쳐도 짧은 카드의 제목은 카드 끝에서 함께 사라진다. */}
      <Link
        id={`month-card-${month}`}
        href={routes.seasonal.month(month)}
        className="group/head sticky top-[calc(var(--shell-top)+var(--tabs-h))] z-[1] -mx-2.5 flex shrink-0 items-center gap-1.5 rounded-t-lg bg-pair-light px-3 py-3 text-pair-light-foreground no-underline hover:text-pair-light-foreground sm:-mx-4 sm:px-[18px] sm:py-3.5"
      >
        <span className="text-[22px] leading-none font-bold sm:text-2xl">
          {month}월
        </span>
        <span className="text-[13px] text-caption tabular-nums">
          {foods.length}가지
        </span>
        <span className="sr-only">제철 모두 보기</span>
        <ThisMonthTag month={month} />
        <span
          aria-hidden
          className="ml-auto text-sm text-stone transition-transform group-hover/head:translate-x-0.5"
        >
          →
        </span>
      </Link>
      {/* 칸 사이·이름 줄 높이는 MonthFoodFold의 높이 계산 변수(--gx·--gy·--gi·--lh)와 같게 둔다. */}
      <MonthFoodFold month={month} count={foods.length}>
        <ul className="grid grid-cols-2 gap-x-1.5 gap-y-2 sm:grid-cols-3 sm:gap-x-2 sm:gap-y-3">
          {foods.map((food) => (
            <li key={food.id}>
              <Link
                href={routes.seasonal.food(food.id)}
                scroll={false}
                className="group/food flex flex-col items-center gap-1 text-center text-xs leading-4 text-stone no-underline hover:text-ink sm:gap-1.5 sm:text-[13px] sm:leading-5"
              >
                <span className="block w-[84%] transition-transform duration-200 group-hover/food:-translate-y-0.5">
                  <FoodImage food={food} showName={false} />
                </span>
                <span className="w-full truncate">{food.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </MonthFoodFold>
    </section>
  )
}
