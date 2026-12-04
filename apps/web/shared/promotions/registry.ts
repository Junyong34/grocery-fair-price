import type { Promotion } from "./types"

/**
 * 게재 중인 광고. 앞쪽이 먼저 고른다(findPromotion). 다른 식재료 광고는 항목만 더한다.
 * 기간이 끝나면 항목을 지우고 배포한다(스펙 D9). 계좌 · 전화번호는 넣지 않는다(D7).
 */
export const PROMOTIONS: readonly Promotion[] = [
  {
    id: "jeju-namwon-tyvek-mandarin",
    targets: { foodIds: ["mandarin"], varietyIds: ["mandarin"] },
    placements: ["seasonal-food", "seasonal-sheet", "price-variety"],
    seller: { name: "주연이네 농장", region: "제주 서귀포 남원" },
    headline: "고당도 타이벡 감귤 산지 직송",
    body: "귤로 이름난 서귀포 남원에서 직접 키워 보내요. 선물용 · 가정용은 크기 혼합, 주스용은 특대 크기예요.",
    offers: [
      { label: "가정용", kg: 5, price: 20000 },
      { label: "가정용", kg: 10, price: 30000 },
      { label: "선물용", kg: 5, price: 27000 },
      { label: "선물용", kg: 10, price: 40000 },
      { label: "주스용", kg: 10, price: 25000, note: "특대" },
    ],
    shipping: ["배송비 포함", "화 · 목 출발", "일 · 화 오후 2시 전 주문분"],
    thumbnail: {
      src: "/promotions/jeju-namwon-tyvek-mandarin/thumb.jpg",
      alt: "바구니와 상자에 담긴 제주 남원 타이벡 감귤",
      width: 320,
      height: 300,
    },
    poster: {
      src: "/promotions/jeju-namwon-tyvek-mandarin/poster.webp",
      alt: "주연이네 농장 타이벡 감귤 전단. 선물용 · 가정용 · 주스용 가격과 배송 안내",
      width: 956,
      height: 1280,
    },
    // 전단 QR이 가리키는 네이버 폼. 2026-12-04 사용자 확인(promo-banner/07).
    cta: { label: "네이버 폼으로 주문", href: "https://m.site.naver.com/2lXIQ" },
    // 끝 날짜 2026-12-04 사용자 확정(promo-banner/07). 끝나면 이 항목을 지우고 배포한다.
    period: { from: "2026-12-01", to: "2027-02-28" },
  },
]
