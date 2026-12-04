# 시세 홈 "평소보다 싼 식재료"

시세 홈(P1, `/`) 검색 아래에 평소가보다 싼 품종을 모아 보여 주는 섹션을 더한다. 장 보는 사람이 검색하기 전에 "이번 주에 뭘 사면 좋지?"의 답을 바로 얻게 하고, 매일 바뀌는 정보로 홈에 다시 올 이유를 만든다. 작성 2026-12-04.

처음에는 등락률(어제·1주 전 대비)을 검토했다가 접었다. 등락률은 "사도 되나"로 이어지지 않고 KAMIS·뉴스와 겹친다. 평소가 대비 판정은 이미 이 서비스의 중심이고, 새 수집이나 계산 없이 지금 데이터로 만들 수 있다. 질문과 답의 기록은 [grill.md](grill.md)에 있다.

## 0. 먼저 읽을 것

- 루트 `AGENTS.md`의 레이어 표, `apps/web/AGENTS.md`(화면 완료 기준, 분석 이벤트, 오늘 날짜 블록)
- `docs/rules/ticket-workflow.md`: 375 · 1280 확인, 순수 함수 테스트 먼저, 커밋 규칙
- 가격 화면 명세 `.scratch/price-screens/spec.md` (P1 메인, 판정 칩, 행 모양)
- 홈: `apps/web/app/(price)/page.tsx`, `apps/web/features/price/home/home-view.tsx`
- 행 · 칩: `apps/web/features/price/components/variety-row.tsx`, `verdict-chip.tsx`
- 목록 함수 · 문구: `packages/price/src/list.ts`(`pickByIds`, `latestSurveyedOn`), `packages/price/src/copy.ts`(`PRICE_COPY.home`)
- 제철: `packages/seasonal/src/data/foods.ts`(`findFood`, `Food.months`). 품종 상세의 제철 연결 `apps/web/features/price/variety-detail/detail-view.tsx`
- 분석: `apps/web/docs/analytics.md`, `apps/web/shared/analytics/events.ts`

## 1. 결정

| # | 결정 | 근거 |
|---|---|---|
| Q1 | 위치: 최근 본 시세 아래, 자주 사는 식재료 위. 데스크톱은 오른쪽 열 맨 위 | 매일 바뀌는 정보를 고정 목록보다 위에 둔다 |
| Q2 | 넣을 품종: `verdict.kind === "cheap"`이면서 `stale`이 아니고 `meetsMinN !== false`. `confidence`는 보지 않는다 | 오래되거나 표본이 적은 값을 "싸다"고 내세우지 않는다. `confidence`는 운영 DB에서 모두 null(2026-12-03) |
| Q3 | 정렬: 기준일이 속한 달의 제철 품종 먼저, 같은 묶음 안에서는 `verdict.pct` 오름차순(더 싼 것 먼저). 제철 품종에 표시 | 망고 · 호두(수입) 같은 품종보다 제철 품종이 앞에 서고 제철달력과 이어진다 |
| Q4 | 처음 6개, 더 있으면 같은 화면에서 "더 보기"로 펼친다 | 새 페이지 없이 다 볼 수 있고 첫 화면이 짧다 |
| Q5 | 행 대신 **히트맵 타일**(모바일 2열 · 넓은 화면 3열). 타일은 이름 · 제철 표시 · 큰 "▼N%" · 가격과 단위, 모서리에 담기 버튼. 평소 대비 %에 따라 판정 색 진하기 세 단계(30% 이상 · 20% 이상 · 그 아래). 2026-12-04 시안 선택(02)으로 바꿈 | 주식 증시 지도처럼 어디가 많이 싼지 한눈에 들어오고 홈에 다시 올 재미가 있다. 처음 결정은 `VarietyRow` + % 한 줄이었다. 평소가는 타일에서 빼고 상세에서 본다 |
| Q6 | 0개면 섹션을 숨기지 않고 "오늘은 평소보다 싼 식재료가 없어요"를 보여 준다 | 빈 것도 정보다. 섹션이 사라지면 고장으로 보인다 |
| Q7 | 기준일은 섹션에 한 줄. 날짜는 섹션 품종 중 가장 최근 `surveyedOn` | `stale`을 빼므로 행마다 날짜가 거의 같다 |
| Q8 | 제목 "평소보다 싼 식재료" | 무엇과 견준 싼지가 드러난다. "사면 좋은"은 추천처럼 들려 피한다 |
| Q9 | 섹션 노출과 행 클릭을 GA 이벤트로 남긴다 | 섹션이 쓸모 있는지 판단할 근거 |
| Q10 | % 표시는 이 섹션에서만(타일의 큰 숫자). 판정 칩은 두지 않는다. 섹션 안내(ⓘ)에 "최근 3 조사일 기준"을, 머리 둘째 줄에 "진할수록 평소보다 더 싸요"를 적는다. 다른 목록은 칩에 판정 단어만 두는 지금 원칙을 유지 | 섹션 안은 모두 "싸요"라 %가 없으면 행끼리 구별되는 정보가 없다. `verdict-chip.tsx` 원칙(커밋 `f3022c1`)이 걱정한 오해는 안내로 막는다 |
| — | "이번 달 제철"의 달은 서버 시계가 아니라 Q7 기준일의 달 | 홈은 `getSeoulToday()`를 쓰지 않는다. 기준일과 같은 날짜를 써서 안내 줄과 어긋나지 않는다. 월초 하루 이틀은 지난달 기준이 된다 |

