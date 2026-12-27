# 04. 노출 · 클릭 분석 이벤트

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 03

## 목적

섹션이 실제로 쓰이는지 판단할 근거를 남긴다(스펙 Q9, 2장 "분석 이벤트").

## 할 일

- [x] `apps/web/docs/analytics.md`의 절차를 따른다
- [x] `apps/web/shared/analytics/events.ts`
  - `price_cheap_view: { item_count: number }`: 섹션이 뷰포트에 처음 들어올 때 페이지당 한 번
  - `price_cheap_click: { variety_id: string; position: number }`: 섹션 행에서 품종 상세로 갈 때. `position`은 1부터
  - `EVENT_SAMPLES`에 표본, `REGISTERED_PARAMS`에 `item_count`, `variety_id`, `position`
- [x] 노출은 `IntersectionObserver`를 쓰는 작은 클라이언트 잎에서 `track()`으로 보낸다. 빈 상태도 `item_count: 0`으로 보낸다
- [x] 클릭은 `tracked-link.tsx`(`eventName`, `eventParams`)를 쓰거나 `VarietyRow`에 링크 이벤트를 넘길 수 있게 한다. 담기 버튼은 세지 않는다
- [x] `analytics.md`의 이벤트 목록 표에 두 줄을 더한다
- [x] 개인정보 처리방침(`/privacy`)의 이용 기록 설명이 이 이벤트를 덮는지 확인한다. 덮지 못하면 이 티켓 `## Comments`에 적고 사용자에게 묻는다

## 완료 기준

- `events.test.ts` 통과, 루트 검사 통과.
- `GA_DEBUG=true`로 개발 서버를 띄워 375에서 섹션까지 스크롤 → `price_cheap_view` 한 번, 행 클릭 → `price_cheap_click`이 나가는 것을 네트워크 요청이나 DebugView로 확인한다.

## Comments

2026-12-04 한 일
- `events.ts`: `price_cheap_view { item_count }`, `price_cheap_click { variety_id, position }`, 표본, `REGISTERED_PARAMS`에 세 매개변수. **GA 등록은 아직 안 됐다(05).** 등록 전에 들어온 이벤트의 매개변수는 보고서에 소급되지 않는다.
- 노출: `cheap-grid.tsx`의 `CheapSeen`(IntersectionObserver, threshold 0.25, 한 번 보내고 끊음)이 섹션을 감싼다. 빈 상태도 `item_count: 0`. `PromoSeen`과 같은 방식.
- 클릭: 타일 링크를 `TrackedLink`로 바꿨다. `position`은 정렬된 전체에서 1부터(펼친 뒤 7번째부터도 이어짐).
- `analytics.md` 이벤트 목록에 두 줄.
- 개인정보 처리방침: "본 화면과 들어온 경로, 누른 버튼"이 섹션 노출과 타일 클릭을 덮는다. 새 종류의 정보가 아니라 고치지 않았다.

확인
- `events.test.ts` 포함 루트 test · typecheck · lint 통과.
- 브라우저(375×300, 다른 세션이 띄운 GA 없는 dev 서버, `window.dataLayer`를 init script로 심음): `track()`이 부를 때마다 `@next/third-parties`가 "GA has not been initialized"를 한 번 찍는 것으로 셌다. 로드 뒤(섹션 거의 안 보임) 0 → 섹션까지 스크롤 1 → 다시 올렸다 내림 1 → 담기 1 → 쪽파 타일 클릭 2(`/prices/scallion`으로 이동). 콘솔 에러 · 하이드레이션 경고 없음.

확인하지 못한 것
- `GA_DEBUG=true` 개발 서버로 DebugView · 네트워크 요청에서 매개변수 값을 보지 못했다. 같은 폴더에 dev 서버가 이미 떠 있어(다른 세션 소유) 두 번째를 띄울 수 없었다. 값은 타입이 막는다. 실제 값은 05에서 실시간 보고서로 본다.

2026-12-27 남은 확인(`GA_DEBUG=true` 개발 서버, 시험 데이터 8개, `window.dataLayer`를 읽음)
- 375 · 1280 모두 `price_cheap_view { item_count: 8 }` 한 번, 펼친 뒤 7번째 타일 클릭에 `price_cheap_click { variety_id: "walnut", position: 7 }` 한 번. 담기는 세지 않는다.
- GA로 나가는 네트워크 요청과 DebugView는 보지 못했다(GA 스크립트를 막고 확인). GA에 실제로 들어오는지는 05에서 본다.
