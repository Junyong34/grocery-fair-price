# 08. 품종 상세 "내가 본 가격"에 용량 입력 붙이기

Status: resolved (2026-12-06)
Type: task (AFK)
Blocked by: 02, 04

## 목적

품종 상세(P3)의 "내가 본 가격"은 지금 기준 단위 가격만 받는다. 매장 가격표는 "삼겹살 600g 15,800원"처럼 적혀 있어 사용자가 직접 100g당으로 나눠야 한다. 가격 · 용량 · 단위를 그대로 적으면 기준 단위로 바꿔 판정하게 한다. 스펙 1차 범위가 "바로 다음 후속"으로 정한 일이고, 계산은 02의 순수 함수를 그대로 쓴다(스펙 머리말 · 4장).

## 지금 구조 (2026-12-06)

- `apps/web/features/price/variety-detail/my-price.tsx`: 바텀시트 `MyPriceForm`(원 하나) → zustand `useMyPriceStore { id, price }` → `MyPriceCard`(판정 칩 · 평소가 대비).
- `range-bar.tsx`가 `useMyPrice(id)`로 같은 값을 읽어 범위 막대에 "내가 본" 핀을 그린다(`detailPicture(detail, mine)`). 이 값은 **기준 단위 가격**이어야 한다.
- 견줄 수 있는가는 `comparesMyPrice`(평소가 있음 · 브랜드 편차 없음). 못 견주는 품종은 섹션 자체가 빠진다.

## 할 일

- [x] vitest 먼저(`packages/price`): 시트 입력 → 핀 값 규칙을 순수 함수로 둔다. 예: `myPriceFromInput(item: UnitPrice, variety)` → `{ comparison: VarietyComparison; pinPrice: number | null }`
  - `judged`일 때만 `pinPrice = converted`(반올림 전 값. 표시만 반올림). `pack_mismatch` · `outlier` · `unit_mismatch`는 핀을 그리지 않는다
  - `brand_spread` · `no_usual`은 지금처럼 섹션이 없으므로 다루지 않는다(기존 `comparesMyPrice` 가드 유지)
  - 기존 동작 보존: 단위를 기준 단위 그대로(예: 100g에 100g, 1개에 1개) 적으면 지금 원 하나 입력과 같은 판정
- [x] 바텀시트 입력을 넓힌다: 가격(원) · 용량 · 단위. 기본값은 품종의 기준 단위(`varietyUnitLabel` · `allowedUnitsFor`의 첫 단위, 용량은 기준 수량: 100g이면 100 g, 30구면 30 구, 1개 품종이면 1 포기/마리/장/개). 단위 고르기는 `allowedUnitsFor`의 단위만 보인다(품종과 안 맞는 단위를 고를 수 없게)
  - 숫자 입력 규칙은 계산기와 같다(`sanitizePrice`, `sanitizeDecimal`, 단위 바꿀 때 `convertAmountOnUnitChange`)
  - 묶음 수는 이번에 넣지 않는다(시트가 무거워진다). 필요하면 Comments에 근거를 적고 더한다
- [x] 비교 카드(`MyPriceCard`): 적은 그대로(예: "15,800원 · 600g")와 기준 단위 환산("100g 2,633원")을 함께 보이고, 판정 칩 · 평소가 대비 문장은 지금과 같다. `pack_mismatch` · `outlier`는 판정 대신 계산기와 같은 안내 문구(`PRICE_COPY.unitPrice.variety.packMismatch` · `outlier`)를 쓴다
- [x] 저장 모양: `useMyPriceStore`에 입력 원값(가격 · 용량 · 단위)과 핀 값을 함께 둔다. "다시 적기"는 적었던 값으로 시트를 연다. 기기에 저장하지 않는 것은 그대로(domain-model 2026-10-19 결정)
- [x] 문구는 `packages/price/src/copy.ts`의 `PRICE_COPY.detail`(필요하면 `unitPrice`와 공유). "기준 단위로 입력해 주세요" 안내(`myPriceHint`)는 바뀐 동작에 맞게 고친다
- [x] 계산기(`/unit-price`)로 이어지는 링크가 필요한지 검토한다(예: "두 상품 비교는 단위가격 계산기에서"). 넣으면 `routes.price.unitPrice`, 분석 이벤트는 새로 만들지 않는다
- [x] `docs/project-structure.md`의 variety-detail · `unit-price.ts` 설명을 고친다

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

2026-12-06 한 일
- `packages/price/src/unit-price.ts` (테스트 먼저, `unit-price.test.ts` +7개)
  - `myPriceDefault(variety)`: 시트의 처음 용량 · 단위. 100g → 100 g, 1kg → 1 kg, 10kg → 10 kg, 1L → 1 L, 30구 → 30 구, 1개 → 1 포기 · 마리 · 장 · 개(`allowedUnitsFor` 첫 단위).
  - `myPriceFromInput(item, variety)` → `{ comparison, pinPrice }`. 판정은 `compareWithVariety` 그대로, `pinPrice`는 `judged`일 때만 반올림 전 `converted`. 기준 단위 그대로 적으면 핀 · 판정이 원 하나 입력 때(`detailPicture(detail, price)`)와 같은지 테스트로 묶었다.
