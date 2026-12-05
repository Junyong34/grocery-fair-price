"use client"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import {
  compareItems,
  formatAmount,
  formatUnitPrice,
  perLabel,
  type ItemComparison,
  type UnitPrice,
} from "@workspace/price/unit-price"

import {
  resetCalculation,
  undoReset,
  useCanReset,
  useCanUndoReset,
  useCompareOpen,
  useUnitPrice,
  type ItemKey,
} from "./unit-price-store"

const COPY = PRICE_COPY.unitPrice

/** A · B 둘 다 계산됐을 때의 비교. 하나라도 없으면 null. */
export function useItemComparison(): ItemComparison | null {
  const a = useUnitPrice("a")
  const b = useUnitPrice("b")
  return a && b ? compareItems(a, b) : null
}

/**
 * 계산 결과: 상품 A(B를 열었으면 B도)의 단위가격과 A vs B 요약(스펙 2.3).
 * "더 저렴" 배지는 평소가 판정 색(verdict-*)과 섞이지 않게 골드 톤을 쓴다.
 */
export function UnitPriceResults({
  comparison,
  comparisonText,
  market,
}: {
  comparison: ItemComparison | null
  comparisonText: string | null
  market: string | null
}) {
  const a = useUnitPrice("a")
  const b = useUnitPrice("b")
  const compareOpen = useCompareOpen()
  const canReset = useCanReset()
  const canUndo = useCanUndoReset()
  const cheaper = comparison?.kind === "cheaper" ? comparison.cheaper : null
  const conclusion =
    comparisonText && market
      ? COPY.conclusion(comparisonText, market)
      : (comparisonText ?? market)

  return (
    <section
      aria-label={COPY.resultsLabel}
      className="@container flex flex-col gap-4 rounded-3xl border border-hairline bg-pair-gold p-4 text-pair-gold-foreground lg:min-h-72 lg:gap-5 lg:p-5"
    >
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
        <h2 className="font-heading text-[1.375rem] leading-[1.25] font-bold">
          {COPY.resultsLabel}
        </h2>
        {(canReset || canUndo) && (
          <button
            type="button"
            onClick={canUndo ? undoReset : resetCalculation}
            className="min-h-11 rounded-lg px-2 text-[0.8125rem] leading-[1.4] font-semibold underline underline-offset-4 hover:bg-pair-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {canUndo ? COPY.undoReset : COPY.reset}
          </button>
        )}
      </div>
      {conclusion && (
        <div>
          <p className="text-base leading-[1.5] font-bold break-keep">
            {conclusion}
          </p>
          {comparison?.kind === "same" && comparison.rawDiff > 0 && (
            <p className="text-[0.8125rem] leading-[1.4] text-stone tabular-nums">
              {COPY.ab.sameDetail(comparison.rawDiff.toFixed(1))}
            </p>
          )}
        </div>
      )}
      <div
        className={cn(
          "grid min-w-0 gap-3 lg:gap-4",
          compareOpen && "@min-[18rem]:grid-cols-2"
        )}
      >
        <ItemResult
          which="a"
          result={a}
          labeled={compareOpen}
          cheaper={cheaper === "a"}
        />
        {compareOpen && (
          <div className="min-w-0 border-t border-hairline pt-3 @min-[18rem]:border-s @min-[18rem]:border-t-0 @min-[18rem]:ps-3 @min-[18rem]:pt-0 lg:@min-[18rem]:ps-4">
            <ItemResult
              which="b"
              result={b}
              labeled
              cheaper={cheaper === "b"}
            />
          </div>
        )}
      </div>
    </section>
  )
}

function ItemResult({
  which,
  result,
  labeled,
  cheaper,
}: {
  which: ItemKey
  result: UnitPrice | null
  labeled: boolean
  cheaper: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {labeled && (
        <p className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] leading-[1.4] font-semibold text-stone">
          {COPY.item(which)}
          {cheaper && (
            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[0.8125rem] leading-[1.4] font-semibold text-espresso">
              {COPY.ab.badge}
            </span>
          )}
        </p>
      )}
      {result ? (
        <>
          <p className="flex min-w-0 flex-col gap-0.5">
            <span className="text-base leading-[1.5] font-medium">
              {COPY.per(perLabel(result.per))}
            </span>
            <span className="flex min-w-0 items-baseline gap-1">
              <bdi className="min-w-0 font-number text-4xl leading-[1.1] font-semibold [overflow-wrap:anywhere] tabular-nums lg:text-[2.5rem]">
                {formatUnitPrice(result.raw)}
              </bdi>
              <span className="shrink-0 text-base leading-[1.5]">
                {COPY.won}
              </span>
            </span>
          </p>
          <p className="text-[0.8125rem] leading-[1.4] [overflow-wrap:anywhere] text-stone tabular-nums">
            {COPY.paid(won(result.input.price), formatAmount(result.input))}
            {result.perPack != null &&
              ` · ${COPY.perPack(won(result.perPack))}`}
          </p>
        </>
      ) : (
        <>
          <span
            aria-hidden
            className="font-number text-4xl leading-[1.1] lg:text-[2.5rem]"
          >
            —
          </span>
          <p className="text-base leading-[1.5] break-keep text-stone">
            {COPY.empty}
          </p>
        </>
      )}
    </div>
  )
}
