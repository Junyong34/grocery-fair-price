"use client"

import { ChevronDown } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { cn } from "@workspace/ui/lib/utils"

import { PRICE_COPY } from "@workspace/price/copy"

import { track } from "@/shared/analytics/track"

/**
 * 타일 격자와 "더 보기 · 접기". 앞 타일(head)은 서버 HTML에 그대로 있고, 나머지(rest)는 펼칠 때만 붙인다.
 */
export function CheapGrid({
  head,
  rest,
  restCount,
}: {
  head: React.ReactNode
  rest: React.ReactNode
  restCount: number
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {head}
        {open && rest}
      </ul>
      {restCount > 0 && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="mt-1 inline-flex h-11 w-full items-center justify-center gap-1 rounded-full border border-silver bg-pair-muted text-sm font-semibold text-pair-muted-foreground hover:border-stone focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {open
            ? PRICE_COPY.home.cheap.less
            : PRICE_COPY.home.cheap.more(restCount)}
          <ChevronDown
            aria-hidden
            size={16}
            strokeWidth={2}
            className={cn(
              "transition-transform motion-reduce:transition-none",
              open && "rotate-180"
            )}
          />
        </button>
      )}
    </>
  )
}

/** 섹션이 화면에 처음 들어오면 price_cheap_view를 한 번 보낸다. 빈 상태도 item_count 0으로 센다. */
export function CheapSeen({
  itemCount,
  children,
}: {
  itemCount: number
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        track("price_cheap_view", { item_count: itemCount })
        observer.disconnect()
      },
      { threshold: 0.25 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [itemCount])
  return (
    <div ref={ref} className="min-w-0">
      {children}
    </div>
  )
}
