# 03. 광고 카드와 1i 제철 상세 배치

Status: ready-for-agent
Type: task (AFK)
Blocked by: 01, 02

## 목적

01에서 고른 카드를 `apps/web/shared/promotions/promo-card.tsx`로 만들고, 1i 품종 상세(전체 페이지와 시트)에 스펙 D3 자리로 넣는다.

## 할 일

- [ ] 카드: 서버 컴포넌트. 노출 이벤트 · "전단 크게 보기" 시트 열기만 클라이언트 잎(`openBottomSheet`)
- [ ] 색: 카드 L1 `pair-muted`, "광고" 표시는 중립(`pair-base` + `hairline` 테두리 또는 `text-caption`). 주문 버튼은 한 구역의 주된 행동 하나라 `pair-forest-strong`. 판정색(`verdict-*`)은 쓰지 않는다
- [ ] 링크: `target="_blank" rel="sponsored noopener"`, 접근 이름에 "새 창" 안내
- [ ] 썸네일: `next/image`, 고정 크기, `alt`는 그림 설명. 원본 전단은 시트에서만 불러온다(지연)
- [ ] 각주 문구 "판매처가 직접 판매하며 장볼날은 주문 · 배송에 관여하지 않아요"
- [ ] `food-detail.tsx`: `FoodContentOrigin` 아래, 관련 명절 위. 시트에서는 01 결정대로
- [ ] 375 · 1280, 시트 열림, 콘솔 · 하이드레이션 경고 없음 확인(`docs/rules/ticket-workflow.md`)

## 완료 기준

- `/seasonal/foods/mandarin`에서 카드가 보이고 다른 품종(예: `/seasonal/foods/apple`)에는 보이지 않는다. 375 · 1280 스크린샷.
