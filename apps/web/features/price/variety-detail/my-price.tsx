"use client"

import { ChevronDown, PenLine, PencilLine, X } from "lucide-react"
import Link from "next/link"
import { overlay } from "overlay-kit"
import { useRef, useState } from "react"
import { create } from "zustand"

import { BottomSheet } from "@workspace/ui/components/bottom-sheet"
import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY, verdictChip, verdictDiff } from "@workspace/price/copy"
import { won } from "@workspace/price/format"
import type { VarietyDetail } from "@workspace/price/types"
import {
  allowedUnitsFor,
  calcFromText,
  calcUnitPrice,
  convertAmountOnUnitChange,
  formatAmount,
  formatUnitPrice,
  myPriceDefault,
  myPriceFromInput,
  parseAmount,
  parsePrice,
  sanitizeDecimal,
  sanitizePrice,
  UNITS,
  varietyUnitLabel,
  type InputUnit,
  type MyPriceResult,
  type PriceItemInput,
} from "@workspace/price/unit-price"

import { routes } from "@/shared/routes"

import { VERDICT_TONE } from "../components/verdict-tone"

const COPY = PRICE_COPY.detail
const UNIT_COPY = PRICE_COPY.unitPrice

// "내가 본 가격": 매장 가격표의 가격 · 용량을 적으면 기준 단위로 바꿔 화면에서만 판정한다. 저장하지 않는다(domain-model 2026-10-19 결정).
// 적은 원값만 두고, 판정과 범위 막대 핀 값은 그 값에서 같은 순수 함수(myPriceFromInput)로 낸다. 품종을 바꾸면 그 품종 값만 보이게 품종 id와 함께 둔다.
type MyPriceEntry = { id: string; input: PriceItemInput }
const useMyPriceStore = create<{ entry: MyPriceEntry | null }>(() => ({ entry: null }))

export type MyPrice = { input: PriceItemInput; result: MyPriceResult }

/** 이 품종에 적은 "내가 본 가격"과 그 판정. 없으면 null. 범위 막대의 핀은 result.pinPrice를 쓴다. */
export function useMyPrice(detail: VarietyDetail): MyPrice | null {
  // 셀렉터는 저장된 객체를 그대로 돌려줘야 한다(새 객체를 만들면 매번 다시 그린다)
  const entry = useMyPriceStore((state) => state.entry)
  if (entry == null || entry.id !== detail.id) return null
  const item = calcUnitPrice(entry.input)
  return item == null ? null : { input: entry.input, result: myPriceFromInput(item, detail) }
}

/**
 * 본문 "내가 본 가격" 섹션. 품종 상세에서 시세 흐름보다 먼저 보여 준다.
 * 버튼을 누르면 바텀 시트에서 가격 · 용량 · 단위를 적고, 같은 자리에 비교 카드가 뜬다. 시세 구간 안에 있어 섹션 칩 "시세"가 이 자리로 데려온다.
 * 카드는 흰 바탕 · 왼쪽 띠 · 꽉 찬 판정 칩으로 배경(크림)과 확실히 구분한다.
 */
