import Image from "next/image"

import { TodayShow } from "@/shared/today-mark"

import { PROMO_COPY } from "./copy"
import { cheapestOffer, findPromotion, periodTodayKeys } from "./find"
import {
  PromoCta,
  PromoDetailsButton,
  PromoDisclaimer,
  PromoHead,
  PromoLine,
  PromoSeen,
} from "./promo-details"
import { PROMOTIONS } from "./registry"
import type { PromoPlacement, Promotion } from "./types"

/**
 * 품종 상세의 광고 자리. 맞는 광고가 없으면 아무것도 그리지 않는다.
 * 정적 페이지라 서버가 오늘을 모른다. 기간은 오늘 표시 키로 가려 브라우저가 첫 그리기 전에 켠다(스펙 D9).
 * 1i 바텀시트(seasonal-sheet)는 한 줄 배너, 나머지는 카드다(01 Answer).
 */
export function PromoSlot({
  placement,
  foodId,
  varietyId,
}: {
  placement: PromoPlacement
  foodId?: string
  varietyId?: string
}) {
  const promo = findPromotion(PROMOTIONS, { placement, foodId, varietyId })
  if (!promo) return null
  return (
    <TodayShow when={periodTodayKeys(promo.period)}>
      <PromoSeen promoId={promo.id} placement={placement}>
        {placement === "seasonal-sheet" ? (
          <PromoLine promo={promo} />
        ) : (
          <PromoCard promo={promo} placement={placement} />
        )}
      </PromoSeen>
    </TodayShow>
  )
}

/** 본문 카드(01 시안 A). 글자는 모두 HTML이라 검색엔진이 읽는다 */
function PromoCard({ promo, placement }: { promo: Promotion; placement: PromoPlacement }) {
  const from = PROMO_COPY.fromPrice(cheapestOffer(promo))
  return (
    // 넓은 자리(P3 데스크톱 전체 폭)에서는 주문 버튼이 늘어지지 않게 오른쪽 열로 보낸다. 자리 폭 기준이라 컨테이너 쿼리를 쓴다.
    <aside
      aria-label={PROMO_COPY.label}
      className="@container flex flex-col gap-3 rounded-[20px] bg-pair-muted p-4 text-pair-muted-foreground"
    >
      <PromoHead promo={promo} />
      <div className="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-[1fr_300px] @2xl:items-center @2xl:gap-8">
        <div className="grid grid-cols-[88px_1fr] items-center gap-3">
          <Image
            src={promo.thumbnail.src}
            alt={promo.thumbnail.alt}
            width={88}
            height={88}
            className="size-22 rounded-xl object-cover"
          />
          <div className="flex flex-col gap-1.5">
            <h2 className="font-heading text-[19px] leading-snug font-bold">
              {promo.headline}
            </h2>
            <p className="text-sm leading-normal">
              <span className="text-stone">{from.lead}</span>{" "}
              <strong className="text-[17px]">{from.price}</strong>
              <span className="text-stone">{from.tail}</span>
              <br />
              <span className="text-[12.5px] text-stone">
                {promo.shipping.slice(0, 2).join(" · ")}
              </span>
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          <PromoCta promo={promo} placement={placement} />
          <PromoDetailsButton promo={promo} placement={placement} />
        </div>
      </div>
      <PromoDisclaimer />
    </aside>
  )
}
