"use client"

import { ArrowUp } from "lucide-react"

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
        document.getElementById(CALCULATOR_ID)?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "auto"
            : "smooth",
        })
      }}
      className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full border border-ash bg-pair-light ps-3.5 pe-3 text-[13px] font-semibold text-pair-light-foreground hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-[scale,background-color] motion-safe:duration-150 motion-safe:ease-out motion-safe:enabled:active:scale-[0.96]"
    >
      {PRICE_COPY.unitPrice.examples.apply}
      <ArrowUp aria-hidden size={15} strokeWidth={2} absoluteStrokeWidth />
    </button>
  )
}
