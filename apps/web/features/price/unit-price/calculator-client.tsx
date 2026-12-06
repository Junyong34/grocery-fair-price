"use client"

import { ChevronDown, Minus, Plus, RotateCcw, Store } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { flushSync } from "react-dom"

import { PRICE_COPY } from "@workspace/price/copy"
import {
  compareItems,
  compareWithVariety,
  formatUnitPrice,
  perLabel,
  type ItemComparison,
} from "@workspace/price/unit-price"

import { track } from "@/shared/analytics/track"
import { routes } from "@/shared/routes"
import { SubHeader } from "@/shared/shell/sub-header"

import { UnitPriceResults } from "./ab-summary"
import {
  calcEventsToSend,
  NOTHING_SENT,
  type CalcSnapshot,
} from "./calc-events"
import { ItemCard } from "./item-card"
import {
  openCompare,
  openMarket,
  priceInputId,
  resetCalculation,
  undoReset,
  useCanReset,
  useCanUndoReset,
  useCompareOpen,
  useMarketOpen,
  useSelectedVariety,
  useUnitPrice,
} from "./unit-price-store"
import { VarietyResultCard } from "./variety-compare-section"

const COPY = PRICE_COPY.unitPrice

/** 치는 동안 숫자 한 자리마다 읽지 않게 한다(스펙 2.4 접근성). */
const ANNOUNCE_DELAY_MS = 800

export const CALCULATOR_TITLE_ID = "unit-price-title"

