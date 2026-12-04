# 02. 광고 타입 · 레지스트리 · `findPromotion`

Status: ready-for-agent
Type: task (AFK)
Blocked by: 없음

## 목적

어느 페이지, 어느 자리에 어떤 광고를 보일지 정하는 규칙을 화면과 떨어진 순수 함수로 만든다(스펙 3장). 다른 식재료 광고는 레지스트리에 항목만 더하면 붙는다.

## 할 일

- [ ] vitest 먼저: `apps/web/shared/promotions/find.test.ts`
  - `placement`가 광고의 `placements`에 없으면 없음
  - `foodId`(1i) 또는 `varietyId`(P3)가 `targets`에 없으면 없음
  - `on`(YYYY-MM-DD)이 `period` 밖이면 없음. 양 끝 날짜는 포함
  - 여러 개가 맞으면 레지스트리 앞쪽 하나
- [ ] `types.ts`, `registry.ts`(타이벡 감귤 하나), `find.ts` 구현
- [ ] kg당 환산 함수(`pricePerKg(offer)`, 원 단위 반올림)와 테스트. 문구는 `@workspace/price/format`의 `won` 재사용을 검토
- [ ] 레지스트리 검사 테스트: id 중복 없음, `from <= to`, `cta.href`가 https, `targets`의 id가 실제 품종(`findFood`) · 시세 품종 목록에 있는지(시세 쪽은 이름만 확인 가능한 범위에서)
- [ ] 기간 끝 안전장치 결정: 정적 페이지라 빌드 때 `on`을 무엇으로 넘길지(빌드 날짜). 끝난 광고가 배포 전까지 남는 문제를 (a) 받아들이고 레지스트리에서 지워 배포, (b) 클라이언트에서 `useSeoulToday()`로 숨김 중 하나로 정해 `## Answer`에 적는다. 기본안 (a) + 끝나는 날 알림은 사람이 챙김
- [ ] `docs/project-structure.md`의 shared 목록에 `promotions/`를 더한다

## 완료 기준

- `pnpm --filter web test` 통과, 루트 타입 · 린트 통과.
