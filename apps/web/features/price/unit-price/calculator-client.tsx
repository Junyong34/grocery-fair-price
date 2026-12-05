"use client"

import { Plus } from "lucide-react"
import { useEffect, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY, VERDICT_WORD } from "@workspace/price/copy"
import {
  compareWithVariety,
  formatUnitPrice,
  perLabel,
} from "@workspace/price/unit-price"

import { UnitPriceResults, useItemComparison } from "./ab-summary"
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
              className="inline-flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-silver text-[15px] font-semibold text-stone hover:border-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Plus aria-hidden size={18} />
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
          "sticky top-14 z-(--z-sticky) -mx-[18px] flex h-11 items-center border-b border-hairline bg-canvas/94 px-[18px] backdrop-blur-md lg:hidden",
          line
            ? "font-number text-[17px] font-semibold text-ink tabular-nums"
            : "text-sm text-caption"
        )}
      >
        <span className="truncate">{line ?? COPY.empty}</span>
      </div>
      <p role="status" className="sr-only">
        {announced ?? ""}
      </p>
    </>
  )
}

function useDebounced<T>(value: T, delay: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return settled
}
