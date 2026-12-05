"use client"

import { ChevronDown, X } from "lucide-react"
import { useId } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY } from "@workspace/price/copy"
import {
  INPUT_UNITS,
  sanitizeDecimal,
  sanitizePrice,
  UNITS,
  type InputUnit,
} from "@workspace/price/unit-price"

import {
  amountInputId,
  changeUnit,
  openCompare,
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
  "flex h-12 min-w-0 items-center rounded-xl border border-silver bg-pair-light px-3.5 text-pair-light-foreground transition-colors focus-within:border-gold focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring"
const CONTROL =
  "h-full min-w-0 flex-1 bg-transparent font-number text-lg text-ink tabular-nums outline-none placeholder:font-sans placeholder:text-base placeholder:text-caption/70"

/**
 * 상품 하나의 입력: 가격(원) · 용량 · 단위 · 묶음 수. 숫자 자판(inputMode)을 띄우고, 쉼표 · "1." 같은 적는 중인 값을 깨지 않는다.
 * B 카드는 닫기(×)로 단건 비교로 돌아간다.
 */
export function ItemCard({ which }: { which: ItemKey }) {
  const fields = useItemFields(which)
  const id = useId()
  const title = COPY.item(which)
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-3 rounded-2xl border border-hairline bg-surface/60 p-4"
    >
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 id={`${id}-title`} className="text-[15px] font-semibold text-ink">
          {title}
        </h2>
        {which === "b" && (
          <button
            type="button"
            onClick={() => openCompare(false)}
            aria-label={COPY.removeCompare}
            className="-me-2 grid size-10 place-items-center rounded-full text-caption hover:bg-mat hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <X aria-hidden size={18} />
          </button>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={`${id}-price`}
          className="text-[13px] font-medium text-stone"
        >
          {COPY.price}
        </label>
        <div className={FIELD}>
          <input
            id={`${id}-price`}
            type="text"
            inputMode="numeric"
            enterKeyHint="next"
            autoComplete="off"
            placeholder="15,800"
            value={fields.price}
            onChange={(event) =>
              setField(which, "price", sanitizePrice(event.target.value))
            }
            className={CONTROL}
          />
          <span aria-hidden className="ms-2 shrink-0 text-[15px] text-stone">
            {COPY.won}
          </span>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={amountInputId(which)}
            className="text-[13px] font-medium text-stone"
          >
            {COPY.amount}
          </label>
          <div className={FIELD}>
            <input
              id={amountInputId(which)}
              type="text"
              inputMode="decimal"
              enterKeyHint="next"
              autoComplete="off"
              placeholder="600"
              value={fields.amount}
              onChange={(event) =>
                setField(which, "amount", sanitizeDecimal(event.target.value))
              }
              className={CONTROL}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${id}-unit`}
            className="text-[13px] font-medium text-stone"
          >
            {COPY.unit}
          </label>
          <div className="relative">
            <select
              id={`${id}-unit`}
              value={fields.unit}
              onChange={(event) =>
                changeUnit(which, event.target.value as InputUnit)
              }
              className={cn(
                FIELD,
                "w-24 cursor-pointer appearance-none pe-8 text-base font-medium text-ink"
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
              strokeWidth={2.25}
              className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-stone"
            />
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <label htmlFor={`${id}-pack`} className="sr-only">
          {COPY.packCount}
        </label>
        <span aria-hidden className="text-[15px] text-stone">
          ×
        </span>
        <div className={cn(FIELD, "h-10 w-16 px-2.5")}>
          <input
            id={`${id}-pack`}
            type="text"
            inputMode="numeric"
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
            className={cn(CONTROL, "text-center text-base")}
          />
        </div>
        <span aria-hidden className="text-[15px] text-stone">
          {COPY.packCountSuffix}
        </span>
        <span className="text-xs text-caption">{COPY.packCountHint}</span>
      </div>
    </section>
  )
}
