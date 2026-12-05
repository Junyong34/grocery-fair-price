# 단위가격 계산기 (`/unit-price`)

마트 가격표의 가격과 용량·수량을 입력하면 **100g당·100ml당·1개당 단위가격**을 바로 계산하고, 같은 입력으로 **두 상품(A vs B) 비교**와 **장볼날 평소가 판정**까지 한 흐름에서 확인하는 독립 도구 페이지다.

- 초안 작성: 2026-12-05
- 1차 개정: 2026-12-05 (GPT-6.2-Sol · Claude Opus 5.5 병렬 리뷰 반영 및 열린 결정 확정)

> **1차 범위**: 독립 계산기 페이지(`/unit-price`)만 먼저 구현한다. 기존 품종 상세의 "내가 본 가격"(`my-price.tsx`)에 용량 입력을 붙이는 작업은 바로 다음 후속 범위로 두되, 순수 계산 로직(`packages/price/src/unit-price.ts`)과 기준 단위 표(`packages/price/src/base-units.ts`)는 처음부터 양쪽이 공유하도록 설계한다.

## 0. 먼저 읽을 것

- 루트 `AGENTS.md`(레이어 방향, feature 간 import 금지, Oura 토큰), `apps/web/AGENTS.md`(375·1280 확인, 캐시, 분석 이벤트, `new Date()` 금지)
- `docs/rules/ticket-workflow.md`: 티켓별 검증 후 `main` 커밋, 순수 함수 테스트 먼저
- 용어: `grocery-price/GLOSSARY.md` (`기준 단위`의 `_Avoid_`에 `단위가격`이 있어 티켓 01에서 용어 구분을 정리한다)
- 가격 도메인: `packages/price/src/schema.ts`, `verdict.ts`, `detail-picture.ts`(`comparesMyPrice`), `verdict-copy.ts`(`explainVerdict`), `search.ts`(`searchVarieties`), `copy.ts`(`myPriceAgainstUsual`)
- 기준 단위 원본: `packages/price-ingest/src/catalog/types.ts`(`BASE_UNITS`, `baseUnitLabel`), `packages/price-ingest/src/catalog/snapshot.json`
- 가격 데이터 경계: `apps/web/features/price/data/price-source.ts`, `db-source.ts`, `queries/list-varieties.ts`, `queries/queries.db.test.ts`
- 셸 · SEO · 경로 · 분석: `apps/web/shared/routes.ts`, `shared/shell/screens.ts`, `shared/shell/menus.ts`, `shared/shell/sub-header.tsx`, `shared/seo/pages.ts`, `shared/seo/titles.ts`, `shared/analytics/events.ts`, `apps/web/docs/seo.md`, `apps/web/docs/analytics.md`

## 1. 결정