export function MyPriceSection({ detail, id }: { detail: VarietyDetail; id: string }) {
  const mine = useMyPrice(detail)
  const unitLabel = varietyUnitLabel(detail)
  const ask = async () => {
    const input = await openMyPriceSheet(detail, mine?.input ?? null)
    if (input != null) useMyPriceStore.setState({ entry: { id: detail.id, input } })
  }
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      {/* 지우기는 카드 밖 제목 줄 오른쪽에 둔다(최근 본 품종과 같은 자리). 카드 안 "다시 적기" 옆에 두면 너무 붙어 잘못 누르기 쉽다. */}
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`${id}-title`} className="text-[17px] font-semibold text-ink">
          {COPY.myPriceTitle}
        </h2>
        {mine != null && (
          <button
            type="button"
            aria-label={COPY.myPriceClear}
            onClick={() => useMyPriceStore.setState({ entry: null })}
            className="relative text-xs text-caption underline-offset-2 after:absolute after:-inset-3 hover:text-ink hover:underline"
          >
            {COPY.myPriceClearShort}
          </button>
        )}
      </div>
      <p className="text-[13px] leading-relaxed break-keep text-caption">
        {COPY.myPriceBasis(detail.surveyedOn)}{" "}
        <Link
          href={routes.price.unitPrice}
          className="font-semibold text-stone underline underline-offset-2 hover:text-ink"
        >
          {COPY.myPriceCalculator}
        </Link>
      </p>
      {mine ? (
        <MyPriceCard
          // 값을 바꿀 때마다 다시 떠오르게
          key={`${mine.input.price}-${mine.input.amount}-${mine.input.unit}`}
          detail={detail}
          mine={mine}
          onEdit={ask}
        />
      ) : (
        <button
          type="button"
          onClick={ask}
          // 크림 배경과 구분되게 옅은 골드(gold-soft)로 채우고 글자는 espresso(대비 약 7:1). 검정 · 초록은 쓰지 않는다(2026-10-27 사용자 결정).
          className="flex h-11 w-fit items-center gap-2.5 rounded-full bg-gold-soft pr-5 pl-[18px] text-left text-espresso transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <PenLine aria-hidden size={18} strokeWidth={1.9} className="shrink-0" />
          <span className="text-[15px] font-semibold">{COPY.myPrice}</span>
          <span className="ml-1 shrink-0 text-[12.5px] text-espresso/70">{COPY.myPriceUnit(unitLabel)}</span>
        </button>
      )}
    </section>
  )
}

/** 적은 값이 품종의 기준 단위 그대로인가(100g에 100g, 1포기에 1포기). 그렇다면 카드는 예전처럼 가격 하나만 크게 보인다. */
function isPlainInput(detail: VarietyDetail, input: PriceItemInput): boolean {
  const base = myPriceDefault(detail)
  return base != null && base.unit === input.unit && base.amount === input.amount && input.packCount === 1
}

/**
 * 적은 가격의 비교 카드. 판정이 나면 기준 단위 환산가 · 꽉 찬 판정 칩 · 평소가 대비,
 * 계란 소포장 · 지나친 차이 · 단위 불일치면 환산가와 계산기와 같은 안내만(판정 색 없음). 지우기는 섹션 제목 줄에 있다.
 */
function MyPriceCard({ detail, mine, onEdit }: { detail: VarietyDetail; mine: MyPrice; onEdit: () => void }) {
  const { input } = mine
  const { comparison } = mine.result
  const unitLabel = varietyUnitLabel(detail)
  const plain = isPlainInput(detail, input)
  const verdict = comparison.result === "judged" ? comparison.verdict : null
  const tone = verdict ? VERDICT_TONE[verdict.kind] : null
  const notice =
    comparison.result === "pack_mismatch"
      ? UNIT_COPY.variety.packMismatch
      : comparison.result === "outlier"
        ? UNIT_COPY.variety.outlier
        : comparison.result === "unit_mismatch"
          ? UNIT_COPY.variety.unitMismatch(detail.name, unitLabel)
          : null
  return (
    <section
      aria-live="polite"
      aria-label={COPY.myPriceTitle}
      className="relative w-full overflow-hidden rounded-[22px] bg-surface shadow-xl shadow-ink/15 ring-1 ring-ink/8 motion-safe:animate-rise"
    >
      {/* 판정 색은 판정이 났을 때만. 안내 카드는 중립 띠 */}
      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1.5", tone ? tone.fill : "bg-ash")} />
      <div className="flex items-center gap-3 py-3.5 pr-4 pl-5">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-xs font-medium break-keep text-caption tabular-nums">
            {plain
              ? COPY.myPriceLabel(unitLabel)
              : COPY.myPriceEntered(UNIT_COPY.paid(won(input.price), formatAmount(input)))}
          </p>
          {comparison.converted != null && (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {!plain && (
                <span className="text-[13px] font-medium text-stone">{UNIT_COPY.variety.converted(unitLabel)}</span>
              )}
              <span className="font-number text-[24px] leading-none text-ink tabular-nums">
                {formatUnitPrice(comparison.converted)}원
              </span>
              {verdict && tone && (
                <span className={cn("rounded-full px-2.5 py-1 text-[13px] leading-none font-bold tabular-nums", tone.solid)}>
                  {verdictChip(verdict)}
                </span>
              )}
            </p>
          )}
          {verdict && tone && detail.usual != null && (
            <p className={cn("text-xs font-semibold", tone.ink)}>
              {COPY.myPriceAgainstUsual(verdictDiff(verdict.pct ?? 0), won(detail.usual))}
            </p>
          )}
          {comparison.perPiece != null && (
            <p className="text-xs text-stone tabular-nums">{UNIT_COPY.variety.perPiece(formatUnitPrice(comparison.perPiece))}</p>
          )}
          {notice && <p className="text-xs leading-relaxed break-keep text-stone">{notice}</p>}
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-gold-soft px-3.5 text-[13px] font-semibold text-espresso transition-transform duration-150 ease-out active:scale-[0.97]"
        >
          <PencilLine aria-hidden size={14} />
          {COPY.myPriceEdit}
        </button>
      </div>
    </section>
  )
}

