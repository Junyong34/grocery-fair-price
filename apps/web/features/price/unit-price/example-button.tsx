"use client"

import { ArrowUp } from "lucide-react"

import { PRICE_COPY } from "@workspace/price/copy"
import type { PriceItemInput } from "@workspace/price/unit-price"

import { RESULTS_ID } from "./ab-summary"
import { applyExample } from "./unit-price-store"

/** 예시로 계산한 결과를 바로 보여 준다. 값은 클라이언트 상태에만 넣는다. */
export function ExampleButton({
  items,
  descriptionId,
}: {
  items: readonly PriceItemInput[]
  descriptionId: string
}) {
  return (
    <button
      type="button"
      aria-describedby={descriptionId}
      onClick={() => {
        applyExample(items)
        requestAnimationFrame(() => {
          const result = document.getElementById(RESULTS_ID)
          result?.focus({ preventScroll: true })
          result?.scrollIntoView({ block: "start" })
        })
      }}
      className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-lg pe-2 text-sm leading-snug font-semibold whitespace-nowrap text-ink underline decoration-ash underline-offset-4 hover:bg-mat focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:px-2"
    >
      {PRICE_COPY.unitPrice.examples.apply}
      <ArrowUp aria-hidden size={15} strokeWidth={2} absoluteStrokeWidth />
    </button>
  )
}