| # | 결정 | 근거 |
|---|---|---|
| Q1 | 경로는 `/unit-price`(`routes.price.unitPrice`), 라우트 그룹은 `(price)` | 주제를 경로에서 바로 드러내고, 나중에 다른 계산기(김장·차례상 등)가 생겨도 겹치지 않는다 |
| Q2 | **탭을 두지 않는 단일 흐름**: 가격·용량 입력만으로 즉시 단위가격을 계산하고, 같은 입력에서 ① 식재료 선택으로 시세 비교, ② `+ 다른 상품 비교`로 상품 B 비교를 선택적으로 붙인다 | 검색 유입자("100g당 얼마야?")가 품종 선택 없이 첫 입력만으로 결과를 얻고, 재입력 없이 장볼날 시세 비교로 자연스럽게 이어진다 |
| Q3 | 1차 상품 비교는 **최대 2개(A vs B) 고정** | 3~4개 확장은 1차 복잡도만 키운다 |
| Q4 | 1차 입력은 **실제 결제 총액(원) ÷ 받은 총량(개별 용량 × 묶음 수)**으로 확정. `1+1`·`2+1` 자동 배수 토글은 2차로 미룬다 | 행사 적용이 끝난 총액·총량과 1개 정가가 섞여 중복 할인 오계산이 날 위험이 크다 |
| Q5 | 마트 웹사이트 URL 파싱과 한 줄 붙여넣기 파서는 모두 1차에서 제외한다 | URL 파싱은 봇 차단·ADR 0001 충돌, 텍스트 파서는 `searchVarieties` 역매칭 부재와 `"100g당 1,580원"` 함정 등 예외 처리 비용이 크다 |
| Q6 | 기준 단위 표(`BASE_UNITS`: `100g`, `1kg`, `10kg`, `1개`, `30구`, `1L`)를 `packages/price/src/base-units.ts`로 내려 단일 출처로 공유한다 | 정규식 파싱 대신 실제 스냅숏 6종을 계약으로 고정하고, `price-ingest`도 같은 표를 참조한다 |
| Q7 | **물리 단위(`weight`, `volume`, `length`)와 수량 단위(`count`)를 엄격히 분리**한다. 수량 단위는 라벨(의미)이 같을 때만 비교하고, `근`·`단`·`망`·`손`·`판`은 1차 입력 단위에서 뺀다 | `10매 vs 10롤` 비교, `구운김 1봉 = 1장` 같은 오판정을 원천 차단한다. 사용자가 확인한 수량(`600g`, `2마리`, `30구`)을 직접 입력하게 한다 |
| Q8 | 시세 비교에서 `baseUnit === "1개"`인 42개 품종은 **품종별 허용 수량 단위**를 명시 매핑한다(배추: `개`·`포기`, 수산 마리 품종: `개`·`마리`, 마른김·구운김: `장`, 그 외: `개`) | 스냅숏에 `1개`로 합쳐진 42개 품종의 실제 의미(포기·마리·장·개)를 화면과 검증에서 안전하게 구분한다 |
| Q9 | 기존 판정 정책을 그대로 따른다: `comparesMyPrice()` 재사용(`priceSpread === "brand"` 4종과 `usual <= 0`은 판정 안 함), **계란(`30구`) 소포장**은 환산가·시세까지만 표시, **평소가의 1/5 이하 또는 5배 이상**이면 판정 대신 단위 확인 경고 | 기존 상세가 막은 브랜드 편차(쌀 등) 판정을 계산기가 다시 여는 모순과 단위 오입력(`600kg`) 오판정을 막는다 |
| Q10 | **판정·순위·절약률은 반올림 전 내부 환산값으로 계산**하고, 원 단위 반올림(`Math.round`)은 표시 단계에만 적용한다 | 표시용 반올림값을 `verdictOf()`에 넣으면 경계값(`1,104.9원 → 1,105원`)에서 판정이 뒤집힌다 |
| Q11 | 데이터 로딩: `PriceSource`에 `listCalculatorVarieties()`(`"use cache"`, `cacheLife("hours")`)를 추가하고 `varietyDetailSchema.pick(...)`으로 `band`·`priceSpread`·`sampleSize`·`basis`·`verdict`까지 읽는다. 검색 대상과 별칭 필터도 이 검증된 행 집합에서 만든다 | DB 스키마·배치 변경 없이 `comparesMyPrice`, `verdictOf`, `explainVerdict(..., null).notices`를 그대로 재사용하고, `searchIndex()`와의 행 불일치를 막는다 |
| Q12 | **장애 격리**: `/unit-price`에서 제목·기본 단위가격 계산기·정적 예시는 시세 DB 조회와 독립적으로 렌더하고, 시세 비교 영역만 `<Suspense>`로 분리한다 | DB 캐시 미스나 일시 오류가 오프라인 계산기까지 막지 않게 한다 |
| Q13 | 셸 · 홈 진입: `screens.ts`에 `sub / pinned`, `menus.ts`의 `"시세"` 탭 `also`에 등록. 시세 홈(`/`) 왼쪽 열의 `상품 판매가`와 `DownloadsCard` 사이에 한 줄 링크를 둔다(링크 컴포넌트는 `features/price/home/` 안에 둔다) | 홈의 검색·시세 우선순위를 해치지 않으면서 포장 상품 비교와 맥락을 잇고, feature 간 import 금지 규칙을 지킨다 |
| Q14 | SEO: `pages.ts` 색인 등록(섹션 `"prices"`), `titles.ts` 120자 이내 설명, JSON-LD는 `BreadcrumbList`만 포함(`WebApplication` 제외). 입력값은 `localStorage`·URL 쿼리에 저장하지 않는다 | 리치 결과 평점 요건이 있는 `WebApplication`은 1차에서 빼고, 정적 예시 계산식·결과와 가격표시제 안내·시세 링크를 서버 HTML에 남긴다 |
| Q15 | 분석 이벤트는 4개(`unit_price_calc`, `unit_price_variety_result`, `unit_price_variety_click`, `unit_price_entry_click`)로 최소화하고, 새 매개변수 1개(`calc_result`)만 GA 맞춤 정의에 등록한다 | 기존 `REGISTERED_PARAMS`(`item_count`, `variety_id`, `placement`)를 최대한 재사용해 운영 부담을 줄인다 |

