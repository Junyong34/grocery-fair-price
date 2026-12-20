import { Info, Leaf } from "lucide-react"

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import { cheapLevel, cheapNow } from "@workspace/price/list"
import type { VarietySummary } from "@workspace/price/types"
import { findFood } from "@workspace/seasonal/data/foods"

import { TrackedLink } from "@/shared/analytics/tracked-link"
import { routes } from "@/shared/routes"

import { AddButton } from "../components/add-button"
import { CheapGrid, CheapSeen } from "./cheap-grid"

/** 처음 보여 줄 타일 수. 나머지는 "더 보기"로 펼친다 */
const FIRST = 6

const COPY = PRICE_COPY.home.cheap

/** 진하기 단계별 바탕과 글자. 3단계만 흰 글자(가운데 진하기에 흰 글자는 대비가 모자란다) */
const LEVEL = {
  1: {
    tile: "bg-verdict-cheap-wash",
    name: "text-ink",
    figure: "text-verdict-cheap-ink",
  },
  2: {
    tile: "bg-verdict-cheap-mid",
    name: "text-ink",
    figure: "text-verdict-cheap-ink",
  },
  3: { tile: "bg-verdict-cheap", name: "text-surface", figure: "text-surface" },
} as const

const isInSeason = (id: string, month: number) =>
  (findFood(id)?.months as readonly number[] | undefined)?.includes(month) ??
  false

/**
 * 시세 홈 "평소보다 싼 식재료"(price-home-cheap-now). 평소보다 싼 품종을 히트맵 타일로 보여 준다.
 * 제철 달은 서버 시계가 아니라 섹션 기준일의 달이다.
 */
export function CheapSection({
  varieties,
}: {
  varieties: readonly VarietySummary[]
}) {
  const { asOf, since, rows } = cheapNow(varieties, isInSeason)
  const month = asOf == null ? null : Number(asOf.slice(5, 7))
  const tiles = rows.map(({ variety, inSeason }, index) => (
    <CheapTile
      key={variety.id}
      variety={variety}
      position={index + 1}
      inSeasonMonth={inSeason ? month : null}
    />
  ))
  return (
    <CheapSeen itemCount={rows.length}>
      <section
        aria-labelledby="cheap-title"
        className="flex min-w-0 flex-col gap-2 rounded-2xl border border-hairline bg-surface/50 p-3 lg:p-5"
      >
        <div className="flex items-center">
          <h2 id="cheap-title" className="text-base font-semibold text-ink">
            {COPY.title}
          </h2>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`${COPY.title} 안내`}
                className="inline-flex size-11 items-center justify-center rounded-full text-caption hover:bg-mat hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Info aria-hidden size={16} strokeWidth={1.6} />
              </button>
            </PopoverTrigger>
            <PopoverContent
              aria-label={`${COPY.title} 안내`}
              align="start"
              collisionPadding={18}
              className="w-72 max-w-[calc(100vw-36px)]"
            >
              <h3 className="text-sm font-semibold text-ink">{COPY.title}</h3>
              <ul className="mt-3 flex flex-col gap-1.5 text-xs leading-relaxed text-caption">
                {COPY.info.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        </div>
        {asOf == null ? (
          <p className="py-6 text-center text-sm text-caption">{COPY.empty}</p>
        ) : (
          <>
            <p className="-mt-2 mb-1 text-[13px] leading-relaxed text-caption">
              {COPY.asOf(asOf, since ?? asOf)} · {COPY.legend}
            </p>
            <CheapGrid
              head={tiles.slice(0, FIRST)}
              rest={tiles.slice(FIRST)}
              restCount={Math.max(0, tiles.length - FIRST)}
            />
          </>
        )}
      </section>
    </CheapSeen>
  )
}

function CheapTile({
  variety,
  position,
  inSeasonMonth,
}: {
  variety: VarietySummary
  /** 섹션 안 순서, 1부터(price_cheap_click) */
  position: number
  inSeasonMonth: number | null
}) {
  const tone = LEVEL[cheapLevel(variety.verdict.pct)]
  return (
    <li className="relative">
      <TrackedLink
        href={routes.price.variety(variety.id)}
        eventName="price_cheap_click"
        eventParams={{ variety_id: variety.id, position }}
        aria-label={COPY.tileLabel({
          name: variety.name,
          inSeasonMonth,
          pct: variety.verdict.pct,
          price: variety.price,
        })}
        className={cn(
          "flex h-full min-h-30 flex-col justify-between gap-2 rounded-xl p-3 pe-12 no-underline outline-offset-2 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-ring",
          tone.tile
        )}
      >
        <span className="flex flex-col items-start gap-1">
          <span
            className={cn(
              "text-[15px] leading-snug font-semibold [overflow-wrap:anywhere] break-keep",
              tone.name
            )}
          >
            {variety.name}
          </span>
          {inSeasonMonth != null && (
            <span className="inline-flex h-5 items-center gap-0.5 rounded-full bg-pair-gold px-1.5 text-[11px] font-semibold text-pair-gold-foreground">
              <Leaf aria-hidden size={12} strokeWidth={2} />
              {COPY.inSeason(inSeasonMonth)}
            </span>
          )}
        </span>
        {variety.verdict.pct != null && (
          <span className="flex flex-col">
            <span
              className={cn(
                "font-number text-[28px] leading-none font-semibold tabular-nums",
                tone.figure
              )}
            >
              <span aria-hidden className="text-[0.7em]">
                ▼
              </span>
              {COPY.pctShort(variety.verdict.pct)}
            </span>
            <span className={cn("mt-1 text-xs tabular-nums", tone.figure)}>
              {won(variety.price)}원 · {variety.baseUnit}
            </span>
          </span>
        )}
      </TrackedLink>
      <span className="absolute end-1 top-1">
        <AddButton variety={variety} />
      </span>
    </li>
  )
}
