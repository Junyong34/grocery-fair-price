# 06. 분석 이벤트 등록과 GA 맞춤 정의

Status: ready-for-agent
Type: task (AFK 코드 + HITL GA 등록)
Blocked by: 04, 05

## 목적

계산기가 쓰이는지, 어떤 시세 비교 상태가 많이 나오는지 볼 근거를 남긴다(스펙 Q15, 2.5).

## 할 일

에이전트
- [ ] `shared/analytics/events.ts`: `unit_price_calc { item_count }`, `unit_price_variety_result { variety_id, calc_result }`, `unit_price_variety_click { variety_id }`, `unit_price_entry_click { placement: "price-home" }`. `EVENT_SAMPLES` 표본, `REGISTERED_PARAMS`에 `calc_result`
- [ ] 보내기: 디바운스 800ms + 직전 키 `(item_count, variety_id, calc_result)` 중복 제거. 원시 가격 · 용량은 보내지 않는다. 디바운스 · 중복 제거 규칙은 순수 함수로 두고 테스트 먼저
- [ ] 결과 카드 `[품종명] 시세 보기`, 홈 진입 링크는 `TrackedLink`
- [ ] `apps/web/docs/analytics.md` 이벤트 표에 네 줄

사람
- [ ] GA 관리 → 맞춤 정의에 이벤트 범위 측정기준 `calc_result` 등록(`apps/web/docs/analytics.md` 절차)
- [ ] 배포 뒤 실시간 보고서에서 네 이벤트가 들어오는지 확인

## 완료 기준

- `events.test.ts` 포함 루트 검사 통과, `GA_DEBUG=true`로 이벤트가 나가는 것을 확인.
- `calc_result`가 GA에 등록됐다(사람 확인).

## Comments
