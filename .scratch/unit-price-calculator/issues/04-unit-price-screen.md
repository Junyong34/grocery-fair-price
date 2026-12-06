# 04. `/unit-price` 라우트 · 셸 · SEO 등록과 단일 흐름 계산기 화면

Status: resolved (2026-12-06)
Type: task (AFK)
Blocked by: 02, 03

## 목적

가격 · 용량 입력만으로 단위가격을 보이고, 같은 입력에서 품종 시세 비교와 상품 B 비교를 붙이는 화면을 만든다(스펙 Q1 · Q2 · Q12~Q14, 2.3 · 2.4).

## 할 일

- [x] `shared/routes.ts`에 `routes.price.unitPrice = "/unit-price"`
- [x] `shell/screens.ts`에 `sub / pinned`, `shell/menus.ts`의 `"시세"` `also`에 등록(+ 해당 테스트)
- [x] `seo/pages.ts` 색인 등록, 섹션 `"prices"`. `seo/titles.ts`에 `unitPriceSeo()`(설명 120자 이내) + `titles.test.ts`
- [x] `app/(price)/unit-price/page.tsx`: `createMetadata`, `BreadcrumbList` JSON-LD만, `UnitPriceView`
- [x] `features/price/unit-price/`
  - `unit-price-view.tsx`: 서버 틀, 정적 SEO 안내(예시 3개 계산식 · 결과, 가격표시제 단위 기준 · 출처, 시세 바로가기), 시세 영역만 `<Suspense>`
  - `calculator-client.tsx`: 단일 흐름 상태, 모바일 상단 고정 요약 바, 데스크톱 2열(오른쪽 `sticky`)
  - `item-card.tsx`, `variety-compare-section.tsx`(초성 · 별칭 검색, 키보드 · IME), `ab-summary.tsx`
- [x] 입력값은 `localStorage` · URL에 저장하지 않는다. 예시 버튼은 클라이언트 상태만 채운다
- [x] DB 장애 격리: 시세 조회가 실패해도 제목 · 계산기 · 예시가 렌더된다
- [x] `docs/project-structure.md`에 라우트 · feature 폴더

## 완료 기준

- 루트 검사(`typegen`, `typecheck`, `lint`, `test`) 통과. `pages.test.ts` 가드 통과.
- 375(고정 요약 · 키보드 가림) · 1280에서 화면 확인, 콘솔 오류 · 하이드레이션 경고 없음. 한글 IME로 품종 검색 확인.
- DB 장애 격리 확인(시세 조회를 일부러 실패시켜 계산기가 남는지).

## Comments

2026-12-06 한 일
- 등록: `routes.price.unitPrice`, `screens.ts`(sub / pinned), `menus.ts` "시세" `also`, `pages.ts`(색인, 섹션 `prices`), `titles.ts` `unitPriceSeo()`(설명 81자). 각 테스트(`screens` · `menus` · `titles` · `pages`의 정적 페이지 수)도 고쳤다.
- `app/(price)/unit-price/page.tsx`: `createMetadata`, `BreadcrumbList`만.
- `features/price/unit-price/`
  - `unit-price-view.tsx`(서버): 제목 · 계산기 · 예시 3개(계산식과 결과를 서버 HTML에) · 가격표시제 표 · 시세 바로가기. 품종 선택기와 바로가기만 `<Suspense>` + `try/catch`.
  - `calculator-client.tsx`: 데스크톱 2열(오른쪽 결과 `sticky top-24`), 모바일 헤더 아래 고정 요약 바(`sticky top-14`). 요약은 화면에 바로, `role=status`는 800ms 뒤 한 번.
  - `item-card.tsx`(가격 `numeric` · 용량 `decimal` · 단위 묶음 선택 · 묶음 수), `ab-summary.tsx`(A · B 결과, "더 저렴"은 `bg-gold-soft text-espresso`), `variety-compare-section.tsx`(콤보박스 + 상태별 카드), `example-button.tsx`, `unit-price-store.ts`(zustand, 저장하지 않음).