## 2. 동작

### 2.1 단위 모델과 계산식

```ts
export type PhysicalDimension = "weight" | "volume" | "length"
export type UnitDimension = PhysicalDimension | "count"

export type PhysicalUnit = "g" | "kg" | "ml" | "L" | "m"
export type CountUnit = "ea" | "gu" | "pogi" | "mari" | "jang" | "mae" | "bong" | "pack" | "bottle" | "can" | "roll"
export type InputUnit = PhysicalUnit | CountUnit

export type PriceItemInput = {
  /** 실제 결제 총액(원). 양수 */
  price: number
  /** 낱개(또는 단일 포장) 용량·수량. 양수(소수 허용: 예 1.5kg, 1.8L) */
  amount: number
  unit: InputUnit
  /** 묶음 수량(정수 ≥ 1, 기본 1). 물리 단위일 때만 적용(예: 120g × 5 = 600g). 수량 단위에서는 1로 고정하거나 곱셈 수량으로 처리 */
  packCount: number
}
```

#### 계산과 표시 규칙

1. **내부 총량(`totalBase`)**:
   - `weight`: `amount × (unit === "kg" ? 1000 : 1) × packCount` (내부 단위 `g`)
   - `volume`: `amount × (unit === "L" ? 1000 : 1) × packCount` (내부 단위 `ml`)
   - `length`: `amount × packCount` (내부 단위 `m`, 두 상품 비교에서 화장지·랩·호일용)
   - `count`: `amount × packCount` (내부 단위: 선택한 `CountUnit` 그대로 유지)
2. **내부 기준 단위가격(`rawUnitPrice`) — 반올림하지 않음**:
   - `weight` → `100g당`: `(price / totalBase) * 100`
   - `volume` → `100ml당`: `(price / totalBase) * 100`
   - `length` → `10m당`: `(price / totalBase) * 10`
   - `count` → `1[단위]당`: `price / totalBase` (단, `mae`는 `10매당` `(price / totalBase) * 10` 표시)
   - `packCount > 1`이면서 물리 단위(`weight`/`volume`/`length`)이면 보조 정보로 **`1개(묶음)당` 가격**(`price / packCount`)을 함께 표시한다.
3. **표시 반올림 정책**:
   - 도구 표시 정책: 기본은 1원 미만 반올림(`Math.round`). 단, `rawUnitPrice < 10`이면 소수 첫째 자리까지 표시한다(예: `8.4원`).
   - **판정(`verdictOf`)·A/B 순위·절약률에는 반드시 `rawUnitPrice`(반올림 전 값)를 사용**한다.

#### 입력 유효성과 단위 전환 동작

- 가격 입력: `inputMode="numeric"`, 쉼표(`15,800`) 허용, `0`·음수·빈 값·비정상 과대값(`> 100,000,000`)은 계산하지 않는다.
- 용량 입력: `inputMode="decimal"`, 소수 입력 중간 상태(`"1."`)를 깨뜨리지 않는다. `0`·음수·빈 값은 계산하지 않는다.
- 묶음 수량: `inputMode="numeric"`, 빈 값이면 `1`로 간주, `1` 미만은 무시.
- 단위 변경 시 동작:
  - 같은 물리 차원 내 전환(`g ↔ kg`, `ml ↔ L`)은 **기존 총량을 보존해 숫자를 자동 환산**한다(예: `1500g → 1.5kg`).
  - 다른 차원으로 전환(`g → 개`, `g → ml`)하면 기존 숫자를 새 단위로 오해하지 않도록 **용량 입력을 비우고 포커스**한다.

### 2.2 장볼날 `BASE_UNITS` 공유와 품종 시세 비교

