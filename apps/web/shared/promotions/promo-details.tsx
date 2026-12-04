"use client"

import { ChevronRight } from "lucide-react"
import Image from "next/image"
import { useEffect, useRef } from "react"

import { won } from "@workspace/price/format"
import { openBottomSheet } from "@workspace/ui/components/bottom-sheet"

import { track } from "@/shared/analytics/track"

import { PROMO_COPY } from "./copy"
import { cheapestOffer, pricePerKg } from "./find"
import type { PromoPlacement, Promotion } from "./types"

/** 머리 줄: "광고" 알약 · 판매처 · 지역 */
export function PromoHead({ promo }: { promo: Promotion }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-stone">
      <span className="inline-flex h-5 items-center rounded-full border border-silver bg-pair-base px-2 text-[11px] font-semibold text-stone">
        {PROMO_COPY.label}
      </span>
      <span>
        {promo.seller.name} · {promo.seller.region}
      </span>
    </p>
  )
}

/** 주문 링크. 한 구역의 주된 행동 하나라 포레스트 채움(DESIGN.md pair-forest-strong) */
export function PromoCta({ promo, placement }: { promo: Promotion; placement: PromoPlacement }) {
  return (
    <a
      href={promo.cta.href}
      onClick={() => track("promo_click", { promo_id: promo.id, placement })}
      target="_blank"
      rel="sponsored noopener"
      aria-label={`${promo.cta.label} ${PROMO_COPY.newWindow}`}
      className="flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-pair-forest-strong px-5 text-[15px] font-semibold text-pair-forest-strong-foreground no-underline hover:text-pair-forest-strong-foreground"
    >
      {promo.cta.label}
      <span aria-hidden>↗</span>
    </a>
  )
}

export function PromoDisclaimer() {
  return <p className="border-t border-hairline pt-2.5 text-xs leading-normal text-stone">{PROMO_COPY.disclaimer}</p>
}

/** 규격별 가격 · 원본 전단 시트(01 시안 B). 카드의 보조 버튼과 한 줄 배너가 연다 */
function openPromoDetails(promo: Promotion, placement: PromoPlacement) {
  void openBottomSheet<never>({ title: <PromoHead promo={promo} /> }, () => (
    <div className="flex flex-col gap-4 px-1 pb-4">
      <h3 className="font-heading text-xl leading-snug font-bold text-ink">{promo.headline}</h3>
      {promo.poster && (
        <Image
          src={promo.poster.src}
          alt={promo.poster.alt}
          width={promo.poster.width}
          height={promo.poster.height}
          sizes="(min-width: 640px) 520px, 100vw"
          className="h-auto w-full rounded-xl"
        />
      )}
      <p className="text-sm leading-relaxed text-ink">{promo.body}</p>
      <table className="w-full overflow-hidden rounded-2xl bg-pair-muted text-sm text-pair-muted-foreground">
        <thead>
          <tr className="border-b border-hairline text-xs text-stone">
            <th scope="col" className="px-3 py-2 text-left font-medium">{PROMO_COPY.table.spec}</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">{PROMO_COPY.table.price}</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">{PROMO_COPY.table.perKg}</th>
          </tr>
        </thead>
        <tbody>
          {promo.offers.map((offer) => (
            <tr key={`${offer.label}-${offer.kg}`} className="border-b border-hairline last:border-0">
              <th scope="row" className="px-3 py-2.5 text-left font-normal">
                {PROMO_COPY.offerName(offer)}
                {offer.note && <span className="ms-1 text-xs text-stone">({offer.note})</span>}
              </th>
              <td className="px-3 py-2.5 text-right tabular-nums">{won(offer.price)}원</td>
              <td className="px-3 py-2.5 text-right text-xs text-stone tabular-nums">{won(pricePerKg(offer))}원</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[13px] text-stone">{promo.shipping.join(" · ")}</p>
      <PromoCta promo={promo} placement={placement} />
      <PromoDisclaimer />
    </div>
  ))
}

/** 카드의 보조 버튼 */
export function PromoDetailsButton({ promo, placement }: { promo: Promotion; placement: PromoPlacement }) {
  return (
    <button
      type="button"
      onClick={() => openPromoDetails(promo, placement)}
      className="self-center px-2.5 py-2.5 text-[13px] text-stone underline underline-offset-[3px] hover:text-ink"
    >
      {PROMO_COPY.detailsButton}
    </button>
  )
}

/** 1i 바텀시트 안의 한 줄 배너(01 시안 C). 누르면 규격별 가격 · 전단 시트 */
export function PromoLine({ promo }: { promo: Promotion }) {
  const offer = cheapestOffer(promo)
  return (
    <button
      type="button"
      onClick={() => openPromoDetails(promo, "seasonal-sheet")}
      className="grid w-full grid-cols-[44px_1fr_auto] items-center gap-3 rounded-2xl border border-hairline bg-pair-light px-3 py-2.5 text-left text-pair-light-foreground"
    >
      <Image
        src={promo.thumbnail.src}
        alt=""
        width={44}
        height={44}
        className="size-11 rounded-[10px] object-cover"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm leading-snug font-semibold">{promo.headline}</span>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-stone">
          <span className="inline-flex h-5 items-center rounded-full border border-silver bg-pair-base px-2 text-[11px] font-semibold">
            {PROMO_COPY.label}
          </span>
          {PROMO_COPY.lineSub(offer, promo.shipping[0])}
        </span>
      </span>
      <ChevronRight aria-hidden className="size-4 text-stone" />
    </button>
  )
}

/**
 * 광고가 화면에 처음 들어오면 promo_view를 한 번 보낸다. 기간 밖이라 숨은(display:none) 광고는 보이지 않으니 세지 않는다.
 */
export function PromoSeen({ promoId, placement, children }: { promoId: string; placement: PromoPlacement; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        track("promo_view", { promo_id: promoId, placement })
        observer.disconnect()
      },
      { threshold: 0.5 },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [promoId, placement])
  return <div ref={ref}>{children}</div>
}
