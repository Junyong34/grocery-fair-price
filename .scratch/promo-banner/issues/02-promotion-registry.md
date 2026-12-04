# 02. 광고 타입 · 레지스트리 · `findPromotion`

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 없음

## 목적

어느 페이지, 어느 자리에 어떤 광고를 보일지 정하는 규칙을 화면과 떨어진 순수 함수로 만든다(스펙 3장). 다른 식재료 광고는 레지스트리에 항목만 더하면 붙는다.

## 할 일

- [x] vitest 먼저: `apps/web/shared/promotions/find.test.ts`
  - `placement`가 광고의 `placements`에 없으면 없음
  - `foodId`(1i) 또는 `varietyId`(P3)가 `targets`에 없으면 없음
  - `on`(YYYY-MM-DD)이 `period` 밖이면 없음. 양 끝 날짜는 포함
  - 여러 개가 맞으면 레지스트리 앞쪽 하나
- [x] `types.ts`, `registry.ts`(타이벡 감귤 하나), `find.ts` 구현
- [x] kg당 환산 함수(`pricePerKg(offer)`, 원 단위 반올림)와 테스트. 문구는 `@workspace/price/format`의 `won` 재사용을 검토
- [x] 레지스트리 검사 테스트: id 중복 없음, `from <= to`, `cta.href`가 https, `targets`의 id가 실제 품종(`findFood`) · 시세 품종 목록에 있는지(시세 쪽은 이름만 확인 가능한 범위에서)
- [x] 기간 끝 안전장치 결정: 정적 페이지라 빌드 때 `on`을 무엇으로 넘길지(빌드 날짜). 끝난 광고가 배포 전까지 남는 문제를 (a) 받아들이고 레지스트리에서 지워 배포, (b) 클라이언트에서 `useSeoulToday()`로 숨김 중 하나로 정해 `## Answer`에 적는다. 기본안 (a) + 끝나는 날 알림은 사람이 챙김
- [x] `docs/project-structure.md`의 shared 목록에 `promotions/`를 더한다

## 완료 기준

- `pnpm --filter web test` 통과, 루트 타입 · 린트 통과.

## Answer

기간 끝 안전장치: **(a)** 빌드 때의 서울 날짜로 고르고, 기간이 끝나면 레지스트리에서 지워 배포한다. 끝난 광고가 다음 배포까지 남을 수 있다는 점은 받아들인다. (b) 클라이언트 숨김은 하이드레이션 뒤에 카드가 사라져 레이아웃이 흔들리므로 하지 않는다. 끝나는 날 확인은 사람이 챙긴다.

## Comments

- 2026-12-04: `apps/web/shared/promotions/`에 `types.ts` · `registry.ts` · `find.ts` · `find.test.ts`(10개)를 더했다. typegen · typecheck · lint(오류 0) · test 통과.
- 주문 링크 `https://m.site.naver.com/2lXIQ`는 사용자가 준 전단의 QR을 판독한 값이다. 판매처 확인은 07.
- 끝 날짜 `2027-02-28`은 귤 제철 끝에 맞춘 임시값이다. 07에서 확정한다.
- 시세 대상 id(`varietyIds`)는 DB 목록이라 테스트에서 확인하지 않았다. 04에서 `/prices/mandarin` 화면으로 확인한다.
- 썸네일 `public/promotions/jeju-namwon-tyvek-mandarin/thumb.jpg`(전단에서 바구니 부분만 자름)는 넣었다. 원본 전단 `poster.webp`는 전화 · 계좌번호가 보여 07 답을 받고 03에서 넣는다. 그 전까지 레지스트리의 `poster` 경로는 파일이 없다.
