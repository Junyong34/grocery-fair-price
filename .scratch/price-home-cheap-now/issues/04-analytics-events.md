# 04. 노출 · 클릭 분석 이벤트

Status: ready-for-agent
Type: task (AFK)
Blocked by: 03

## 목적

섹션이 실제로 쓰이는지 판단할 근거를 남긴다(스펙 Q9, 2장 "분석 이벤트").

## 할 일

- [ ] `apps/web/docs/analytics.md`의 절차를 따른다
- [ ] `apps/web/shared/analytics/events.ts`
  - `price_cheap_view: { item_count: number }`: 섹션이 뷰포트에 처음 들어올 때 페이지당 한 번
  - `price_cheap_click: { variety_id: string; position: number }`: 섹션 행에서 품종 상세로 갈 때. `position`은 1부터
  - `EVENT_SAMPLES`에 표본, `REGISTERED_PARAMS`에 `item_count`, `variety_id`, `position`
- [ ] 노출은 `IntersectionObserver`를 쓰는 작은 클라이언트 잎에서 `track()`으로 보낸다. 빈 상태도 `item_count: 0`으로 보낸다
- [ ] 클릭은 `tracked-link.tsx`(`eventName`, `eventParams`)를 쓰거나 `VarietyRow`에 링크 이벤트를 넘길 수 있게 한다. 담기 버튼은 세지 않는다
- [ ] `analytics.md`의 이벤트 목록 표에 두 줄을 더한다
- [ ] 개인정보 처리방침(`/privacy`)의 이용 기록 설명이 이 이벤트를 덮는지 확인한다. 덮지 못하면 이 티켓 `## Comments`에 적고 사용자에게 묻는다

## 완료 기준

- `events.test.ts` 통과, 루트 검사 통과.
- `GA_DEBUG=true`로 개발 서버를 띄워 375에서 섹션까지 스크롤 → `price_cheap_view` 한 번, 행 클릭 → `price_cheap_click`이 나가는 것을 네트워크 요청이나 DebugView로 확인한다.
