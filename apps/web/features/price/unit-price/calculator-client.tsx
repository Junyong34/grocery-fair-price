"use client"

import { Calculator, Plus } from "lucide-react"
import { useEffect, useMemo, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY, VERDICT_WORD } from "@workspace/price/copy"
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
  useCompareOpen,
  useSelectedVariety,
  useUnitPrice,
} from "./unit-price-store"
import { VarietyResultCard } from "./variety-compare-section"

const COPY = PRICE_COPY.unitPrice

/** 결과 요약을 보조 기술에 알리기 전 기다리는 시간. 치는 동안 숫자 한 자리마다 읽지 않게 한다(스펙 2.4 접근성). */
const ANNOUNCE_DELAY_MS = 800

/** 계산기의 고정 앵커. 정적 예시의 "계산기에 넣어보기"가 여기로 스크롤한다. */
export const CALCULATOR_ID = "unit-price-calculator"

/**
 * 단일 흐름 계산기(스펙 Q2 · 2.4). 왼쪽(모바일은 위) 입력: 상품 A, 품종 선택기(varietyPicker, 서버가 시세를 읽어 그린 자리), 상품 B.
 * 오른쪽(모바일은 입력 바로 아래) 결과: 단위가격 · A vs B · 시세 비교. 데스크톱은 결과가 따라 내려온다(sticky).
 * 모바일은 키보드가 결과를 가려도 보이게 헤더 바로 아래에 결과 한 줄을 붙여 둔다.
 */
export function CalculatorClient({
  varietyPicker,
}: {
  varietyPicker: React.ReactNode
}) {
  const compareOpen = useCompareOpen()
  useCalcAnalytics()
  return (
    <div id={CALCULATOR_ID} className="flex scroll-mt-20 flex-col gap-4">
      <SummaryBar />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-4">
          <ItemCard which="a" />
          {varietyPicker}
          {compareOpen ? (
            <ItemCard which="b" />
          ) : (
            <button
              type="button"
              onClick={() => openCompare(true)}
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl border border-ash bg-pair-light text-[15px] font-semibold text-pair-light-foreground hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[0.96]"
            >
              <Plus aria-hidden size={18} strokeWidth={2} absoluteStrokeWidth />
              {COPY.addCompare}
            </button>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-24">
          <UnitPriceResults />
          <VarietyResultCard />
        </div>
      </div>
    </div>
  )
}

/** 지금 결과를 한 줄로: "100g당 2,633원 · 보통", B를 열었으면 "B가 18% 더 저렴". 입력이 모자라면 null. */
function useSummaryLine(): string | null {
  const a = useUnitPrice("a")
  const comparison = useItemComparison()
  const variety = useSelectedVariety()
  if (comparison?.kind === "cheaper")
    return COPY.ab.short(comparison.cheaper, comparison.savingPct)
  if (comparison?.kind === "same") return COPY.ab.same
  if (comparison?.kind === "incomparable") return COPY.ab.incomparable
  if (!a) return null
  const line = COPY.result(perLabel(a.per), formatUnitPrice(a.raw))
  const verdict = variety ? compareWithVariety(a, variety).verdict : null
  return verdict ? `${line} · ${VERDICT_WORD[verdict.kind]}` : line
}

/** 모바일 상단 고정 요약 바. 화면 글자는 바로 바꾸고, 보조 기술에는 입력이 멈춘 뒤 한 번만 알린다. */
function SummaryBar() {
  const line = useSummaryLine()
  const announced = useDebounced(line, ANNOUNCE_DELAY_MS)
  return (
    <>
      <div
        aria-hidden
        className={cn(
          "sticky top-14 z-(--z-sticky) -mx-[18px] flex min-h-10 items-center gap-2 border-y border-hairline px-[18px] lg:hidden",
          line
            ? "bg-pair-muted font-number text-[17px] font-semibold text-pair-muted-foreground tabular-nums"
            : "bg-canvas text-[13px] text-caption"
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