#### 실제 기준 단위 6종 (`packages/price/src/base-units.ts`)

`packages/price-ingest/src/catalog/types.ts`의 `BaseUnit`, `BASE_UNITS`, `baseUnitLabel`을 `packages/price/src/base-units.ts`로 옮기고 `price-ingest`는 여기서 re-export한다.

| `BaseUnit` | `base_unit` | `base_unit_qty` | 차원 | 허용 입력 단위 |
|---|---|---:|---|---|
| `"100g"` | `"g"` | 100 | `weight` | `g`, `kg` |
| `"1kg"` | `"g"` | 1000 | `weight` | `g`, `kg` |
| `"10kg"` | `"g"` | 10000 | `weight` | `g`, `kg` |
| `"1L"` | `"ml"` | 1000 | `volume` | `ml`, `L` |
| `"30구"` | `"ea"` | 30 | `count` | `gu` |
| `"1개"` | `"ea"` | 1 | `count` | 품종별 허용 표 참조 |

#### `baseUnit === "1개"` 품종(스냅숏 42종)의 허용 수량 단위 표

스냅숏에 `1개`로 합쳐진 품종은 실제 단위가 다르므로 `packages/price/src/unit-price.ts`에 품종별 허용 수량 단위를 둔다(테스트가 스냅숏의 `unit === "1개"` 전체가 매핑됐는지 검증한다).

- **포기 품종** (`napa-cabbage`, `albagi-cabbage`, `cabbage`): `pogi`(기본 표시), `ea`
- **마리 품종** (수산 생선·오징어·새우·전복 등 `variety-list.md`의 `1마리` 품종): `mari`(기본 표시), `ea`
- **장 품종** (`dried-laver`, `roasted-laver` — 마른김·구운김): **`jang`만 허용** (`개`·`봉` 입력 시 오판정 차단)
- **그 외 `1개` 품종** (애호박·오이·사과·배·수박 등): `ea`

> **알려진 한계**: `멸치액젓`처럼 실제 소비자는 `ml`로 보지만 카탈로그 기준 단위가 `100g`인 품종은 `ml` 입력 시 `unit_mismatch`로 안내한다(밀도 차이로 자동 환산하지 않음).

#### 시세 비교 상태별 노출 계약

