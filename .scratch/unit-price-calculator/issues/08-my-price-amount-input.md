# 08. 품종 상세 "내가 본 가격"에 용량 입력 붙이기

Status: ready-for-agent
Type: task (AFK)
Blocked by: 02, 04

## 목적

품종 상세(P3)의 "내가 본 가격"은 지금 기준 단위 가격만 받는다. 매장 가격표는 "삼겹살 600g 15,800원"처럼 적혀 있어 사용자가 직접 100g당으로 나눠야 한다. 가격 · 용량 · 단위를 그대로 적으면 기준 단위로 바꿔 판정하게 한다. 스펙 1차 범위가 "바로 다음 후속"으로 정한 일이고, 계산은 02의 순수 함수를 그대로 쓴다(스펙 머리말 · 4장).

## 지금 구조 (2026-12-06)

- `apps/web/features/price/variety-detail/my-price.tsx`: 바텀시트 `MyPriceForm`(원 하나) → zustand `useMyPriceStore { id, price }` → `MyPriceCard`(판정 칩 · 평소가 대비).
- `range-bar.tsx`가 `useMyPrice(id)`로 같은 값을 읽어 범위 막대에 "내가 본" 핀을 그린다(`detailPicture(detail, mine)`). 이 값은 **기준 단위 가격**이어야 한다.
- 견줄 수 있는가는 `comparesMyPrice`(평소가 있음 · 브랜드 편차 없음). 못 견주는 품종은 섹션 자체가 빠진다.

## 할 일

- [ ] vitest 먼저(`packages/price`): 시트 입력 → 핀 값 규칙을 순수 함수로 둔다. 예: `myPriceFromInput(item: UnitPrice, variety)` → `{ comparison: VarietyComparison; pinPrice: number | null }`
  - `judged`일 때만 `pinPrice = converted`(반올림 전 값. 표시만 반올림). `pack_mismatch` · `outlier` · `unit_mismatch`는 핀을 그리지 않는다
  - `brand_spread` · `no_usual`은 지금처럼 섹션이 없으므로 다루지 않는다(기존 `comparesMyPrice` 가드 유지)
  - 기존 동작 보존: 단위를 기준 단위 그대로(예: 100g에 100g, 1개에 1개) 적으면 지금 원 하나 입력과 같은 판정
- [ ] 바텀시트 입력을 넓힌다: 가격(원) · 용량 · 단위. 기본값은 품종의 기준 단위(`varietyUnitLabel` · `allowedUnitsFor`의 첫 단위, 용량은 기준 수량: 100g이면 100 g, 30구면 30 구, 1개 품종이면 1 포기/마리/장/개). 단위 고르기는 `allowedUnitsFor`의 단위만 보인다(품종과 안 맞는 단위를 고를 수 없게)
  - 숫자 입력 규칙은 계산기와 같다(`sanitizePrice`, `sanitizeDecimal`, 단위 바꿀 때 `convertAmountOnUnitChange`)
  - 묶음 수는 이번에 넣지 않는다(시트가 무거워진다). 필요하면 Comments에 근거를 적고 더한다
- [ ] 비교 카드(`MyPriceCard`): 적은 그대로(예: "15,800원 · 600g")와 기준 단위 환산("100g 2,633원")을 함께 보이고, 판정 칩 · 평소가 대비 문장은 지금과 같다. `pack_mismatch` · `outlier`는 판정 대신 계산기와 같은 안내 문구(`PRICE_COPY.unitPrice.variety.packMismatch` · `outlier`)를 쓴다
- [ ] 저장 모양: `useMyPriceStore`에 입력 원값(가격 · 용량 · 단위)과 핀 값을 함께 둔다. "다시 적기"는 적었던 값으로 시트를 연다. 기기에 저장하지 않는 것은 그대로(domain-model 2026-10-19 결정)
- [ ] 문구는 `packages/price/src/copy.ts`의 `PRICE_COPY.detail`(필요하면 `unitPrice`와 공유). "기준 단위로 입력해 주세요" 안내(`myPriceHint`)는 바뀐 동작에 맞게 고친다
- [ ] 계산기(`/unit-price`)로 이어지는 링크가 필요한지 검토한다(예: "두 상품 비교는 단위가격 계산기에서"). 넣으면 `routes.price.unitPrice`, 분석 이벤트는 새로 만들지 않는다
- [ ] `docs/project-structure.md`의 variety-detail · `unit-price.ts` 설명을 고친다

## 지킬 것

- feature 간 import 금지: `variety-detail/`가 `unit-price/`를 import하지 않는다. 공유가 필요한 것은 `packages/price`나 `features/price/components/`로 내린다.
- 색은 Oura 토큰만. 판정 색은 판정 칩 · 판정 문장에만.
- 범위 막대 핀(`range-bar.tsx`)과 카드 판정이 같은 값(반올림 전 환산가)을 쓴다.

## 완료 기준

- `pnpm --filter @workspace/price test` · 루트 `typegen` · `typecheck` · `lint`(오류 0) · `test` 통과.
- 375 · 1280에서 확인(콘솔 에러 · 하이드레이션 경고 없음):
  - 삼겹살(100g): 15,800원 · 600g → 100g 환산 2,633원 · 판정 칩 · 범위 막대 핀
  - 배추(1개 → 1포기): 9,000원 · 2포기 → 1포기 4,500원
  - 계란(30구): 4,980원 · 15구 → 판정 없이 소포장 안내, 핀 없음
  - 600kg처럼 잘못 적으면 `outlier` 안내, 핀 없음
  - 기준 단위 그대로(100g · 1개) 적으면 지금과 같은 판정
- 로컬 Docker DB는 쓸 수 없다. DB를 건드리지 않는 티켓이라 `pnpm db:test`는 필요 없다.

## Comments
