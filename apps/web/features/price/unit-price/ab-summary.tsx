import { PRICE_COPY } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import {
  formatAmount,
  formatUnitPrice,
  perLabel,
  type ItemComparison,
  type UnitPrice,
} from "@workspace/price/unit-price"
import { cn } from "@workspace/ui/lib/utils"

const COPY = PRICE_COPY.unitPrice

export const RESULTS_ID = "unit-price-results"

/** 상품별 단위가격 아래에 두 상품을 견준 결론을 보여 준다. */
export function UnitPriceResults({
  a,
  b,
  compareOpen,
  comparison,
}: {
  a: UnitPrice | null
  b: UnitPrice | null
  compareOpen: boolean
  comparison: ItemComparison | null
}) {
  const conclusion = comparison && comparisonConclusion(comparison)
  const titleId = `${RESULTS_ID}-title`

  return (
    <section
      id={RESULTS_ID}
      aria-labelledby={titleId}
      tabIndex={-1}
      className="@container flex scroll-mt-20 flex-col gap-3 rounded-2xl border border-gold-pale/75 bg-pair-gold p-4 text-pair-gold-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:min-h-48 lg:scroll-mt-24 lg:gap-4 lg:p-6"
    >
      <h2
        id={titleId}
        className="font-heading text-[1.375rem] leading-tight font-bold"
      >
        {COPY.resultsLabel}
      </h2>
      <div
        className={cn(
          "grid min-w-0 gap-3 border-t border-gold-pale/75 pt-3 lg:gap-4",
          compareOpen && "@min-[16rem]:grid-cols-2"
        )}
      >
        <ItemResult
          label={compareOpen ? COPY.item("a") : undefined}
          result={a}
        />
        {compareOpen && (
          <div className="min-w-0 border-t border-gold-pale/75 pt-3 @min-[16rem]:border-s @min-[16rem]:border-t-0 @min-[16rem]:ps-3 @min-[16rem]:pt-0 lg:@min-[16rem]:ps-4">
            <ItemResult label={COPY.item("b")} result={b} />
          </div>
        )}
      </div>
      {conclusion && (
        <div className="border-t border-gold-pale/75 pt-3">
          <p className="text-base leading-snug font-bold break-keep">
            {conclusion}
          </p>
          {comparison?.kind === "same" && comparison.rawDiff > 0 && (
            <p className="mt-1 text-sm leading-snug text-stone tabular-nums">
              {COPY.ab.sameDetail(comparison.rawDiff.toFixed(1))}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

function comparisonConclusion(result: ItemComparison) {
  switch (result.kind) {
    case "cheaper":
      return COPY.ab.cheaper(result.cheaper, result.savingPct)
    case "same":
      return COPY.ab.same
    case "incomparable":
      return COPY.ab.incomparable
  }
}

function ItemResult({
  label,
  result,
}: {
  label?: string
  result: UnitPrice | null
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      {label && (
        <p className="text-sm leading-snug font-bold text-ink">{label}</p>
      )}
      {result ? (
        <>
          <p
            className={cn(
              "flex min-w-0 gap-x-2",
              label ? "flex-col" : "flex-wrap items-baseline"
            )}
          >
            <span className="text-sm leading-snug font-medium lg:text-base">
              {COPY.per(perLabel(result.per))}
            </span>
            <span className="flex min-w-0 items-baseline gap-0.5">
              <bdi
                className={cn(
                  "min-w-0 font-number leading-[1.1] font-semibold [overflow-wrap:anywhere] tabular-nums",
                  label
                    ? "text-[1.75rem] lg:text-4xl"
                    : "text-[2.5rem] lg:text-5xl"
                )}
              >
                {formatUnitPrice(result.raw)}
              </bdi>
              <span className="shrink-0 text-base leading-snug">
                {COPY.won}
              </span>
            </span>
          </p>
          <p className="text-sm leading-snug [overflow-wrap:anywhere] text-stone tabular-nums">
            {COPY.paid(won(result.input.price), formatAmount(result.input))}
            {result.perPack != null &&
              ` · ${COPY.perPack(won(result.perPack))}`}
          </p>
        </>
      ) : (
        <p className="text-sm leading-snug break-keep text-stone">
          {label ? COPY.emptyCompare : COPY.empty}
        </p>
      )}
    </div>
  )
}
