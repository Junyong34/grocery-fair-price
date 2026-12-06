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

import { CALCULATOR_TITLE_ID, CalculatorClient } from "./calculator-client"
import { ExampleButton } from "./example-button"
import { VarietyPicker, VarietyUnavailable } from "./variety-compare-section"

const COPY = PRICE_COPY.unitPrice

/**
 * 단위가격 계산기(/unit-price). 제목 · 계산기 · 정적 안내(예시 · 가격표시제 기준)는 시세 DB 없이 그린다.
 * 시세가 필요한 자리(품종 선택기, 시세 바로가기)만 <Suspense>로 나누고, 읽기에 실패하면 그 자리만 안내로 바꾼다(스펙 Q12).
 */
export function UnitPriceView() {
  return (
    <div className="price-page flex flex-col gap-4 pt-4 pb-10 lg:gap-6 lg:pt-8">
      <header className="flex flex-col gap-1.5">
        <h1
          id={CALCULATOR_TITLE_ID}
          className="font-heading text-[2rem] leading-[1.15] font-bold tracking-[-0.015em] text-ink lg:text-[2.5rem]"
        >
          {COPY.title}
        </h1>
        <p className="max-w-prose text-base leading-[1.5] text-pretty break-keep text-stone">
          {COPY.lead}
        </p>
      </header>
      <CalculatorClient
        varietyPicker={
          <Suspense fallback={<PickerSkeleton />}>
            <VarietyPickerLoader />
          </Suspense>
        }
      />
      <div className="mt-4 flex flex-col gap-8 border-t border-hairline pt-5 lg:mt-6 lg:gap-10 lg:pt-7">
        <Examples />
        <Guide />
        <Suspense fallback={null}>
          <FeaturedLinks />
        </Suspense>
      </div>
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
      role="status"
      className="flex min-h-28 items-center rounded-2xl border border-hairline bg-pair-light p-4 text-sm text-stone"
    >
      {COPY.variety.loading}
    </div>
  )
}

/** 자주 비교하는 예시: 계산식과 결과를 서버 HTML에 그대로 둔다(검색 · AI 답변이 읽는 본문). */
function Examples() {
  return (
    <section
      aria-labelledby="unit-price-examples"
      className="flex flex-col gap-2"
    >
      <h2
        id="unit-price-examples"
        className="font-heading text-[1.375rem] leading-[1.25] font-bold text-ink"
      >
        {COPY.examples.title}
      </h2>
      <ul className="divide-y divide-hairline">
        {COPY.examples.list.map((example) => {
          const results = example.items.map((item) => calcUnitPrice(item)!)
          const [a, b] = results
          const comparison = a && b ? compareItems(a, b) : null
          const titleId = `unit-price-example-${example.id}`
          return (
            <li
              key={example.id}
              className="grid items-start gap-x-5 gap-y-1 py-3.5 md:grid-cols-[minmax(9rem,0.7fr)_minmax(0,1.5fr)_auto] md:items-center"
            >
              <h3
                id={titleId}
                className="text-base leading-snug font-bold break-keep text-ink"
              >
                {example.title}
              </h3>
              <div className="flex flex-col gap-1">
                <ul className="flex flex-col gap-1">
                  {results.map((result, i) => {
                    const amount = formatAmount(result.input)
                    return (
                      <li
                        key={i}
                        className="text-sm leading-snug break-keep text-stone tabular-nums"
                      >
                        {results.length > 1 &&
                          `${COPY.item(i === 0 ? "a" : "b")}, `}
                        {COPY.examples.formula(
                          won(result.input.price),
                          result.input.packCount > 1 ? `(${amount})` : amount,
                          result.per.qty
                        )}{" "}
                        <strong className="font-semibold text-ink">
                          {COPY.result(
                            perLabel(result.per),
                            formatUnitPrice(result.raw)
                          )}
                        </strong>
                        {result.perPack != null &&
                          ` (${COPY.perPack(won(result.perPack))})`}
                      </li>
                    )
                  })}
                </ul>
                {comparison?.kind === "cheaper" && (
                  <p className="text-sm leading-snug font-semibold text-gold-deep">
                    {COPY.ab.cheaper(comparison.cheaper, comparison.savingPct)}
                  </p>
                )}
              </div>
              <ExampleButton items={example.items} descriptionId={titleId} />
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
        className="font-heading text-[1.375rem] leading-[1.25] font-bold text-ink"
      >
        {guide.title}
      </h2>
      <p className="max-w-prose text-base leading-[1.5] break-keep text-stone">
        {guide.lead}
      </p>
      <table className="w-full border-collapse text-[0.8125rem] leading-[1.4] text-ink">
        <thead className="bg-mat text-start text-stone">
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
      <p className="text-[0.8125rem] leading-[1.4] text-caption">
        {guide.source}
      </p>
      <p className="text-[0.8125rem] leading-[1.4] text-caption">
        {guide.toolNote}
      </p>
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
          className="font-heading text-[1.375rem] leading-[1.25] font-bold text-ink"
        >
          {COPY.featured}
        </h2>
        <ul className="flex flex-wrap gap-2">
          {featured.map((variety) => (
            <li key={variety.id}>
              <Link
                href={routes.price.variety(variety.id)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-[0.8125rem] leading-[1.4] font-semibold text-ink underline underline-offset-4 hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
