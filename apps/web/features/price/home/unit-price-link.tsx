import { Calculator, ChevronRight } from "lucide-react"
import Link from "next/link"

import { PRICE_COPY } from "@workspace/price/copy"

import { routes } from "@/shared/routes"

const COPY = PRICE_COPY.unitPrice.homeLink

/** 시세 홈 왼쪽 열의 단위가격 계산기 한 줄 링크(unit-price-calculator 스펙 Q13). 계산기 feature는 import하지 않고 경로만 쓴다. */
export function UnitPriceLink() {
  return (
    <Link
      href={routes.price.unitPrice}
      className="flex min-h-14 items-center gap-3 rounded-2xl border border-hairline bg-surface/50 px-4 py-3 text-ink no-underline hover:border-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft text-espresso"
      >
        <Calculator size={18} strokeWidth={1.9} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold">{COPY.title}</span>
        <span className="text-[13px] leading-snug text-caption">
          {COPY.note}
        </span>
      </span>
      <ChevronRight
        aria-hidden
        size={18}
        className="shrink-0 text-stone rtl:rotate-180"
      />
    </Link>
  )
}
