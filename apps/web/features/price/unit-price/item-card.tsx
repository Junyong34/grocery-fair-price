"use client"

import { ChevronDown } from "lucide-react"
import { useId, useState, type ReactNode } from "react"

import { PRICE_COPY } from "@workspace/price/copy"
import {
  INPUT_UNITS,
  parseAmount,
  parsePackCount,
  parsePrice,
  sanitizeDecimal,
  sanitizePrice,
  UNITS,
  type InputUnit,
} from "@workspace/price/unit-price"
import { cn } from "@workspace/ui/lib/utils"

import {
  amountInputId,
  changeUnit,
  priceInputId,
  setField,
  useItemFields,
  type ItemKey,
} from "./unit-price-store"

const COPY = PRICE_COPY.unitPrice

/** 단위 고르기의 묶음. 수량 단위는 라벨이 같아야 견주므로 자주 쓰는 것부터 늘어놓는다. */
const UNIT_GROUPS: readonly { label: string; units: readonly InputUnit[] }[] = [
  {
    label: "무게",
    units: INPUT_UNITS.filter((unit) => UNITS[unit].dimension === "weight"),
  },
  {
    label: "부피",
    units: INPUT_UNITS.filter((unit) => UNITS[unit].dimension === "volume"),
  },
  {
    label: "개수",
    units: INPUT_UNITS.filter((unit) => UNITS[unit].dimension === "count"),
  },
  {
    label: "길이",
    units: INPUT_UNITS.filter((unit) => UNITS[unit].dimension === "length"),
  },
]

const FIELD =
  "flex h-12 min-w-0 items-center rounded-xl border border-ash bg-surface px-2.5 text-ink focus-within:border-gold focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring lg:px-3.5"
const CONTROL =
  "h-full min-w-0 flex-1 scroll-mt-20 bg-transparent font-number text-lg leading-snug text-ink tabular-nums outline-none placeholder:font-sans placeholder:text-base placeholder:text-caption"
const LABEL = "text-sm leading-snug font-semibold text-stone"
const ERROR = "text-sm leading-snug break-keep text-verdict-pricey-ink"

