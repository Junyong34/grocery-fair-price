"use client"

import { ChevronRight, Search, TriangleAlert } from "lucide-react"
import { useEffect, useId, useMemo, useRef, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY, verdictChip, verdictDiff } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import { pickByIds } from "@workspace/price/list"
import { searchVarieties } from "@workspace/price/search"
import type { CalculatorVariety, SearchIndex } from "@workspace/price/types"
import {
  formatUnitPrice,
  perLabel,
  UNITS,
  varietyUnitLabel,
  type VarietyComparison,
  type UnitPrice,
} from "@workspace/price/unit-price"
import { explainVerdict } from "@workspace/price/verdict-copy"

import { TrackedLink } from "@/shared/analytics/tracked-link"
import { routes } from "@/shared/routes"

import { VERDICT_TONE } from "../components/verdict-tone"
import {
  changeUnit,
  selectVariety,
  useSelectedVariety,
} from "./unit-price-store"

const COPY = PRICE_COPY.unitPrice.variety
/** 선택기에 보이는 후보 수 */
const MAX_OPTIONS = 8

const lineOf = (variety: CalculatorVariety) =>
  COPY.line(variety.name, variety.spec, varietyUnitLabel(variety))

/**
 * 시세와 견줄 식재료 고르기(스펙 2.2). 검색은 P2와 같은 searchVarieties(이름 · 초성 · 별칭)로 하고, 후보는 검증된 계산기 품종뿐이다.
 * 콤보박스: ↑↓로 고르고 Enter로 정하고 Esc로 닫는다. 한글 조합 중(isComposing)에는 키를 가로채지 않는다.
 */