/** 바텀 시트로 "내가 본 가격"을 묻는다. 닫으면(×, 바깥, 아래로 끌기) null. */
function openMyPriceSheet(detail: VarietyDetail, initial: PriceItemInput | null): Promise<PriceItemInput | null> {
  const unitLabel = varietyUnitLabel(detail)
  return overlay.openAsync<PriceItemInput | null>(({ isOpen, close, unmount }) => (
    <BottomSheet
      open={isOpen}
      onClose={() => close(null)}
      onExited={unmount}
      title={
        <>
          {COPY.myPriceTitle} <small className="text-base font-normal text-caption">({COPY.myPriceUnit(unitLabel)})</small>
        </>
      }
      action={
        <button
          type="button"
          aria-label={COPY.myPriceClose}
          onClick={() => close(null)}
          className="-mr-2 grid size-10 place-items-center rounded-full text-stone hover:bg-surface hover:text-ink"
        >
          <X aria-hidden size={22} />
        </button>
      }
    >
      <MyPriceForm detail={detail} initial={initial} onSubmit={close} />
    </BottomSheet>
  ))
}

const PILL =
  "flex h-[52px] min-w-0 items-center rounded-full border-[1.5px] border-stone/45 bg-hairline px-5 focus-within:border-stone focus-within:bg-surface"
const PILL_INPUT =
  "h-full min-w-0 flex-1 bg-transparent text-xl text-ink tabular-nums outline-none placeholder:text-caption"
const FIELD_LABEL = "px-1 text-[13px] font-semibold text-stone"
const ERROR = "px-1 text-xs break-keep text-verdict-pricey-ink"

/**
 * 입력: 가격(원) · 용량 · 단위, 비교하기. 처음 값은 품종의 기준 단위(100 g, 1 포기, 30 구)라 가격만 적으면 예전처럼 기준 단위 가격으로 견준다.
 * 숫자 규칙은 단위가격 계산기와 같다. 단위는 이 품종과 견줄 수 있는 것만 고른다(allowedUnitsFor). 묶음 수는 받지 않는다(티켓 08).
 */
