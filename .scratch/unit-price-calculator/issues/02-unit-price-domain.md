# 02. 단위가격 · A/B 비교 · 시세 비교 순수 함수와 문구

Status: resolved (2026-12-05)
Type: task (AFK)
Blocked by: 01

## 목적

계산기의 모든 판단(단위 환산, 표시 반올림, 두 상품 비교, 품종 시세 비교 상태)을 React 없는 순수 함수로 만든다(스펙 2.1~2.3, Q7~Q10). 이후 품종 상세 "내가 본 가격"도 같은 함수를 쓴다.

## 할 일

- [x] vitest 먼저: `packages/price/src/unit-price.test.ts`
  - 계산식: `g`/`kg`/`ml`/`L`/`m`/수량 단위, 묶음 수(`120g × 5`), `mae`는 10매당, 묶음당 보조 가격
  - 유효성: 0 · 음수 · NaN · 1억 초과 가격은 계산하지 않는다
  - 표시 반올림: 10원 이상은 정수, 10원 미만은 소수 첫째 자리. 판정 · 순위 · 절약률은 반올림 전 값(`1,104.9원` 경계 사례)
  - 단위 전환: 같은 차원은 총량 보존 환산(`1500g → 1.5kg`), 다른 차원은 비움
  - A/B: 같은 물리 차원, 같은 수량 단위만 비교. `10매 vs 10롤`, `g vs ml`, `g vs 개`는 비교 불가. 0.5% 미만 차이는 같음. 절약률 계산
  - 시세 비교: 6종 `baseUnit`의 허용 단위, `1개` 42종 허용 단위 표가 스냅숏의 `unit === "1개"` 전체를 덮는다
  - 상태 6종: `unit_mismatch`, `brand_spread`(`comparesMyPrice` 재사용), `no_usual`, `pack_mismatch`(30구 아닌 계란), `outlier`(1/5 이하 · 5배 이상), `judged`(`verdictOf(rawConverted, …)`)
- [x] `packages/price/src/unit-price.ts` 구현. React · DOM 없음
- [x] `packages/price/src/copy.ts`에 `PRICE_COPY.unitPrice` 문구, 필요한 만큼 `copy.test.ts`
- [x] `docs/project-structure.md`의 `packages/price` 목록에 새 파일

## 메모

- 스펙 2.2의 포기 품종 `albagi-cabbage`는 스냅숏에 없다. 실제 slug는 `baby-napa-cabbage`(알배기배추)다.
- 스냅숏 `1개` 42종: 포기 3(`napa-cabbage`, `baby-napa-cabbage`, `cabbage`), 마리 15(`variety-list.md`의 `1마리`), 장 2(`dried-laver`, `roasted-laver`), 그 외 22.

## 완료 기준

- `pnpm --filter @workspace/price test` 통과, 루트 `pnpm typecheck` · `pnpm lint` · `pnpm test` 통과.

## Comments

2026-12-05 한 일
- 테스트 먼저 `unit-price.test.ts`(30개), 그다음 `unit-price.ts`.
  - 단위 표 `UNITS`(물리 g · kg · ml · L · m, 수량 개 · 구 · 포기 · 마리 · 장 · 매 · 봉 · 팩 · 병 · 캔 · 롤), `INPUT_UNITS`(고르기 순서).
  - `calcUnitPrice` → `UnitPrice { dimension, unit, totalBase, per, raw, perPack, input }`. raw는 `price × per.qty ÷ totalBase`(곱셈 먼저)로 반올림하지 않는다.
  - 입력칸: `sanitizePrice`(쉼표 넣기), `parsePrice`(1억 상한), `sanitizeDecimal` · `parseAmount`("1." 유지), `parsePackCount`, `calcFromText`.
  - `convertAmountOnUnitChange`: 같은 물리 차원은 총량 보존, 다른 차원은 비우고 `cleared: true`(화면이 포커스), 수량 단위끼리는 숫자 유지.
  - `compareItems`: `incomparable` / `same { rawDiff }`(표시값이 같거나 0.5% 미만) / `cheaper { cheaper, savingPct }`.
  - `COUNT_VARIETY_UNITS`(1개 42종 명시: 포기 3 · 마리 15 · 장 2 · 개 22), `allowedUnitsFor`, `varietyUnitLabel`("1포기"), `compareWithVariety` → `{ result, converted, verdict, suggestedUnit, perPiece }`.
- `PRICE_COPY.unitPrice`: 화면 문구, 정적 예시 3개(입력값만, 결과는 계산), 가격표시제 안내 표, 시세 바로가기 제목. `copy.test.ts` 한 묶음, 예시 결과 테스트(2,633 · 277 · 1묶음 2,490 · 계란 B 11%).
- `docs/project-structure.md` `packages/price` 표에 `unit-price.ts`.

스펙과 다르게 정한 것
- 포기 품종 `albagi-cabbage`는 실제 slug `baby-napa-cabbage`로 썼다.
- 쉼표는 용량 입력칸에서도 천 단위 구분으로 보고 지운다("1,500g" → 1500). 유럽식 소수 쉼표("1,5")는 받지 않는다.
- 같은 수량 단위끼리 단위를 바꾸면(개 → 포기) 숫자를 그대로 둔다. 스펙은 물리 차원만 정했다.
- 기준 단위 표에 없는 `baseUnit`은 `unit_mismatch`(바꿀 단위 없음)로 둔다.
- `1개` 품종은 계산기 안에서 실제 단위로 보인다(`varietyUnitLabel`: 배추 "1포기", 김 "1장"). 다른 시세 화면은 그대로 "1개"다.

확인: 루트 `typecheck` · `lint`(오류 0, ui 기존 경고 4) · `test`(price 170) 통과.

04가 알 것 · 확인하지 못한 것
- 판정 문장은 `PRICE_COPY.detail.myPriceAgainstUsual(verdictDiff(pct), won(usual))`, 안내는 `explainVerdict(variety, null).notices`를 화면이 부른다. 여기서 감싸지 않았다.
- 가격표시제 안내의 품목별 단위는 원문과 대조하지 못했다 → 07(`ready-for-human`).