## 2. 동작

### 섹션 자리와 모양

- 모바일(375): 제목 · 검색 → 최근 본 시세 → **평소보다 싼 식재료** → 자주 사는 식재료 → 상품 판매가 → 다운로드.
- 데스크톱(1280): 오른쪽 열에서 자주 사는 식재료 위.
- 섹션은 자주 사는 식재료와 같은 모양의 카드로, 두 카드를 세로로 놓는다.
- 머리: 첫 줄 제목 "평소보다 싼 식재료" + 안내(ⓘ), 둘째 줄 "12월 3일 시세 기준 · 진할수록 평소보다 더 싸요". 안내에는 판정의 근거(평소가 대비, 최근 3 조사일 기준)와 Q2의 거르는 조건을 사용자 말로 적는다.
- 타일: 이름, 제철 품종이면 골드 알약 "12월 제철", 큰 "▼N%"(N은 `verdict.pct`의 절댓값), "2,000원 · 1개". 타일을 누르면 품종 상세, 모서리 + 는 담기. 진하기 세 단계와 글자색 · 크기는 [02 Answer](issues/02-section-design.md#answer).
- 7개 이상이면 6개 아래에 카드 폭 "더 보기 (N)" 버튼. 누르면 같은 자리에서 나머지가 펼쳐지고 버튼이 "접기"로 바뀐다.
- 0개면 머리 첫 줄(제목 · ⓘ)과 "오늘은 평소보다 싼 식재료가 없어요" 한 줄. 기준일 줄은 숨긴다.

### 고르는 규칙

1. `listVarieties()`가 준 `VarietySummary` 중 `verdict.kind === "cheap" && !stale && meetsMinN !== false`만 남긴다.
2. 기준일 = 남은 품종 중 가장 최근 `surveyedOn`(`latestSurveyedOn`). 남은 품종이 없으면 null.
3. 기준일의 달에 제철인 품종(`findFood(variety.id)?.months`에 그 달이 있음) 묶음이 먼저, 나머지가 뒤.
4. 각 묶음 안은 `verdict.pct` 오름차순. 같으면 이름순(`localeCompare("ko")`)으로 순서를 고정한다.

2026-12-03 운영 데이터로 보면 12월 제철인 브로콜리 · 대파가 먼저, 그다음 홍고추 -36%, 쪽파 -32%, 토마토 -29% … 순서다.

### 분석 이벤트

- `price_cheap_view`: 섹션이 뷰포트에 처음 들어올 때 페이지당 한 번. 매개변수 `item_count`(섹션 품종 수, 0 포함).
- `price_cheap_click`: 섹션의 행을 눌러 품종 상세로 갈 때. 매개변수 `variety_id`(품종 slug), `position`(1부터).
- 담기 버튼은 세지 않는다.

## 3. 구조

| 층 | 자리 | 하는 일 |
|---|---|---|
| Domain | `packages/price/src/list.ts`에 `cheapNow(rows, isInSeason)` | 1~4 규칙. 제철 여부는 `(id: string, month: number) => boolean`으로 받는다. `packages/price`는 같은 층인 `packages/seasonal`을 import하지 않는다 |
| Domain | `packages/price/src/copy.ts`의 `PRICE_COPY.home` | 제목, 기준일 줄, 범례, 안내, % 문구(읽기용 문장 · 큰 숫자), 빈 상태, 더 보기 · 접기, 제철 표시 문구 |
| Domain | `packages/price/src/list.ts`에 진하기 단계 함수(예: `cheapLevel`) | 평소 대비 %를 1 · 2 · 3단계로(30 · 20 경계). 테스트 먼저 |
| Design system | `packages/ui/src/styles/globals.css` | 2단계 타일 바탕 토큰(예: `--color-verdict-cheap-mid`, `verdict-cheap`과 `canvas`의 혼합) |
| Feature | `apps/web/features/price/home/cheap-section.tsx`(서버) + 펼치기 · 노출 이벤트만 클라이언트 잎 | `findFood`로 `isInSeason`을 만들어 `cheapNow`에 넘기고 타일 격자로 그린다(`VarietyRow`는 쓰지 않고 `AddButton`은 쓴다) |
| Feature | `home-view.tsx` | 섹션을 Q1 자리에 둔다. 데스크톱 오른쪽 열 구성 조정 |
| App shared | `apps/web/shared/analytics/events.ts` | 이벤트 2개, 매개변수 3개(`item_count`, `variety_id`, `position`) |

`cheapNow`가 돌려줄 모양(스케치):

```ts
type CheapNow = {
  /** 섹션 기준일. 고른 품종이 없으면 null */
  asOf: string | null
  /** 정렬된 전체. 화면이 앞 6개와 나머지로 나눈다 */
  rows: { variety: VarietySummary; inSeason: boolean }[]
}
```

- 새 쿼리, 새 라우트, DB 변경이 없다. 데이터는 홈이 이미 받는 `varieties`다.
- 페이지 캐시 정책은 지금 홈과 같다.

## 4. 바꾸지 않는 것

- 판정 계산, 판정 구간, 평소가, 수집, DB 스키마
- 다른 목록(자주 사는 식재료, 검색, 담은 품종)의 판정 칩. 판정 단어만 보여 주는 원칙 유지
- 자주 사는 식재료 목록(`FEATURED_IDS`)
- 등락률(어제 · 1주 전 대비)은 만들지 않는다
- "평소보다 비싼 식재료"와 대체 품종 추천은 이번 범위가 아니다

## 5. 티켓

| # | 티켓 | 막힘 |
|---|---|---|
| 01 | [`cheapNow` 순수 함수와 문구](issues/01-cheap-now-pure.md) | 없음 |
| 02 | [섹션 시안 비교와 선택](issues/02-section-design.md) | 없음 |
| 03 | [시세 홈에 섹션 구현](issues/03-home-section.md) | 01, 02 |
| 04 | [노출 · 클릭 분석 이벤트](issues/04-analytics-events.md) | 03 |
| 05 | [GA 맞춤 정의 등록과 운영 확인](issues/05-ga-register.md) | 04 |
