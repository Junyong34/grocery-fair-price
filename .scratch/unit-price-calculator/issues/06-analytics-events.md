# 06. 분석 이벤트 등록과 GA 맞춤 정의

Status: ready-for-human (2026-12-06, 코드 끝남 · GA 맞춤 정의 등록과 운영 확인이 남음)
Type: task (AFK 코드 + HITL GA 등록)
Blocked by: 04, 05

## 목적

계산기가 쓰이는지, 어떤 시세 비교 상태가 많이 나오는지 볼 근거를 남긴다(스펙 Q15, 2.5).

## 할 일

에이전트
- [x] `shared/analytics/events.ts`: `unit_price_calc { item_count }`, `unit_price_variety_result { variety_id, calc_result }`, `unit_price_variety_click { variety_id }`, `unit_price_entry_click { placement: "price-home" }`. `EVENT_SAMPLES` 표본, `REGISTERED_PARAMS`에 `calc_result`
- [x] 보내기: 디바운스 800ms + 직전 키 `(item_count, variety_id, calc_result)` 중복 제거. 원시 가격 · 용량은 보내지 않는다. 디바운스 · 중복 제거 규칙은 순수 함수로 두고 테스트 먼저
- [x] 결과 카드 `[품종명] 시세 보기`, 홈 진입 링크는 `TrackedLink`
- [x] `apps/web/docs/analytics.md` 이벤트 표에 네 줄

사람
- [ ] GA 관리 → 맞춤 정의에 이벤트 범위 측정기준 `calc_result` 등록(`apps/web/docs/analytics.md` 절차)
- [ ] 배포 뒤 실시간 보고서에서 네 이벤트가 들어오는지 확인

## 완료 기준

- [x] `events.test.ts` 포함 루트 검사 통과, 이벤트가 나가는 것을 확인(아래 Comments: `GA_DEBUG` 대신 가짜 측정 ID 빌드로 `dataLayer` 확인).
- [ ] `calc_result`가 GA에 등록됐다(사람 확인).

## Comments

2026-12-06 한 일 (에이전트 몫)
- `shared/analytics/events.ts`: `unit_price_calc { item_count: 1 | 2 }`, `unit_price_variety_result { variety_id, calc_result: CalcResult }`, `unit_price_variety_click { variety_id }`, `unit_price_entry_click { placement: "price-home" }`. 표본, `REGISTERED_PARAMS`에 `calc_result`.
- 보내기 규칙은 순수 함수 `features/price/unit-price/calc-events.ts`의 `calcEventsToSend(snapshot, sent)`(테스트 먼저, 4개): 이벤트마다 직전 보낸 키와 같으면 보내지 않고, 입력이 모자라면(null) 아무것도 보내지 않으며 직전 키를 지킨다. `calculator-client.tsx` `useCalcAnalytics`가 800ms 디바운스한 상태로 부른다. 직전 키는 모듈 변수라 페이지를 새로 고치면 처음부터 센다. 가격 · 용량 원값은 보내지 않는다.
- 클릭: 결과 카드 "[품종] 시세 보기", 홈 링크를 `TrackedLink`로. 아래 "자주 찾는 식재료 시세" 바로가기는 스펙에 없어 세지 않는다.
- `apps/web/docs/analytics.md` 이벤트 표에 네 줄.
- 개인정보 처리방침 1항("본 화면과 들어온 경로, 누른 버튼")이 새 이벤트(상품 수 · 고른 품종 · 비교 상태)를 덮는다고 보고 고치지 않았다. 새 종류의 개인 정보는 없다.

확인
- 로컬 `.env`에 `GA_MEASUREMENT_ID`가 없고 이 폴더의 `next dev`는 다른 세션 것이라(04 참고), 가짜 ID(`G-TEST000000`) + `GA_DEBUG=true`로 `next build` · `next start -p 3210`을 띄우고 브라우저에서 Google 요청(googletagmanager 빈 응답, google-analytics 차단)을 막은 채 `window.dataLayer`를 읽었다. Google로 나간 요청은 없다.
- 홈 링크 클릭 → `unit_price_entry_click {placement: "price-home"}`.
- 15800 · 600 입력(한 글자씩) → `unit_price_calc {item_count: 1}` 한 번. 6000으로 잠깐 바꿨다 300ms 안에 되돌리면 더 나가지 않음.
- 삼겹살 고름 → `unit_price_variety_result {pork-belly, judged}`, 600000g → `outlier`, 다시 600g → `judged`(직전과 달라 다시 보냄).
- B 열고 12,900원 · 600g → `unit_price_calc {item_count: 2}`.
- 결과 카드 "삼겹살 시세 보기" → `unit_price_variety_click {pork-belly}`, `/prices/pork-belly`로 이동.
- 루트 `typegen` · `typecheck` · `lint`(오류 0) · `test`(web 383) 통과.

사람이 할 일: 위 "사람" 두 칸. `calc_result`는 배포 전에 등록해야 등록 전 값이 빠지지 않는다(`analytics.md` 절차 4).
