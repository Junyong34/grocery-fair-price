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