export function VarietyPicker({
  varieties,
  index,
}: {
  varieties: readonly CalculatorVariety[]
  index: SearchIndex
}) {
  const selected = useSelectedVariety()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const pickedHere = useRef(false)
  const changeRef = useRef<HTMLButtonElement>(null)
  const listId = `${id}-list`
  // "다른 식재료"를 누르면 그 버튼이 사라지므로 새로 그린 입력칸으로 포커스를 옮긴다
  const refocus = useRef(false)
  useEffect(() => {
    if (selected == null && refocus.current) {
      refocus.current = false
      inputRef.current?.focus()
    }
    if (selected && pickedHere.current) {
      pickedHere.current = false
      // 모바일에서는 선택기 위에 답이 생긴다. 키보드를 닫고 그 자리로 포커스를 옮긴다.
      if (window.matchMedia("(width < 64rem)").matches) {
        document.getElementById("unit-price-market-result")?.focus()
      } else {
        changeRef.current?.focus({ preventScroll: true })
      }
    }
  }, [selected])

  const options = useMemo(() => {
    const result = searchVarieties(index, query)
    return "ids" in result
      ? pickByIds(varieties, result.ids).slice(0, MAX_OPTIONS)
      : []
  }, [index, query, varieties])
  const searching = open && query.trim() !== ""
  const expanded = searching && options.length > 0

  const pick = (variety: CalculatorVariety) => {
    pickedHere.current = true
    selectVariety(variety)
    setQuery("")
    setOpen(false)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // 한글 조합 중 Enter · 화살표는 조합을 끝내는 키다. 가로채면 마지막 글자가 두 번 들어가거나 빠진다.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      setOpen(true)
      if (options.length)
        setActive(
          (i) =>
            (i + (event.key === "ArrowDown" ? 1 : options.length - 1)) %
            options.length
        )
    } else if (event.key === "Enter") {
      const option = options[active]
      if (expanded && option) {
        event.preventDefault()
        pick(option)
      }
    } else if (event.key === "Escape") {
      if (searching) setOpen(false)
      else setQuery("")
    }
  }

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-2.5 rounded-2xl border border-hairline bg-pair-light p-4 lg:p-5"
    >
      <div className="flex flex-col gap-0.5">
        <h2
          id={`${id}-title`}
          className="font-heading text-lg leading-[1.3] font-bold text-ink"
        >
          {COPY.title}
        </h2>
        {!selected && (
          <p className="text-sm leading-snug break-keep text-caption">
            {COPY.note}
          </p>
        )}
      </div>
      {selected ? (
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="min-w-0 text-base leading-[1.5] font-semibold break-keep text-ink">
            {lineOf(selected)}
          </p>
          <button
            ref={changeRef}
            type="button"
            onClick={() => {
              refocus.current = true
              selectVariety(null)
            }}
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-[0.8125rem] leading-[1.4] font-semibold text-ink underline underline-offset-4 hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {COPY.change}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex h-12 items-center gap-2 rounded-xl border border-ash bg-surface px-3.5 focus-within:border-gold focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring">
            <Search
              aria-hidden
              size={18}
              strokeWidth={1.5}
              absoluteStrokeWidth
              className="shrink-0 text-stone"
            />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-label={COPY.searchLabel}
              aria-expanded={expanded}
              aria-controls={expanded ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={
                expanded && options[active]
                  ? `${listId}-${options[active].id}`
                  : undefined
              }
              autoComplete="off"
              enterKeyHint="search"
              placeholder={COPY.placeholder}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
              onBlur={() => setOpen(false)}
              onKeyDown={onKeyDown}
              className="h-full min-w-0 flex-1 scroll-mt-20 bg-transparent text-base leading-[1.5] text-ink outline-none placeholder:text-caption"
            />
          </div>
          {expanded && (
            <ul
              id={listId}
              role="listbox"
              aria-label={COPY.searchLabel}
              className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface"
            >
              {options.map((variety, i) => (
                <li
                  key={variety.id}
                  id={`${listId}-${variety.id}`}
                  role="option"
                  aria-selected={i === active}
                  // 입력칸의 blur보다 먼저 고르게 mousedown에서 기본 동작(포커스 이동)을 막는다
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => pick(variety)}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-base leading-[1.5] break-keep text-ink",
                    i === active && "bg-mat"
                  )}
                >
                  {lineOf(variety)}
                </li>
              ))}
            </ul>
          )}
          {searching && !expanded && (
            <p
              role="status"
              className="text-sm leading-snug [overflow-wrap:anywhere] text-caption"
            >
              {COPY.noResult(query.trim())}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

/** 시세를 읽지 못했을 때 선택기 자리. 계산기는 그대로 쓴다(스펙 Q12). */
export function VarietyUnavailable() {
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-hairline bg-pair-light p-4 lg:p-5">
      <h2 className="font-heading text-lg leading-[1.3] font-bold text-ink">
        {COPY.title}
      </h2>
      <p className="text-[0.8125rem] leading-[1.4] text-caption">
        {COPY.unavailable}
      </p>
    </section>
  )
}

/** 고른 품종과 상품 A를 견준 카드. 상태별 노출은 스펙 2.2 표를 따른다. 품종을 고르지 않았으면 그리지 않는다. */
export function VarietyResultCard({
  variety,
  item,
  comparison,
}: {
  variety: CalculatorVariety
  item: UnitPrice | null
  comparison: VarietyComparison | null
}) {
  return (
    <section
      id="unit-price-market-result"
      aria-labelledby="unit-price-market-result-title"
      tabIndex={-1}
      className="flex scroll-mt-20 flex-col gap-3 rounded-2xl border border-hairline bg-pair-light p-4 text-pair-light-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="unit-price-market-result-title"
          className="font-heading text-[1.375rem] leading-tight font-bold"
        >
          {COPY.resultTitle}
        </h2>
        <p className="text-sm leading-snug font-semibold break-keep text-stone">
          {lineOf(variety)}
        </p>
      </div>
      {item && comparison ? (
        <ComparisonBody variety={variety} item={item} comparison={comparison} />
      ) : (
        <p className="text-base leading-[1.5] text-caption">{COPY.needInput}</p>
      )}
      <TrackedLink
        eventName="unit_price_variety_click"
        eventParams={{ variety_id: variety.id }}
        href={routes.price.variety(variety.id)}
        className="-ms-1 inline-flex min-h-11 items-center gap-0.5 self-start ps-1 pe-0.5 text-base leading-[1.5] font-semibold text-ink underline decoration-hairline underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {COPY.link(variety.name)}
        <ChevronRight
          aria-hidden
          size={16}
          strokeWidth={2}
          absoluteStrokeWidth
          className="rtl:rotate-180"
        />
      </TrackedLink>
    </section>
  )
}

function ComparisonBody({
  variety,
  item,
  comparison,
}: {
  variety: CalculatorVariety
  item: UnitPrice
  comparison: VarietyComparison
}) {
  const unit = varietyUnitLabel(variety)
  // 정적 화면이라 오늘을 모른다: 오래됨 안내는 조사일만 쓴다(new Date() 금지)
  const notices = explainVerdict(variety, null).notices
  const latest = (
    <p className="text-[0.8125rem] leading-[1.4] text-caption tabular-nums">
      {COPY.latest(unit, won(variety.price), variety.surveyedOn)}
    </p>
  )
  const converted = comparison.converted != null && (
    <p className="flex flex-wrap items-baseline gap-x-1 text-ink">
      <span className="text-base leading-[1.5] font-medium text-stone">
        {COPY.converted(unit)}
      </span>
      <span className="min-w-0 font-number text-[1.375rem] leading-[1.25] [overflow-wrap:anywhere] tabular-nums">
        {formatUnitPrice(comparison.converted)}
      </span>
      <span className="text-base leading-[1.5]">
        {PRICE_COPY.unitPrice.won}
      </span>
    </p>
  )

  switch (comparison.result) {
    case "unit_mismatch": {
      const suggested = comparison.suggestedUnit
      return (
        <>
          <p className="text-base leading-[1.5] [overflow-wrap:anywhere] text-caption tabular-nums">
            {PRICE_COPY.unitPrice.result(
              perLabel(item.per),
              formatUnitPrice(item.raw)
            )}
          </p>
          <Warning>
            {COPY.unitMismatch(
              variety.name,
              suggested ? UNITS[suggested].label : unit
            )}
          </Warning>
          {suggested && (
            <button
              type="button"
              onClick={() => changeUnit("a", suggested)}
              className="inline-flex min-h-11 w-fit items-center rounded-xl border border-ash bg-pair-light px-3.5 text-sm leading-snug font-semibold text-ink hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {COPY.switchUnit(UNITS[suggested].label)}
            </button>
          )}
        </>
      )
    }
    case "brand_spread":
      return (
        <>
          {converted}
          <Notices
            notices={notices.filter((notice) => notice.kind === "brandSpread")}
          />
          {latest}
        </>
      )
    case "no_usual":
      return (
        <>
          {converted}
          <p className="text-base leading-[1.5] text-stone">{COPY.noUsual}</p>
          {latest}
        </>
      )
    case "pack_mismatch":
      return (
        <>
          {converted}
          {comparison.perPiece != null && (
            <p className="text-[0.8125rem] leading-[1.4] text-caption tabular-nums">
              {COPY.perPiece(formatUnitPrice(comparison.perPiece))}
            </p>
          )}
          <p className="text-base leading-[1.5] text-stone">
            {COPY.packMismatch}
          </p>
          {latest}
        </>
      )
    case "outlier":
      return (
        <>
          {converted}
          <Warning>{COPY.outlier}</Warning>
        </>
      )
    case "judged": {
      const verdict = comparison.verdict!
      const tone = VERDICT_TONE[verdict.kind]
      return (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {converted}
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[0.8125rem] leading-[1.4] font-bold tabular-nums",
                tone.wash,
                tone.ink
              )}
            >
              {verdictChip(verdict)}
            </span>
          </div>
          <p className={cn("text-base leading-[1.5] font-semibold", tone.ink)}>
            {PRICE_COPY.detail.myPriceAgainstUsual(
              verdictDiff(verdict.pct ?? 0),
              won(variety.usual!)
            )}
          </p>
          <Notices
            notices={notices.filter((notice) => notice.kind !== "brandSpread")}
          />
          {latest}
        </>
      )
    }
  }
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 border-s-2 border-gold bg-mat px-3.5 py-3 text-base leading-[1.5] font-medium break-keep text-ink">
      <TriangleAlert
        aria-hidden
        size={16}
        strokeWidth={2}
        absoluteStrokeWidth
        className="mt-0.5 shrink-0 text-stone"
      />
      {children}
    </p>
  )
}

function Notices({
  notices,
}: {
  notices: ReturnType<typeof explainVerdict>["notices"]
}) {
  if (!notices.length) return null
  return (
    <ul className="flex flex-col gap-2">
      {notices.map((notice) => (
        <li key={notice.kind} className="border-s-2 border-hairline ps-3.5">
          <p className="text-[0.8125rem] leading-[1.4] font-semibold text-ink">
            {notice.title}
          </p>
          <p className="text-[0.8125rem] leading-[1.4] text-caption">
            {notice.body}
          </p>
        </li>
      ))}
    </ul>
  )
}