- `packages/price`: 선택기 검색 재료 `calculatorSearchIndex`(검증된 행 안의 별칭 · 카테고리만), 용량 표시 `formatAmount`. 테스트 먼저.

확인 (`verify` 스킬, 증거는 세션 scratchpad `verify/unit-price/`)
- 이 폴더의 `next dev`가 다른 세션에서 3107번으로 떠 있었고 `titles.ts`의 옛 모듈을 들고 있어(`unitPriceSeo is not a function`) 쓰지 못했다. 남의 서버라 끄지 않고 `next build` + `next start -p 3210`으로 확인했다(Next 16은 dev와 build 출력 폴더가 달라 함께 돈다). `/unit-price`는 정적(○, 1시간).
- 375 · 1280 첫 화면, 콘솔 에러 · 하이드레이션 경고 없음.
- 375: 15,800원 · 600g → "100g당 2,633원", 초성 "ㅅㄱㅅ" → 삼겹살 · 수입 삼겹살 후보, Enter로 고름 → "100g 환산 2,633원 · 보통 -4% · 평소가 2,750원", 요약 "100g당 2,633원 · 보통".
- 1280: 계란 예시 넣기 → "1구당 332원 / 297원, B가 11% 더 저렴해요"(B에 "더 저렴"). 계란 고름(↓↑ Enter) → `pack_mismatch` "30구 환산 9,960원 · 1구당 332원". 삼겹살 + 구 → `unit_mismatch`.
- 애호박 + 300g → "애호박 시세는 '개' 기준이에요" → "개 단위로 바꾸기" → 용량 비움 · 포커스(`unit-price-a-amount`) → 1 입력 → "보통 +6%". "다른 식재료" → 검색칸 포커스(처음엔 포커스가 빠져 effect로 고침).
- g → kg: 1500 → 1.5, 결과 그대로.
- DB 장애 격리: 두 로더에 임시로 오류를 던지게 빌드 → 계산기 · 예시 · 안내는 그대로, 선택기 자리는 "지금은 시세를 불러오지 못했어요…", 바로가기는 빠짐, 콘솔 에러 없음. 임시 코드는 되돌렸다(백업과 diff 없음).
- 루트 `typegen` · `typecheck` · `lint`(오류 0) · `test` 통과.

하지 않은 것 · 확인하지 못한 것
- 실제 OS 한글 입력기 조합(IME)은 확인하지 못했다. agent-browser는 글자를 바로 넣어 조합 이벤트가 없다. 코드는 `isComposing` · `keyCode 229`일 때 키를 가로채지 않는다. 실기기(iOS · 안드로이드 키보드)로 한 번 봐 주면 좋다.
- 모바일 실기기 키보드가 올라온 상태의 고정 요약 바는 브라우저 폭 375로만 봤다.
- 운영 ISR 재검증 때 DB가 실패하면 로더의 대체 화면이 최대 1시간 캐시될 수 있다(`priceVarietyPath`와 같은 방식). 스펙 Q12의 "계산기는 깨지지 않음"을 우선했다.
- 결과 카드의 비교 줄(`bg-gold-soft`)이 버튼과 같은 색이라 눌리는 것처럼 보일 수 있다. 사용자 피드백을 보고 정한다.

2026-12-06 디자인 개선

- 상품 입력에 매트 배경을 적용하고 입력칸 테두리 대비를 높였다. 결과에는 큰 숫자와 낮은 그림자를 쓰고, 빈 모바일 요약에는 계산 결과 라벨과 줄표를 표시했다.
- 상품 A/B 절약률은 구분선 아래에 표시하고, 더 저렴한 상품의 골드 배지를 유지했다. 예시의 계산식과 단위가격을 두 줄로 배치하고 가격표시제 표의 단위 열을 오른쪽에 맞췄다.
- 기존 개발 서버에서 375px과 1280px로 수정 전후 화면을 촬영했다. 15,800원·600g 입력, 계란 예시 적용과 비교 닫기, 삼겹살 초성 선택, 애호박 단위 불일치와 단위 변경 후 입력칸 포커스를 확인했다. 두 폭의 스크롤 고정 위치와 모션 줄이기 설정도 확인했다. 콘솔 오류와 하이드레이션 경고는 없었다.
- `typegen`, `typecheck`, `lint`(오류 0), `test`를 통과했다. 실제 OS 한글 입력기와 모바일 키보드는 확인하지 않았으며 Docker DB 검사는 실행하지 않았다.

