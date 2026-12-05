# 02. 단위가격 · A/B 비교 · 시세 비교 순수 함수와 문구

Status: ready-for-agent
Type: task (AFK)
Blocked by: 01

## 목적

계산기의 모든 판단(단위 환산, 표시 반올림, 두 상품 비교, 품종 시세 비교 상태)을 React 없는 순수 함수로 만든다(스펙 2.1~2.3, Q7~Q10). 이후 품종 상세 "내가 본 가격"도 같은 함수를 쓴다.

## 할 일

- [ ] vitest 먼저: `packages/price/src/unit-price.test.ts`
  - 계산식: `g`/`kg`/`ml`/`L`/`m`/수량 단위, 묶음 수(`120g × 5`), `mae`는 10매당, 묶음당 보조 가격
  - 유효성: 0 · 음수 · NaN · 1억 초과 가격은 계산하지 않는다
  - 표시 반올림: 10원 이상은 정수, 10원 미만은 소수 첫째 자리. 판정 · 순위 · 절약률은 반올림 전 값(`1,104.9원` 경계 사례)
  - 단위 전환: 같은 차원은 총량 보존 환산(`1500g → 1.5kg`), 다른 차원은 비움
  - A/B: 같은 물리 차원, 같은 수량 단위만 비교. `10매 vs 10롤`, `g vs ml`, `g vs 개`는 비교 불가. 0.5% 미만 차이는 같음. 절약률 계산
  - 시세 비교: 6종 `baseUnit`의 허용 단위, `1개` 42종 허용 단위 표가 스냅숏의 `unit === "1개"` 전체를 덮는다
  - 상태 6종: `unit_mismatch`, `brand_spread`(`comparesMyPrice` 재사용), `no_usual`, `pack_mismatch`(30구 아닌 계란), `outlier`(1/5 이하 · 5배 이상), `judged`(`verdictOf(rawConverted, …)`)
- [ ] `packages/price/src/unit-price.ts` 구현. React · DOM 없음
- [ ] `packages/price/src/copy.ts`에 `PRICE_COPY.unitPrice` 문구, 필요한 만큼 `copy.test.ts`
- [ ] `docs/project-structure.md`의 `packages/price` 목록에 새 파일

## 메모

- 스펙 2.2의 포기 품종 `albagi-cabbage`는 스냅숏에 없다. 실제 slug는 `baby-napa-cabbage`(알배기배추)다.
- 스냅숏 `1개` 42종: 포기 3(`napa-cabbage`, `baby-napa-cabbage`, `cabbage`), 마리 15(`variety-list.md`의 `1마리`), 장 2(`dried-laver`, `roasted-laver`), 그 외 22.

## 완료 기준

- `pnpm --filter @workspace/price test` 통과, 루트 `pnpm typecheck` · `pnpm lint` · `pnpm test` 통과.

## Comments