function MyPriceForm({
  detail,
  initial,
  onSubmit,
}: {
  detail: VarietyDetail
  initial: PriceItemInput | null
  onSubmit: (input: PriceItemInput) => void
}) {
  const units = allowedUnitsFor(detail)
  const start = initial ?? myPriceDefault(detail)
  const [price, setPrice] = useState(initial ? sanitizePrice(String(initial.price)) : "")
  const [amount, setAmount] = useState(start ? String(start.amount) : "")
  const [unit, setUnit] = useState<InputUnit>(start?.unit ?? units[0] ?? "ea")
  const amountRef = useRef<HTMLInputElement>(null)
  const item = calcFromText({ price, amount, unit, packCount: "1" })
  const priceInvalid = price !== "" && parsePrice(price) == null
  const amountInvalid = amount !== "" && amount !== "." && parseAmount(amount) == null
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (item != null) onSubmit(item.input)
      }}
      // 시트는 데스크톱에서 화면 폭을 다 쓴다. 입력 줄이 늘어지지 않게 폼만 폭을 묶는다(제목 · 안내와 같은 왼쪽 선)
      className="flex w-full max-w-xl flex-col gap-3 pt-1 pb-3"
    >
      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] gap-x-2.5 gap-y-1.5">
        <label htmlFor="my-price-price" className={FIELD_LABEL}>
          {UNIT_COPY.price}
        </label>
        <label htmlFor="my-price-amount" className={FIELD_LABEL}>
          {UNIT_COPY.amount}
        </label>
        <div className={cn(PILL, "pr-4", priceInvalid && "border-verdict-pricey-ink")}>
          <input
            id="my-price-price"
            type="text"
            inputMode="numeric"
            enterKeyHint="next"
            autoComplete="off"
            autoFocus
            aria-invalid={priceInvalid || undefined}
            aria-describedby={priceInvalid ? "my-price-price-error" : undefined}
            placeholder={COPY.myPricePlaceholder(won(detail.price))}
            value={price}
            onChange={(event) => setPrice(sanitizePrice(event.target.value))}
            onKeyDown={(event) => {
              // 한글 조합 중 Enter는 가로채지 않는다
              if (event.key === "Enter" && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                event.preventDefault()
                amountRef.current?.focus()
              }
            }}
            className={PILL_INPUT}
          />
          <span aria-hidden className="ms-1 shrink-0 text-[15px] text-stone">
            {COPY.myPriceWon}
          </span>
        </div>
        <div className={cn(PILL, "pr-3", amountInvalid && "border-verdict-pricey-ink")}>
          <input
            ref={amountRef}
            id="my-price-amount"
            type="text"
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
            aria-invalid={amountInvalid || undefined}
            aria-describedby={amountInvalid ? "my-price-amount-error" : undefined}
            value={amount}
            onChange={(event) => setAmount(sanitizeDecimal(event.target.value))}
            className={PILL_INPUT}
          />
          {units.length > 1 ? (
            <span className="relative ms-1 flex shrink-0 items-center">
              <select
                aria-label={UNIT_COPY.unit}
                value={unit}
                onChange={(event) => {
                  const next = units.find((u) => u === event.target.value)
                  if (next == null) return
                  const converted = convertAmountOnUnitChange(amount, unit, next)
                  setUnit(next)
                  setAmount(converted.amount)
                  if (converted.cleared) amountRef.current?.focus()
                }}
                className="h-9 cursor-pointer appearance-none rounded-full bg-surface pr-7 pl-3 text-[15px] font-semibold text-ink ring-1 ring-stone/30 outline-none focus-visible:ring-2 focus-visible:ring-stone"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {UNITS[u].label}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden size={14} strokeWidth={2.2} className="pointer-events-none absolute right-2.5 text-stone" />
            </span>
          ) : (
            <span className="ms-1 shrink-0 text-[15px] font-semibold text-stone">{UNITS[unit].label}</span>
          )}
        </div>
        {(priceInvalid || amountInvalid) && (
          <>
            <p id="my-price-price-error" className={ERROR}>
              {priceInvalid ? UNIT_COPY.priceError : null}
            </p>
            <p id="my-price-amount-error" className={ERROR}>
              {amountInvalid ? UNIT_COPY.amountError : null}
            </p>
          </>
        )}
      </div>
      <button
        type="submit"
        disabled={item == null}
        className="h-[52px] w-full rounded-full bg-stone px-6 text-[15px] font-semibold text-canvas transition-[transform,opacity] duration-150 ease-out active:scale-[0.97] disabled:opacity-40"
      >
        {COPY.myPriceApply}
      </button>
      <p className="text-[13px] leading-relaxed break-keep text-caption">{COPY.myPriceHint(varietyUnitLabel(detail))}</p>
    </form>
  )
}