/** 모바일은 입력 바로 다음에 결과를 보여 준다. 넓은 화면에서는 오른쪽에 결과를 고정한다. */
export function CalculatorClient({
  varietyPicker,
}: {
  varietyPicker: React.ReactNode
}) {
  const a = useUnitPrice("a")
  const b = useUnitPrice("b")
  const comparison = a && b ? compareItems(a, b) : null
  const variety = useSelectedVariety()
  const compareOpen = useCompareOpen()
  const marketOpen = useMarketOpen()
  const marketComparison =
    marketOpen && a && variety ? compareWithVariety(a, variety) : null
  const single = a ?? b
  let main = null
  if (comparison) {
    main = comparisonSummary(comparison)
  } else if (single) {
    const unitPrice = COPY.result(
      perLabel(single.per),
      formatUnitPrice(single.raw)
    )
    main = compareOpen ? `${COPY.item(a ? "a" : "b")} ${unitPrice}` : unitPrice
  }
  const verdict = marketComparison?.verdict
  const line =
    main && verdict
      ? COPY.conclusion(main, COPY.variety.shortVerdict[verdict.kind])
      : main
  useCalcAnalytics({
    itemCount: a && b ? 2 : single ? 1 : null,
    variety:
      variety && marketComparison
        ? { id: variety.id, result: marketComparison.result }
        : null,
  })

  return (
    <>
      <SubHeader
        title={
          line ? (
            <span
              aria-hidden
              className="font-sans text-base font-semibold text-gold-deep tabular-nums"
            >
              {line}
            </span>
          ) : (
            COPY.title
          )
        }
        fallbackHref={routes.home}
        revealAfter={line ? undefined : CALCULATOR_TITLE_ID}
      />
      <ResultStatus line={line} />
      <div
        id="unit-price-calculator"
        className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-5"
      >
        <div className="flex min-w-0 flex-col gap-2.5">
          <ItemCard
            which="a"
            headingAction={<ResetButton />}
            footerAction={<CompareToggle expanded={compareOpen} />}
          />
          <div id="unit-price-compare" hidden={!compareOpen}>
            {compareOpen && <ItemCard which="b" />}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <UnitPriceResults
            a={a}
            b={b}
            compareOpen={compareOpen}
            comparison={comparison}
          />
          {variety && marketOpen && (
            <VarietyResultCard
              variety={variety}
              item={a}
              comparison={marketComparison}
            />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-2.5 lg:col-start-1">
          <button
            type="button"
            aria-expanded={marketOpen}
            aria-controls="unit-price-market"
            onClick={() => {
              openMarket(!marketOpen)
              if (!marketOpen) {
                requestAnimationFrame(() => {
                  const panel = document.getElementById("unit-price-market")
                  panel
                    ?.querySelector<HTMLElement>('[role="combobox"], button')
                    ?.focus()
                })
              }
            }}
            className="group flex min-h-11 items-center gap-2.5 rounded-xl border border-ash bg-pair-light px-3.5 py-2 text-start text-sm leading-snug font-semibold whitespace-nowrap text-ink hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:bg-mat"
          >
            <Store
              aria-hidden
              size={17}
              strokeWidth={2}
              absoluteStrokeWidth
              className="shrink-0 text-stone"
            />
            {marketOpen ? COPY.variety.close : COPY.variety.action}
            <ChevronDown
              aria-hidden
              size={16}
              strokeWidth={2}
              absoluteStrokeWidth
              className="ms-auto shrink-0 text-stone group-aria-expanded:rotate-180"
            />
          </button>
          <div id="unit-price-market" hidden={!marketOpen}>
            {marketOpen && varietyPicker}
          </div>
        </div>
      </div>
    </>
  )
}

function comparisonSummary(result: ItemComparison) {
  switch (result.kind) {
    case "cheaper":
      return COPY.ab.short(result.cheaper, result.savingPct)
    case "same":
      return COPY.ab.sameShort
    case "incomparable":
      return COPY.ab.incomparableShort
  }
}

function CompareToggle({ expanded }: { expanded: boolean }) {
  const Icon = expanded ? Minus : Plus
  return (
    <button
      type="button"
      aria-controls="unit-price-compare"
      aria-expanded={expanded}
      onClick={() => {
        if (expanded) {
          openCompare(false)
          return
        }
        // 상품 B를 그린 뒤 같은 클릭에서 가격 입력칸에 포커스를 준다.
        flushSync(() => openCompare(true))
        document.getElementById(priceInputId("b"))?.focus()
      }}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-ink bg-pair-ink px-3 py-2 text-sm leading-snug font-semibold whitespace-nowrap text-pair-ink-foreground hover:bg-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:border-ash aria-expanded:bg-pair-light aria-expanded:text-ink aria-expanded:hover:bg-mat"
    >
      <Icon aria-hidden size={16} strokeWidth={2} absoluteStrokeWidth />
      {expanded ? COPY.removeCompare : COPY.addCompare}
    </button>
  )
}

function ResetButton() {
  const canReset = useCanReset()
  const canUndo = useCanUndoReset()
  if (!canReset && !canUndo) return null

  return (
    <button
      type="button"
      onClick={canUndo ? undoReset : resetCalculation}
      className="-my-1 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold whitespace-nowrap text-stone hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <RotateCcw aria-hidden size={15} strokeWidth={2} absoluteStrokeWidth />
      {canUndo ? COPY.undoReset : COPY.reset}
    </button>
  )
}

/** 모바일 헤더의 요약은 즉시, 보조 기술에는 입력이 멈춘 뒤 한 번만 알린다. */
function ResultStatus({ line }: { line: string | null }) {
  const announced = useDebounced(line, ANNOUNCE_DELAY_MS)
  return (
    <p role="status" className="sr-only">
      {announced ?? ""}
    </p>
  )
}

/** 이 페이지에서 마지막으로 보낸 계산기 이벤트. 새로 고치면 처음부터 센다. */
let sent = NOTHING_SENT

/** 입력이 멈춘 뒤 계산기 이벤트를 보낸다(스펙 2.5). 원시 가격 · 용량은 보내지 않는다. */
function useCalcAnalytics({ itemCount, variety }: CalcSnapshot) {
  const varietyId = variety?.id
  const result = variety?.result
  const current = useMemo<CalcSnapshot>(
    () => ({
      itemCount,
      variety: varietyId && result ? { id: varietyId, result } : null,
    }),
    [itemCount, varietyId, result]
  )
  const snapshot = useDebounced(current, ANNOUNCE_DELAY_MS)
  useEffect(() => {
    const next = calcEventsToSend(snapshot, sent)
    sent = next.sent
    for (const event of next.events) {
      if (event[0] === "unit_price_calc") track(event[0], event[1])
      else track(event[0], event[1])
    }
  }, [snapshot])
}

function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return settled
}
