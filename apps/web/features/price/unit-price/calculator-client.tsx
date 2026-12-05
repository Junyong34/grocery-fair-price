"use client"

import { Calculator, ChevronDown } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY } from "@workspace/price/copy"
import {
  compareWithVariety,
  formatUnitPrice,
  perLabel,
} from "@workspace/price/unit-price"

import { track } from "@/shared/analytics/track"

import { UnitPriceResults, useItemComparison } from "./ab-summary"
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
  useCompareOpen,
  useMarketOpen,
  useSelectedVariety,
  useUnitPrice,
} from "./unit-price-store"
import { VarietyResultCard } from "./variety-compare-section"

const COPY = PRICE_COPY.unitPrice

/** 결과 요약을 보조 기술에 알리기 전 기다리는 시간. 치는 동안 숫자 한 자리마다 읽지 않게 한다(스펙 2.4 접근성). */
const ANNOUNCE_DELAY_MS = 800

/** 계산기의 고정 앵커. 정적 예시의 "계산기에 넣어보기"가 여기로 스크롤한다. */
export const CALCULATOR_ID = "unit-price-calculator"

/** 모바일은 상품 A → 결과 → 추가 비교 순서. 넓은 화면에서는 결과가 오른쪽에서 따라 내려온다. */
export function CalculatorClient({
  varietyPicker,
}: {
  varietyPicker: React.ReactNode
}) {
  const a = useUnitPrice("a")
  const comparison = useItemComparison()
  const variety = useSelectedVariety()
  const compareOpen = useCompareOpen()
  const marketOpen = useMarketOpen()
  const verdict = a && variety ? compareWithVariety(a, variety).verdict : null
  const market = verdict ? COPY.variety.shortVerdict[verdict.kind] : null
  const comparisonText =
    comparison?.kind === "cheaper"
      ? COPY.ab.short(comparison.cheaper, comparison.savingPct)
      : comparison?.kind === "same"
        ? COPY.ab.same
        : comparison
          ? COPY.ab.incomparable
          : null
  const shortComparison =
    comparison?.kind === "same"
      ? COPY.ab.sameShort
      : comparison?.kind === "incomparable"
        ? COPY.ab.incomparableShort
        : comparisonText
  const main =
    shortComparison ??
    (a ? COPY.result(perLabel(a.per), formatUnitPrice(a.raw)) : null)
  const line = main && market ? COPY.conclusion(main, market) : main
  useCalcAnalytics()

  return (
    <div
      id={CALCULATOR_ID}
      className="flex scroll-mt-14 flex-col gap-3 lg:scroll-mt-24"
    >
      <SummaryBar line={line} />
      <div className="grid gap-4 lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-6">
        <ItemCard which="a" />
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <UnitPriceResults
            comparison={comparison}
            comparisonText={comparisonText}
            market={market}
          />
          <VarietyResultCard />
        </div>
        {(a || compareOpen || marketOpen || variety) && (
          <div className="flex min-w-0 flex-col lg:col-start-1">
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <CompareButton
                expanded={compareOpen}
                controls="unit-price-compare"
                onClick={() => {
                  openCompare(!compareOpen)
                  if (!compareOpen) {
                    requestAnimationFrame(() =>
                      document.getElementById(priceInputId("b"))?.focus()
                    )
                  }
                }}
              >
                {COPY.addCompare}
              </CompareButton>
              <CompareButton
                expanded={marketOpen}
                controls="unit-price-market"
                onClick={() => {
                  openMarket(!marketOpen)
                  if (!marketOpen) {
                    requestAnimationFrame(() => {
                      const panel = document.getElementById("unit-price-market")
                      const control = panel?.querySelector<HTMLElement>(
                        '[role="combobox"], button'
                      )
                      control?.focus()
                    })
                  }
                }}
              >
                {COPY.variety.action}
              </CompareButton>
            </div>
            <div id="unit-price-compare" hidden={!compareOpen} className="mt-3">
              {compareOpen && <ItemCard which="b" />}
            </div>
            <div id="unit-price-market" hidden={!marketOpen} className="mt-3">
              {marketOpen && varietyPicker}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function CompareButton({
  expanded,
  controls,
  onClick,
  children,
}: {
  expanded: boolean
  controls: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={controls}
      id={`${controls}-toggle`}
      onClick={onClick}
      className="flex min-h-11 items-center justify-between gap-1 rounded-xl border border-ash bg-pair-light px-3 py-2 text-start text-[0.8125rem] leading-[1.4] font-semibold break-keep text-pair-light-foreground hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-expanded:bg-mat"
    >
      {children}
      <ChevronDown
        aria-hidden
        size={16}
        absoluteStrokeWidth
        className={cn("shrink-0", expanded && "rotate-180")}
      />
    </button>
  )
}

/** 보이는 요약은 즉시, 보조 기술에는 입력이 멈춘 뒤 한 번만 알린다. */
function SummaryBar({ line }: { line: string | null }) {
  const announced = useDebounced(line, ANNOUNCE_DELAY_MS)
  return (
    <>
      <div
        aria-hidden
        className={cn(
          "sticky top-14 z-(--z-sticky) -mx-[18px] flex min-h-10 items-center gap-2 border-b border-hairline px-[18px] lg:hidden",
          line
            ? "bg-pair-gold text-base leading-[1.5] font-semibold text-pair-gold-foreground tabular-nums"
            : "bg-canvas text-[0.8125rem] leading-[1.4] text-caption"
        )}
      >
        <Calculator
          aria-hidden
          size={16}
          strokeWidth={line ? 2 : 1.5}
          absoluteStrokeWidth
          className="shrink-0"
        />
        <span className="truncate">{line ?? COPY.resultsLabel}</span>
        {!line && <span className="ms-auto">—</span>}
      </div>
      <p role="status" className="sr-only">
        {announced ?? ""}
      </p>
    </>
  )
}

/** 이 페이지에서 마지막으로 보낸 계산기 이벤트. 새로 고치면 처음부터 센다 */
let sent = NOTHING_SENT

/** 입력이 멈춘 뒤 계산기 이벤트를 보낸다(스펙 2.5). 원시 가격 · 용량은 보내지 않는다. */
function useCalcAnalytics() {
  const a = useUnitPrice("a")
  const b = useUnitPrice("b")
  const variety = useSelectedVariety()
  const itemCount = a && b ? 2 : a ? 1 : null
  const result = a && variety ? compareWithVariety(a, variety).result : null
  const current = useMemo<CalcSnapshot>(
    () => ({
      itemCount,
      variety: variety && result ? { id: variety.id, result } : null,
    }),
    [itemCount, variety, result]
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