- `my-price.tsx`
  - 시트: 가격(원) · 용량·수량 · 단위. 단위는 `allowedUnitsFor`만(하나뿐이면 글자로만: 계란 "구", 김 "장"). 숫자 규칙은 계산기와 같은 `sanitizePrice` · `sanitizeDecimal` · `convertAmountOnUnitChange`(600 g → 0.6 kg). 가격에서 Enter는 용량칸으로(한글 조합 중 Enter는 가로채지 않음). 묶음 수는 넣지 않았다.
  - 카드: 기준 단위가 아닌 값이면 머리에 적은 그대로("내가 본 가격 · 15,800원 · 600g"), 그 아래 "100g 환산 2,633원" + 판정 칩 + 평소가 대비. 기준 단위 그대로 적으면 예전 카드와 같다("내가 본 가격 · 100g", 2,803원). `pack_mismatch` · `outlier`는 칩 · 판정 문장 없이 계산기 문구(`unitPrice.variety.packMismatch` · `outlier`), 계란은 "1구당 332원"도. 판정이 없을 때 왼쪽 띠는 중립 `bg-ash`.
  - 저장 모양: `useMyPriceStore { entry: { id, input } | null }`. "다시 적기"는 적었던 가격 · 용량 · 단위로 시트를 연다. 기기에 저장하지 않는다.
  - `useMyPrice(detail)` → `{ input, result }`. 범위 막대(`range-bar.tsx`)는 `result.pinPrice`를 `detailPicture`에 넘긴다.
  - 계산기 링크: 섹션 안내 문장 끝에 "두 상품은 단위가격 계산기로 견줘 보세요"(`routes.price.unitPrice`). 분석 이벤트는 만들지 않았다. 시트 안에 두면 `overlay-kit` 시트가 이동 뒤에도 남을 수 있어 섹션에 뒀다.
  - 데스크톱에서 시트가 화면 폭을 다 써 입력 줄이 늘어져, 폼만 `max-w-xl`(왼쪽 정렬)로 묶었다. `BottomSheet`는 건드리지 않았다.
- 문구(`PRICE_COPY.detail`): `myPriceHint`를 함수로("가격표의 가격과 용량을 그대로 적으면 100g 기준으로 바꿔 비교해요…"), `myPriceEntered`, `myPriceCalculator`. 가격 · 용량 · 단위 라벨, 오류, 환산 · 1구당 · 안내 문구는 `PRICE_COPY.unitPrice`를 같이 쓴다. 버튼 · 시트 제목의 단위는 `varietyUnitLabel`(배추 "1포기 기준").
- `docs/project-structure.md`: variety-detail `my-price`, `unit-price.ts` 설명.

티켓과 다르게 정한 것
- 스토어에 핀 값을 따로 두지 않고 입력 원값만 둔다. 카드와 핀이 모두 그 값에서 `myPriceFromInput`으로 낸 같은 `converted`를 쓰므로 두 값이 어긋날 수 없다.

확인
- 루트 `next typegen` · `typecheck` · `lint`(오류 0, `ui` 기존 경고 4) · `test`(price 181 · web 383 · seasonal 413 · price-ingest 403) 통과.
- 화면: 다른 세션이 띄운 `next dev`(3000, `OK foreign`)를 그대로 썼다. agent-browser로 직접 입력 · 클릭.
  - 375 · 1280 삼겹살 15,800원 · 600g → "100g 환산 2,633원 · 보통 -5% · 평소가 2,758원", 범위 막대 "내가 본 2,633" 핀.
  - 375 · 1280 배추 9,000원 · 2포기 → "1포기 환산 4,500원 · 비싸요 +43%", 핀 "내가 본 4,500".
  - 375 · 1280 계란 4,980원 · 15구 → 판정 없이 "30구 환산 9,960원 · 1구당 332원" + 소포장 안내, 핀 없음.
  - 375 삼겹살 15,800원 · 600 → 단위 kg(600 → 0.6으로 바뀜) → 다시 600 → "100g 환산 2.6원" + `outlier` 안내, 핀 없음. "다시 적기"가 15,800 · 600 · kg으로 열림.
  - 375 기준 단위 그대로: 삼겹살 2,803원 · 100g → "보통 +2%"(그날 시세 판정과 같음), 핀 2,803 / 배추 4,500원 · 1포기 → 비싸요 +43%, 핀 4,500.
  - 세 품종 새로 열어 두 폭 모두 콘솔 에러 · 하이드레이션 경고 없음, 조작 뒤 콘솔 · 페이지 에러 없음.

하지 않은 것 · 확인하지 못한 것
- `unit_mismatch` 카드는 화면에서 만들 수 없어(시트가 받는 단위만 보인다) 확인하지 않았다. 코드는 계산기 문구로 안내한다.
- 1kg · 10kg · 1L 품종의 시트(처음 값 1 kg · 10 kg · 1 L)는 단위 테스트로만 봤고 화면으로 열어 보지 않았다.
- 실기기 키보드(숫자 · 소수점 키패드)와 실제 OS 한글 입력기는 확인하지 않았다.
- 375에서 `outlier` 안내 "단위(g·kg 등)를 확인해 주세요"가 "를" 앞에서 줄이 바뀐다(`break-keep`과 괄호). 계산기 문구를 같이 쓰므로 고치려면 두 화면을 함께 본다.
- 로컬 Docker DB를 쓸 수 없지만 DB를 건드리지 않아 `pnpm db:test`는 필요 없다.

2026-12-06 데스크톱 시트 위치 고침
- 1280에서 시트는 화면 폭을 다 쓰는데 폼만 `max-w-xl`로 왼쪽에 묶어 내용이 왼쪽으로 쏠려 보였다(사용자 지적). 폼 폭 제한을 빼고, `BottomSheet`에 선택 속성 `narrow`(sm 이상에서 가운데 36rem 패널)를 더해 이 시트에서만 켰다. 다른 시트는 그대로다.
- 1280 가운데 패널 · 375 기존 모양 · 비교하기 후 카드 확인, 콘솔 에러 없음. 루트 `typegen` · `typecheck` · `lint`(오류 0) · `test` 통과.
