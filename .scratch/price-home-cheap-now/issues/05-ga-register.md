# 05. GA 맞춤 정의 등록과 운영 확인

Status: ready-for-human
Type: task (HITL)
Blocked by: 04

## 목적

새 매개변수가 GA 보고서에 나오게 등록하고, 운영에서 이벤트가 들어오는지 확인한다. GA 관리 화면은 사람이 다룬다.

## 할 일

- [ ] GA 관리 → 맞춤 정의에 이벤트 범위 측정기준 `variety_id`, `position`, `item_count`를 등록한다(`apps/web/docs/analytics.md` 절차)
- [ ] 배포 뒤 실시간 보고서에서 `price_cheap_view` · `price_cheap_click`이 들어오는지 본다
- [ ] 2주쯤 뒤 노출 대비 클릭 비율을 한 번 보고, 섹션을 둘지 고칠지 판단할 메모를 이 티켓 `## Answer`에 남긴다

## 완료 기준

- 세 매개변수가 등록됐고, 운영에서 두 이벤트가 한 번 이상 들어왔다.

## Comments

2026-12-27: 운영(jangbol.kr) 첫 HTML에 섹션과 GA 태그가 있는 것을 확인했다. 맞춤 정의 등록 여부와 이벤트 수신은 GA 관리 화면을 볼 수 없어 확인하지 못했다. 노출 대비 클릭 비율은 이벤트 수만으로 나오므로 등록과 상관없이 볼 수 있다. 품종별 · 자리별로 나누어 보려면 등록이 필요하다.
