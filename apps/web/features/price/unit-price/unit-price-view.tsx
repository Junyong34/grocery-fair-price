import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"

import { PRICE_COPY } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import { pickByIds } from "@workspace/price/list"
import {
  calcUnitPrice,
  calculatorSearchIndex,
  compareItems,
  formatAmount,
  formatUnitPrice,
  perLabel,
} from "@workspace/price/unit-price"

import { getPriceSource } from "@/features/price/data/price-source"
import { routes } from "@/shared/routes"
import { SubHeader } from "@/shared/shell/sub-header"

import { CalculatorClient } from "./calculator-client"
import { ExampleButton } from "./example-button"
import { VarietyPicker, VarietyUnavailable } from "./variety-compare-section"

const COPY = PRICE_COPY.unitPrice

/**
 * 단위가격 계산기(/unit-price). 제목 · 계산기 · 정적 안내(예시 · 가격표시제 기준)는 시세 DB 없이 그린다.
 * 시세가 필요한 자리(품종 선택기, 시세 바로가기)만 <Suspense>로 나누고, 읽기에 실패하면 그 자리만 안내로 바꾼다(스펙 Q12).
 */
export function UnitPriceView() {
  return (
    <div className="price-page flex flex-col gap-8 pt-6 pb-10 lg:gap-10 lg:pt-8">
      <SubHeader title={COPY.title} fallbackHref={routes.home} />
      <header className="flex flex-col gap-2 lg:-mb-3">
        <h1 className="font-heading text-3xl leading-[1.25] font-bold tracking-[-0.015em] text-ink lg:text-4xl">
          {COPY.title}
        </h1>
        <p className="max-w-prose text-sm leading-relaxed text-pretty break-keep text-caption">
          {COPY.lead}
        </p>
        <p className="max-w-prose text-[13px] leading-relaxed break-keep text-stone">
          {COPY.inputHint}
        </p>
      </header>
      <CalculatorClient
        varietyPicker={
          <Suspense fallback={<PickerSkeleton />}>
            <VarietyPickerLoader />
          </Suspense>
        }
      />
      <Examples />
      <Guide />
      <Suspense fallback={null}>
        <FeaturedLinks />
      </Suspense>
    </div>
  )
}

async function VarietyPickerLoader() {
  try {
    const source = getPriceSource()
    const [varieties, index] = await Promise.all([
      source.listCalculatorVarieties(),
      source.searchIndex(),
    ])
    return (
      <VarietyPicker
        varieties={varieties}
        index={calculatorSearchIndex(varieties, index)}
      />
    )
  } catch (error) {
    console.error(
      "[unit-price] 계산기 품종을 읽지 못해 시세 비교를 뺍니다",
      error
    )
    return <VarietyUnavailable />
  }
}

function PickerSkeleton() {
  return (
    <div
      aria-hidden
      className="h-[132px] rounded-[29px] border border-hairline bg-pair-muted"
    />
  )
}

/** 자주 비교하는 예시: 계산식과 결과를 서버 HTML에 그대로 둔다(검색 · AI 답변이 읽는 본문). */
function Examples() {
  return (
    <section
      aria-labelledby="unit-price-examples"
      className="flex flex-col gap-4"
    >
      <h2
        id="unit-price-examples"
        className="font-heading text-xl font-bold text-ink"
      >
        {COPY.examples.title}
      </h2>
      <ul className="grid gap-3 lg:grid-cols-3">
        {COPY.examples.list.map((example) => {
          const results = example.items.map((item) => calcUnitPrice(item)!)
          const [a, b] = results
          const comparison = a && b ? compareItems(a, b) : null
          return (
            <li
              key={example.id}
              className="flex flex-col gap-3 rounded-3xl border border-hairline bg-pair-light p-4 text-pair-light-foreground lg:p-5"
            >
              <h3 className="font-heading text-lg leading-snug font-bold break-keep text-ink">
                {example.title}
              </h3>
              <ul className="flex flex-col gap-2 border-t border-hairline pt-3">
                {results.map((result, i) => (
                  <li
                    key={i}
                    className="text-[13px] leading-relaxed break-keep text-stone tabular-nums"
                  >
                    {results.length > 1 &&
                      `${COPY.item(i === 0 ? "a" : "b")}: `}
                    {COPY.examples.formula(
                      won(result.input.price),
                      formatAmount(result.input)
                    )}{" "}
                    <strong className="block font-number text-xl leading-snug font-semibold text-ink">
                      {COPY.result(
                        perLabel(result.per),
                        formatUnitPrice(result.raw)
                      )}
                    </strong>
                    {result.perPack != null &&
                      ` (${COPY.perPack(won(result.perPack))})`}
                  </li>
                ))}
              </ul>
              {comparison?.kind === "cheaper" && (
                <p className="text-sm font-semibold text-gold-deep">
                  {COPY.ab.cheaper(comparison.cheaper, comparison.savingPct)}
                </p>
              )}
              <div className="mt-auto pt-1">
                <ExampleButton items={example.items} />
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** 가격표시제의 단위가격 표시 기준과 이 도구의 표시 정책. */
function Guide() {
  const guide = COPY.guide
  return (
    <section aria-labelledby="unit-price-guide" className="flex flex-col gap-3">
      <h2
        id="unit-price-guide"
        className="font-heading text-xl font-bold text-ink"
      >
        {guide.title}
      </h2>
      <p className="max-w-prose text-sm leading-relaxed break-keep text-stone">
        {guide.lead}
      </p>
      <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-2xl border border-hairline bg-pair-light text-sm text-pair-light-foreground">
        <thead className="bg-mat text-left text-[13px] text-stone">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">
              {guide.columns.goods}
            </th>
            <th
              scope="col"
              className="w-px px-4 py-3 text-end font-semibold whitespace-nowrap"
            >
              {guide.columns.unit}
            </th>
          </tr>
        </thead>
        <tbody>
          {guide.rows.map((row) => (
            <tr key={row.goods}>
              <td className="border-t border-hairline px-4 py-3 break-keep text-ink">
                {row.goods}
              </td>
              <td className="border-t border-hairline px-4 py-3 text-end font-semibold whitespace-nowrap text-ink tabular-nums">
                {row.unit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs leading-relaxed text-caption">{guide.source}</p>
      <p className="text-xs leading-relaxed text-caption">{guide.toolNote}</p>
    </section>
  )
}

/** 자주 찾는 식재료 시세 바로가기: 자주 사는 품종 중 계산기 품종에 있는 것. 읽지 못하면 그리지 않는다. */
async function FeaturedLinks() {
  try {
    const source = getPriceSource()
    const [varieties, featuredIds] = await Promise.all([
      source.listCalculatorVarieties(),
      source.featuredIds(),
    ])
    const featured = pickByIds(varieties, featuredIds)
    if (!featured.length) return null
    return (
      <nav
        aria-labelledby="unit-price-featured"
        className="flex flex-col gap-3"
      >
        <h2
          id="unit-price-featured"
          className="font-heading text-xl font-bold text-ink"
        >
          {COPY.featured}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {featured.map((variety) => (
            <li key={variety.id}>
              <Link
                href={routes.price.variety(variety.id)}
                className="inline-flex min-h-11 items-center gap-0.5 rounded-full border border-silver bg-pair-light ps-4 pe-3.5 text-sm font-semibold text-ink no-underline hover:border-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {PRICE_COPY.unitPrice.variety.link(variety.name)}
                <ChevronRight
                  aria-hidden
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="text-stone rtl:rotate-180"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    )
  } catch (error) {
    console.error("[unit-price] 시세 바로가기를 읽지 못해 뺍니다", error)
    return null
  }
}