품종 선택기는 `searchVarieties()`([search.ts](file:///Users/devpark/workspace/devpark/grocery-fair-price/packages/price/src/search.ts))를 재사용하며, **검증된 `CalculatorVariety` 목록에서만 검색 대상과 별칭 결과를 구성**한다. 선택기 행과 결과 카드에는 **`품종명 · 규격 · 기준 단위`**(예: `한우 등심 · 1+등급 · 100g`, `계란 · 일반란 · 30구`)를 함께 보여 주어 규격 혼동을 막는다.

환산값(반올림 전): `rawConverted = (price / totalBase) * baseUnitSpec.base_unit_qty`

| 상태 (`calc_result`) | 조건 | 환산 단가 | 평소가 판정 | 안내 문구 / 행동 | 상세 링크 |
|---|---|---:|---:|---|---|
| `unit_mismatch` | 입력 단위가 품종 허용 단위에 없음 | 표시(입력 기준) | 숨김 | `"애호박 시세는 '개' 기준이에요"` + `[개 단위로 바꾸기]` 버튼 | `애호박 시세 보기 →` |
| `brand_spread` | `variety.priceSpread === "brand"` (`comparesMyPrice`가 `false`) | 표시(기준 단위) | 숨김 | `explainVerdict(variety, null).notices`의 브랜드 편차 안내 + 최근 시세 | `쌀 시세 보기 →` |
| `no_usual` | `variety.usual == null \|\| variety.usual <= 0` | 표시(기준 단위) | 숨김 | `"평소가 데이터가 부족해 판정 전이에요"` + 최근 시세 | `[품종명] 시세 보기 →` |
| `pack_mismatch` | `baseUnit === "30구"`이고 `totalBase !== 30` | 표시(`30구` 환산 + `1구당`) | 숨김 | `"장볼날 시세는 30구 기준이라 소포장은 환산가만 보여 드려요"` + 최근 시세 | `계란 시세 보기 →` |
| `outlier` | `rawConverted <= usual / 5 \|\| rawConverted >= usual * 5` | 표시(기준 단위) | 숨김 | `"평소가와 차이가 너무 커요. 단위(g·kg 등)를 확인해 주세요"` | `[품종명] 시세 보기 →` |
| `judged` | 위 예외 없음 | 표시(기준 단위) | **표시** (`verdictOf(rawConverted, usual, band)`) | `PRICE_COPY.detail.myPriceAgainstUsual(verdictDiff(verdict.pct), won(usual))` + 최근 시세 + `explainVerdict(variety, null).notices`(`stale`·`fewSamples`) | `[품종명] 시세 보기 →` |

- `stale` 안내는 정적/캐시 화면이므로 `explainVerdict(variety, null)`로 호출한다(`new Date()` 사용 금지).
- 상세 링크 문구는 참가격 판매가가 없는 품종도 있으므로 `"판매처 보기"`를 쓰지 않고 **`"[품종명] 시세 보기"`**로 통일한다.

### 2.3 두 상품 비교 (상품 A vs 상품 B)

단일 흐름에서 `+ 다른 상품과 비교` 버튼을 누르면 상품 B 입력 카드가 열린다(닫기로 다시 단건 모드로 복귀).

1. **비교 가능 조건**:
   - 둘 다 같은 `PhysicalDimension`(`weight`, `volume`, `length`) → 공통 기준 단위(`100g당`, `100ml당`, `10m당`)로 비교.
   - 둘 다 `count`이면서 **같은 `CountUnit` 라벨**(예: 둘 다 `개`, 둘 다 `롤`, 둘 다 `매`) → 같은 단위로 비교.
   - 그 외(`g vs ml`, `g vs 개`, `매 vs 롤`, `120g × 5봉지 vs 5봉지`) → 각 카드의 단위가격은 각각 표시하되 비교 요약에 **`"서로 다른 단위는 직접 비교할 수 없어요"`**를 안내한다.
2. **순위 · 절약률 · 동률**:
   - 비교 기준은 반올림 전 `rawUnitPrice`.
   - 절약률: `savingPct = Math.round(((expensive - cheap) / expensive) * 100)`.
   - 표시 단가가 같거나 `rawUnitPrice` 차이가 0.5% 미만이면 `"두 상품의 단위가격이 같아요"`로 표시(내부 차이가 미세하게 있으면 소수 첫째 자리로 보조 표시).
   - 더 싼 상품 강조 배지(`더 저렴`)는 평소가 판정 색(`verdict-cheap`)과 의미를 섞지 않도록 **비판정 Oura 강조 톤(`bg-gold-soft text-espresso`)**을 사용한다.

### 2.4 화면 구성 · 모바일 UX · 정적 SEO 콘텐츠

- 폭과 셸: `.price-page`(모바일 최대 640px, 데스크톱 최대 960px). 모바일은 `SubHeader`(`‹ · 단위가격 계산기`, 직접 진입 시 홈 `/` fallback).
- **모바일(375) 키보드 가림 방지**: 입력칸 위쪽에 **고정 1줄 결과 요약 바**(유효 입력 시 `100g당 2,633원 · 보통` 또는 `B가 18% 더 저렴`)를 띄우고, 상세 결과·시세 카드는 입력 바로 아래에 둔다.
- **데스크톱(1280) 2열 배치**: 왼쪽(입력: 상품 A, 선택적 품종 선택기, 선택적 상품 B) · 오른쪽(실시간 결과 + 시세 비교 카드, `sticky`).
- **접근성**: 연속 타이핑 중 스크린리더가 숫자 한 자리마다 전체 카드를 읽지 않도록 결과 요약 `aria-live`는 완료·디바운스된 문장만 노출하고, 품종 선택기는 키보드 화살표·Enter·Escape 및 한글 조합(IME) 입력을 검증한다.
- **정적 SEO 안내 섹션** (서버 컴포넌트로 렌더, DB 장애와 무관하게 항상 출력):
  1. **자주 비교하는 예시 3가지** (예: 삼겹살 600g 15,800원, 우유 900ml × 2팩 4,980원, 계란 15구 4,980원 vs 30구 8,900원): 계산식과 결과를 서버 HTML에 그대로 두고, `[계산기에 넣어보기]` 버튼만 클라이언트 상태에 값을 채운다(URL `searchParams` 미사용).
  2. **단위가격 표시 기준 안내**: 산업통상자원부 고시 `가격표시제 실시요령` 제8조·별표 2 기준으로 품목별 단위(신선식품·면류·두부 100g, 햄·치즈 10g, 우유·음료 100ml, 참기름·식초 10ml, 롤 화장지 10m 등)를 출처와 함께 정리한다. 도구 표시 정책(10원 미만 소수 첫째 자리)은 별도 한 줄로 구분한다.
  3. **자주 찾는 식재료 시세 바로가기**: 검증된 계산기 품종 중 `FEATURED_IDS` 교집합의 품종 상세 링크.

### 2.5 분석 이벤트

`apps/web/shared/analytics/events.ts`에 등록한다. 연속 타이핑 중복을 막기 위해 세션 내 마지막으로 보낸 `(item_count, variety_id, calc_result)`와 같으면 재전송하지 않는다(디바운스 800ms + 직전 키 중복 제거). 원시 가격·용량 입력값은 보내지 않는다.

| 이벤트 | 발생 시점 | 매개변수 | GA 등록 필요 |
|---|---|---|---|
| `unit_price_calc` | 유효 단위가격이 처음 산출되거나 단건↔2상품 비교로 전환되어 완료될 때 | `item_count` (`1` \| `2`) | 기존 등록됨 |
| `unit_price_variety_result` | 품종이 선택되고 시세 비교 상태가 산출될 때 | `variety_id`, `calc_result` (`"judged"` \| `"no_usual"` \| `"brand_spread"` \| `"unit_mismatch"` \| `"pack_mismatch"` \| `"outlier"`) | `calc_result`만 신규 등록(사람 티켓) |
| `unit_price_variety_click` | 결과 카드의 `[품종명] 시세 보기` 클릭 시 | `variety_id` | 기존 등록됨 |
| `unit_price_entry_click` | 시세 홈(`/`)의 단위가격 계산기 진입 링크 클릭 시 | `placement` (`"price-home"`) | 기존 등록됨 |

## 3. 구조

| 층 | 자리 | 하는 일 |
|---|---|---|
| Domain | `packages/price/src/base-units.ts` (+ `.test.ts`) | `BaseUnit`, `BASE_UNITS`, `baseUnitLabel`, `lookupBaseUnit` 단일 출처. `packages/price-ingest/src/catalog/types.ts`는 여기서 re-export하고, 스냅숏 전수 검증 테스트 추가 |
| Domain | `packages/price/src/schema.ts`, `types.ts` | `calculatorVarietySchema`, `CALCULATOR_VARIETY_KEYS`, `CalculatorVariety` |
| Domain | `packages/price/src/unit-price.ts` (+ `.test.ts`) | 단위 차원·환산, `1개` 42개 품종 허용 단위 표, `calcUnitPrice`, `comparePriceItems`, `compareWithVariety`(`comparesMyPrice`·`verdictOf`·`outlier`·`pack_mismatch` 포함). React·DOM 없음 |
| Domain | `packages/price/src/copy.ts` | `PRICE_COPY.unitPrice` |
| Docs | `grocery-price/GLOSSARY.md` | `단위가격` 용어 정의 추가 및 `기준 단위` `_Avoid_` 충돌 해소 |
| Data | `apps/web/features/price/data/queries/list-calculator-varieties.ts` (+ `queries.db.test.ts`) | `price.current_judgment`에서 `CALCULATOR_VARIETY_KEYS`만 읽어 `calculatorVarietySchema` 검사(어긋난 행 로그 후 제외) |
| Data | `apps/web/features/price/data/price-source.ts`, `db-source.ts` | `listCalculatorVarieties()` 추가 (`"use cache"`, `cacheLife("hours")`), 별칭 읽기 재사용 |
| Feature | `apps/web/features/price/unit-price/` | `unit-price-view.tsx`(서버 틀 + 정적 SEO 안내 + 시세 `<Suspense>` 경계), `calculator-client.tsx`(단일 흐름 상태 + 상단 고정 요약), `item-card.tsx`(가격·용량·단위·묶음 입력), `variety-compare-section.tsx`(초성·별칭 선택 + 시세 판정 카드), `ab-summary.tsx`(A vs B 결과) |
| Home | `apps/web/features/price/home/home-view.tsx` | 왼쪽 열 `상품 판매가`와 `DownloadsCard` 사이에 한 줄 진입 링크 추가(`unit-price/` import 금지) |
| Route | `apps/web/app/(price)/unit-price/page.tsx` | 메타데이터(`unitPriceSeo`) · `BreadcrumbList` JSON-LD · `UnitPriceView` 렌더. 시세 조회 실패가 계산기 전체를 깨뜨리지 않도록 경계 분리 |
| Shared | `apps/web/shared/routes.ts`, `shell/screens.ts`, `shell/menus.ts`, `seo/pages.ts`, `seo/titles.ts`, `analytics/events.ts` | 경로, `sub / pinned`, `"시세"` `also`, 색인 등록(섹션 `"prices"`), 120자 이내 SEO 설명, 분석 이벤트 |

`CalculatorVariety` 스키마:

```ts
export const calculatorVarietySchema = varietyDetailSchema.pick({
  id: true,
  name: true,
  item: true,
  category: true,
  spec: true,
  baseUnit: true,
  price: true,
  usual: true,
  verdict: true,
  band: true,
  surveyedOn: true,
  sampleSize: true,
  stale: true,
  meetsMinN: true,
  basis: true,
  priceSpread: true,
})
```

- 새 DB 마이그레이션과 수집 배치 변경이 없다.
- 페이로드 크기(검증된 행 수 × 16필드)는 티켓 03 구현 시 실제 직렬화 바이트를 측정해 기록한다.

## 4. 바꾸지 않는 것

- 기존 품종 상세의 `MyPriceSection`(`my-price.tsx`) UI (바로 다음 후속 범위)
- DB 스키마, 판정 계산식(`verdict.ts`), 수집 파이프라인
- 마트 웹사이트 URL 서버 fetch/크롤링, 한 줄 붙여넣기 파서(2차)
- `1+1`·`2+1` 자동 배수 토글(2차), 3~4개 상품 비교(2차)
- 차원이 다른 품종(예: `1개` vs `600g`)의 자동 추정 환산 (`환산 기준` 검증 후 2차)
- `WebApplication` JSON-LD

## 5. 구현 티켓

각 티켓은 독립적으로 테스트·검증(`pnpm test`, 화면 티켓은 375/1280 확인)을 통과한 뒤 `main`에 커밋한다(`docs/rules/ticket-workflow.md`).

| # | 티켓 | 막힘 | 완료 기준 핵심 |
|---|---|---|---|
| 01 | `BASE_UNITS` 공유(`packages/price/src/base-units.ts`)와 용어집(`GLOSSARY.md`) 정리 | 없음 | `price-ingest`와 `price`가 같은 `BASE_UNITS` 사용, 스냅숏 전수 테스트 통과 |
| 02 | `packages/price` 단위가격·A/B 비교·시세 비교 순수 함수와 문구 (`unit-price.ts`, `copy.ts`) | 01 | 반올림 전 판정, 6종 `baseUnit`, `1개` 42종 허용 단위, `comparesMyPrice`·`pack_mismatch`·`outlier`·`10매 vs 10롤` 단위 테스트 통과 |
| 03 | `CalculatorVariety` 스키마와 `listCalculatorVarieties()` DB 쿼리 | 01 | `web_reader` 로컬 `pnpm db:test` 통과(정상 행·누락 키·빈 목록), 직렬화 크기 실측 |
| 04 | `/unit-price` 라우트·셸·SEO 등록 및 단일 흐름 계산기 화면 | 02, 03 | `routes`·`screens`·`menus`·`pages.ts`·`titles.ts`·`BreadcrumbList` 포함, `pnpm test` 가드 통과, DB 장애 격리 확인, 375(키보드·고정 요약)·1280·한글 IME 검증 |
| 05 | 시세 홈(`/`) 왼쪽 열 진입 링크 추가 | 04 | `home/` 안에서만 링크 추가(레이어 경계 유지), 375/1280 확인 |
| 06 | 분석 이벤트 등록 및 GA 맞춤 정의 확인 | 04, 05 | `events.ts`·`events.test.ts` 통과 + `calc_result` GA 맞춤 정의 등록(사람 확인) |
