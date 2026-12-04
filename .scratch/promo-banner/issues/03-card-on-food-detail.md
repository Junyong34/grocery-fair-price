# 03. 광고 카드와 1i 제철 상세 배치

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 01, 02

## 목적

01에서 고른 카드를 `apps/web/shared/promotions/promo-card.tsx`로 만들고, 1i 품종 상세(전체 페이지와 시트)에 스펙 D3 자리로 넣는다.

## 할 일

- [x] 카드: 서버 컴포넌트. 노출 이벤트 · "전단 크게 보기" 시트 열기만 클라이언트 잎(`openBottomSheet`)
- [x] 색: 카드 L1 `pair-muted`, "광고" 표시는 중립(`pair-base` + `hairline` 테두리 또는 `text-caption`). 주문 버튼은 한 구역의 주된 행동 하나라 `pair-forest-strong`. 판정색(`verdict-*`)은 쓰지 않는다
- [x] 링크: `target="_blank" rel="sponsored noopener"`, 접근 이름에 "새 창" 안내
- [x] 썸네일: `next/image`, 고정 크기, `alt`는 그림 설명. 원본 전단은 시트에서만 불러온다(지연)
- [x] 각주 문구 "판매처가 직접 판매하며 장볼날은 주문 · 배송에 관여하지 않아요"
- [x] `food-detail.tsx`: `FoodContentOrigin` 아래, 관련 명절 위. 시트에서는 01 결정대로
- [x] 375 · 1280, 시트 열림, 콘솔 · 하이드레이션 경고 없음 확인(`docs/rules/ticket-workflow.md`)

## 완료 기준

- `/seasonal/foods/mandarin`에서 카드가 보이고 다른 품종(예: `/seasonal/foods/apple`)에는 보이지 않는다. 375 · 1280 스크린샷.

## Comments

- 2026-12-04: `shared/promotions/promo-slot.tsx`(`PromoSlot`, 카드 A), `promo-details.tsx`(한 줄 배너 C, 가격표 · 전단 시트 B), `copy.ts`. `FoodDetail`에 `promoPlacement`(기본 `seasonal-food`), `@sheet` 페이지는 `seasonal-sheet`.
- 기간 처리를 바꿨다: 정적 1i에서는 빌드 날짜를 쓸 수 없어(nextjs-16-patterns 5.2 D) `TodayShow` + `periodTodayKeys`로 가린다. `findPromotion`의 `on`은 선택이 됐다. 테스트 3개 추가(13개).
- 원본 전단 `public/promotions/jeju-namwon-tyvek-mandarin/poster.webp`를 넣었다(07: 사용자가 그대로 보이기로 함).
- 브라우저 확인(개발 서버): 375 전체 페이지 카드, "규격별 가격 · 전단 크게 보기" 시트(전단 · 가격표 · kg당 · 주문 버튼), `/seasonal`에서 귤을 눌러 연 바텀시트 안 한 줄 배너(66px)와 그 위에 겹쳐 열리는 시트, 1280 전체 페이지 카드, `/seasonal/foods/apple`에는 없음. 콘솔 오류 · 하이드레이션 경고 없음.
- 확인하지 못한 것: 1280 데스크톱 오른쪽 패널(인터셉트)에서 한 줄 배너, 실제 기간 밖 날짜에서 숨김(키 계산은 테스트로만), 노출 · 클릭 이벤트(05).
- 다음: JS 없이 읽는 크롤러에게 카드는 숨김 상태(display:none)다. 광고 글자의 색인은 기대하지 않는다. 검색 노출은 06(원고)이 맡는다.