/** 상품 하나의 가격, 용량·수량, 단위, 선택 입력인 묶음 수. */
export function ItemCard({
  which,
  headingAction,
  footerAction,
}: {
  which: ItemKey
  headingAction?: ReactNode
  footerAction?: ReactNode
}) {
  const fields = useItemFields(which)
  const [packOpen, setPackOpen] = useState(false)
  const id = useId()
  const priceInvalid = fields.price !== "" && parsePrice(fields.price) == null
  const amountInvalid =
    fields.amount !== "" &&
    fields.amount !== "." &&
    parseAmount(fields.amount) == null
  const packCount = parsePackCount(fields.packCount)
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="@container flex min-w-0 flex-col gap-3 rounded-2xl border border-hairline bg-pair-light p-4 text-pair-light-foreground lg:p-6"
    >
      <div className="flex min-h-9 items-center justify-between gap-2">
        <h2
          id={`${id}-title`}
          className="font-heading text-[1.375rem] leading-tight font-bold text-ink"
        >
          {COPY.item(which)}
        </h2>
        {headingAction}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 gap-y-3 @min-[17.5rem]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]">
        <div className="col-span-2 flex min-w-0 flex-col gap-1.5 @min-[17.5rem]:col-span-1">
          <label htmlFor={priceInputId(which)} className={LABEL}>
            {COPY.price}
          </label>
          <div
            className={cn(FIELD, priceInvalid && "border-verdict-pricey-ink")}
          >
            <input
              id={priceInputId(which)}
              aria-invalid={priceInvalid || undefined}
              aria-describedby={
                priceInvalid
                  ? `${id}-price-error`
                  : which === "a"
                    ? `${id}-price-hint`
                    : undefined
              }
              type="text"
              inputMode="numeric"
              enterKeyHint="next"
              autoComplete="off"
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.nativeEvent.isComposing &&
                  event.keyCode !== 229
                ) {
                  event.preventDefault()
                  document.getElementById(amountInputId(which))?.focus()
                }
              }}
              placeholder="15,800"
              value={fields.price}
              onChange={(event) =>
                setField(which, "price", sanitizePrice(event.target.value))
              }
              className={CONTROL}
            />
            <span
              aria-hidden
              className="ms-1 shrink-0 text-sm font-medium text-stone"
            >
              {COPY.won}
            </span>
          </div>
          {priceInvalid && (
            <p id={`${id}-price-error`} className={ERROR}>
              {COPY.priceError}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <label htmlFor={amountInputId(which)} className={LABEL}>
            {COPY.amount}
          </label>
          <div
            className={cn(FIELD, amountInvalid && "border-verdict-pricey-ink")}
          >
            <input
              id={amountInputId(which)}
              aria-invalid={amountInvalid || undefined}
              aria-describedby={
                amountInvalid ? `${id}-amount-error` : undefined
              }
              type="text"
              inputMode="decimal"
              enterKeyHint="done"
              autoComplete="off"
              placeholder="600"
              value={fields.amount}
              onChange={(event) =>
                setField(which, "amount", sanitizeDecimal(event.target.value))
              }
              className={CONTROL}
            />
          </div>
          {amountInvalid && (
            <p id={`${id}-amount-error`} className={ERROR}>
              {COPY.amountError}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-unit`} className={LABEL}>
            {COPY.unit}
          </label>
          <div className="relative">
            <select
              id={`${id}-unit`}
              value={fields.unit}
              onChange={(event) => {
                const unit = INPUT_UNITS.find(
                  (unit) => unit === event.target.value
                )
                if (unit) changeUnit(which, unit)
              }}
              className={cn(
                FIELD,
                "w-[4.5rem] cursor-pointer appearance-none pe-7 text-base font-semibold lg:w-[5.25rem] lg:pe-8"
              )}
            >
              {UNIT_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.units.map((unit) => (
                    <option key={unit} value={unit}>
                      {UNITS[unit].label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown
              aria-hidden
              size={16}
              strokeWidth={2}
              absoluteStrokeWidth
              className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-stone lg:end-3"
            />
          </div>
        </div>
      </div>
      {which === "a" && (
        <p
          id={`${id}-price-hint`}
          className="text-sm leading-snug break-keep text-caption"
        >
          {COPY.inputHint}
        </p>
      )}
      <div className="border-t border-hairline pt-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <button
            type="button"
            aria-expanded={packOpen}
            aria-controls={`${id}-pack-fields`}
            onClick={() => setPackOpen(!packOpen)}
            className="group flex min-h-11 items-center gap-1.5 rounded-lg pe-2 text-sm leading-snug font-semibold whitespace-nowrap text-stone hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {COPY.packCount}
            {packCount > 1 && (
              <span className="tabular-nums">× {packCount}</span>
            )}
            <ChevronDown
              aria-hidden
              size={16}
              strokeWidth={2}
              absoluteStrokeWidth
              className="group-aria-expanded:rotate-180"
            />
          </button>
          {footerAction}
        </div>
        <div id={`${id}-pack-fields`} hidden={!packOpen}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
            <label htmlFor={`${id}-pack`} className="sr-only">
              {COPY.packCount}
            </label>
            <div className="flex items-center gap-2">
              <span aria-hidden className="text-base leading-snug text-stone">
                ×
              </span>
              <div className={cn(FIELD, "h-11 w-16 px-2.5 lg:px-2.5")}>
                <input
                  id={`${id}-pack`}
                  aria-describedby={`${id}-pack-hint`}
                  type="text"
                  inputMode="numeric"
                  enterKeyHint="done"
                  autoComplete="off"
                  placeholder="1"
                  value={fields.packCount}
                  onChange={(event) =>
                    setField(
                      which,
                      "packCount",
                      event.target.value.replace(/\D/g, "").slice(0, 3)
                    )
                  }
                  className={cn(CONTROL, "text-center")}
                />
              </div>
              <span aria-hidden className="text-base leading-snug text-stone">
                {COPY.packCountSuffix}
              </span>
            </div>
            <p
              id={`${id}-pack-hint`}
              className="text-sm leading-snug break-keep text-caption"
            >
              {COPY.packCountHint}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