2026-12-06 실사용 흐름 및 디자인 2차 개선

- 상품 A의 가격과 용량을 먼저 받는다. 묶음 수는 접어 두고, 단위가격이 생기면 옆 상품과 평소 시세를 견주는 버튼을 함께 보여 준다. 가격 입력에서 Enter로 용량에 이동하며, 용량에서 Tab으로 단위를 고를 수 있다.
- 1280px에서는 입력과 결과를 같은 시작선의 1:1 열에 놓고 결과를 고정한다. 375px에서는 상품 A, 결과, 추가 비교 순서다. 시세를 고르면 모바일 포커스가 판정 카드에 간다.
- 결과와 모바일 요약의 결론에 시세 판정 대상이 상품 A임을 표시한다. 단위 불일치 시에는 입력 단위를 바꾸는 버튼을 판정 자리에 둔다. 새로 계산하면 세션에서 직전 입력과 품종 선택을 한 번 되돌릴 수 있다.
- 크림 바탕 위에 입력은 밝은 크림, 결과는 연한 골드를 쓴다. 예시, 가격표시제 표, 시세 바로가기는 아래에서 보조 정보로 묶는다. 글자는 기본 13·16·18·22·36px로 맞추고, 데스크톱의 큰 제목과 단위가격만 40px로 표시한다.
- 렌더링 색의 WCAG 대비를 확인했다. 연한 골드 위 결과는 6.17:1, 입력 테두리는 3.72:1, 골드의 더 저렴 배지는 7.03:1이다. 보통 칩은 3.90:1에서 6.06:1로 올라갔다.
- 기존 서버에서 두 폭 모두 단계별 뷰포트를 촬영했다. 새로 계산·되돌리기, 접힌 묶음 수, 단위 변경 포커스와 두 고정 위치를 확인했다. 320px에서는 비교 금액을 세로로 쌓아 자리수가 끊기지 않게 했다.
- `typegen`, `typecheck`, `lint`(오류 0), `test`를 통과했다. 실제 모바일 키보드와 OS 한글 입력기는 미검증이고 Docker DB 검사는 생략했다.

2026-12-06 입력과 비교 흐름 개선

- 상품 카드의 가격, 용량·수량, 단위를 한 줄에 놓고 상품 A 카드에서 바로 비교를 열 수 있게 했다. 상품 B는 처음 열 때 상품 A의 단위를 받는다. 375px에서는 첫 가격 입력칸이 306px에서 246px로 올라갔다.
- 모바일 상단 헤더에 단위가격이나 비교 요약을 표시한다. 예시를 넣으면 계산 결과에 초점을 옮긴다. 하위 헤더가 보일 때 숨겨진 공용 메뉴는 Tab 순서에서 빠진다.
- 375px과 1280px에서 가격 입력, 두 상품 비교, 묶음 수, 시세 검색, 예시 적용, 초기화와 되돌리기를 확인했다. 320px에서는 긴 결과가 화면 밖으로 넘치지 않았다. 콘솔 오류와 하이드레이션 경고는 없었다.
- 루트에서 `typegen`, `typecheck`, `lint`, `test`를 통과했다.
- 개발 서버의 Lighthouse 접근성 점수는 100점이었다. 계산기 영역을 axe-core로 검사했을 때 위반은 없었다. 실제 기기 키보드, OS 한글 조합 입력, 운영 빌드 성능은 확인하지 않았다.
