# 05. 광고 노출 · 클릭 이벤트

Status: resolved (2026-12-04)
Type: task (AFK, GA 등록은 사람)
Blocked by: 02

## 목적

광고를 계속할지 판단할 숫자를 남긴다(스펙 D12).

## 할 일

- [x] `events.ts`에 `promo_view`, `promo_click` 추가. 매개변수 `promo_id`, `placement`(기존 매개변수 재사용, 값만 늘어남)
- [x] `EVENT_SAMPLES` 표본, `REGISTERED_PARAMS`에 `promo_id`
- [x] `apps/web/docs/analytics.md` 이벤트 표 갱신
- [x] **사람**: GA 관리 → 맞춤 정의에 `promo_id` 등록

## 완료 기준

- `events.test.ts` 통과. 개발 서버에서 `track` 호출이 한 번씩 나가는 것을 확인.

## Comments

- 2026-12-04: `promo_view`(`PromoSeen`, IntersectionObserver 50%, 자리당 한 번), `promo_click`(`PromoCta`, 카드와 가격표 · 전단 시트). 매개변수 `promo_id`(새로 등록 필요), `placement`(이미 등록, 값 `seasonal-food` · `seasonal-sheet` · `price-variety`).
- 브라우저 확인: GA가 붙지 않은 개발 서버라 `window.dataLayer`를 두고 `sendGAEvent`의 "GA has not been initialized" 경고 수로 `track` 호출을 셌다. 카드가 화면에 들어올 때 1번, 다시 스크롤해도 늘지 않음, 주문 링크 클릭 1번. 링크 `rel="sponsored noopener"`, `target="_blank"`. 실제 GA DebugView 수신은 확인하지 못했다.
- 남은 일: GA 관리 → 맞춤 정의 → 맞춤 측정기준(범위: 이벤트)에 `promo_id` 등록. 그 뒤 이 티켓을 resolved로.
- 2026-12-04: 사용자가 GA 맞춤 측정기준(범위: 이벤트)에 `promo_id`를 등록했다. 실제 수신(DebugView · 실시간)은 이 세션에서 확인하지 못했다.
