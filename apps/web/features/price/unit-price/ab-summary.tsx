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

import { useCompareOpen, useUnitPrice, type ItemKey } from "./unit-price-store"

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
export function UnitPriceResults() {
  const a = useUnitPrice("a")
  const b = useUnitPrice("b")
  const compareOpen = useCompareOpen()
  const comparison = useItemComparison()
  const cheaper = comparison?.kind === "cheaper" ? comparison.cheaper : null
  return (
    <section
      aria-label={COPY.resultsLabel}
      className={cn(
        "flex flex-col gap-3 rounded-3xl border p-4 lg:p-5",
        a || b
          ? "border-transparent bg-pair-light text-pair-light-foreground shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-ink)_6%,transparent),0_1px_2px_-1px_color-mix(in_oklab,var(--color-ink)_6%,transparent),0_2px_4px_color-mix(in_oklab,var(--color-ink)_4%,transparent)]"
          : "border-hairline bg-pair-muted text-pair-muted-foreground"
      )}
    >
      <h2 className="font-heading text-lg font-bold">{COPY.resultsLabel}</h2>
      <ItemResult
        which="a"
        result={a}
        labeled={compareOpen}
        cheaper={cheaper === "a"}
      />
      {compareOpen && (
        <>
          <hr className="border-hairline" />
          <ItemResult which="b" result={b} labeled cheaper={cheaper === "b"} />
          {comparison && <ComparisonLine comparison={comparison} />}
        </>
      )}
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
    <div className="flex flex-col gap-1">
      {labeled && (
        <p className="flex items-center gap-2 text-[13px] font-semibold text-stone">
          {COPY.item(which)}
          {cheaper && (
            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-espresso">
              {COPY.ab.badge}
            </span>
          )}
        </p>
      )}
      {result ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-1.5 text-ink">
            <span className="text-[15px] font-medium text-stone">
              {COPY.per(perLabel(result.per))}
            </span>
            <span className="inline-flex min-w-0 items-baseline gap-0.5">
              <span className="min-w-0 font-number text-4xl leading-none font-semibold [overflow-wrap:anywhere] tabular-nums">
                {formatUnitPrice(result.raw)}
              </span>
              <span className="shrink-0 text-base">{COPY.won}</span>
            </span>
          </p>
          <p className="text-[13px] [overflow-wrap:anywhere] text-caption tabular-nums">
            {COPY.paid(won(result.input.price), formatAmount(result.input))}
            {result.perPack != null &&
              ` · ${COPY.perPack(won(result.perPack))}`}
          </p>
        </>
      ) : (
        <p className="text-sm leading-relaxed text-stone">{COPY.empty}</p>
      )}
    </div>
  )
}

function ComparisonLine({ comparison }: { comparison: ItemComparison }) {
  const text =
    comparison.kind === "incomparable"
      ? COPY.ab.incomparable
      : comparison.kind === "same"
        ? COPY.ab.same
        : COPY.ab.cheaper(comparison.cheaper, comparison.savingPct)
  return (
    <div className="border-t border-hairline pt-3">
      <p
        className={cn(
          "text-[15px] font-semibold",
          comparison.kind === "cheaper" && "text-gold-deep"
        )}
      >
        {text}
      </p>
      {comparison.kind === "same" && comparison.rawDiff > 0 && (
        <p className="mt-0.5 text-xs text-caption tabular-nums">
          {COPY.ab.sameDetail(comparison.rawDiff.toFixed(1))}
        </p>
      )}
    </div>
  )
}
