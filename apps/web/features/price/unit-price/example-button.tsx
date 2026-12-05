"use client"

import { PRICE_COPY } from "@workspace/price/copy"
import type { PriceItemInput } from "@workspace/price/unit-price"

import { CALCULATOR_ID } from "./calculator-client"
import { applyExample } from "./unit-price-store"

/** 정적 예시의 "계산기에 넣어보기": 값은 클라이언트 상태에만 넣고(주소 · 기기에 남기지 않음) 계산기로 올라간다. */
export function ExampleButton({ items }: { items: readonly PriceItemInput[] }) {
  return (
    <button
      type="button"
      onClick={() => {
        applyExample(items)
        document
          .getElementById(CALCULATOR_ID)
          ?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
              .matches
              ? "auto"
              : "smooth",
          })
      }}
      className="inline-flex h-10 w-fit items-center rounded-full bg-gold-soft px-4 text-[13px] font-semibold text-espresso focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {PRICE_COPY.unitPrice.examples.apply}
    </button>
  )
}
