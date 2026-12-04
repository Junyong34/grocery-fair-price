# 05. 광고 노출 · 클릭 이벤트

Status: ready-for-agent
Type: task (AFK, GA 등록은 사람)
Blocked by: 02

## 목적

광고를 계속할지 판단할 숫자를 남긴다(스펙 D12).

## 할 일

- [ ] `events.ts`에 `promo_view`, `promo_click` 추가. 매개변수 `promo_id`, `placement`(기존 매개변수 재사용, 값만 늘어남)
- [ ] `EVENT_SAMPLES` 표본, `REGISTERED_PARAMS`에 `promo_id`
- [ ] `apps/web/docs/analytics.md` 이벤트 표 갱신
- [ ] 사람: GA 관리 → 맞춤 정의에 `promo_id` 등록

## 완료 기준

- `events.test.ts` 통과. 개발 서버에서 `track` 호출이 한 번씩 나가는 것을 확인.
