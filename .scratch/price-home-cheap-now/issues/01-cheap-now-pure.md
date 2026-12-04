# 01. `cheapNow` 순수 함수와 문구

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 없음

## 목적

시세 홈 섹션이 어떤 품종을 어떤 순서로 보여 줄지 정하는 규칙(스펙 2장 "고르는 규칙")을 화면과 떨어진 순수 함수로 만든다. 섹션 문구도 한곳에 둔다.

## 할 일

- [x] vitest 먼저: `packages/price/src/list.test.ts`에 `cheapNow` 테스트
  - 싸요가 아닌 것, `stale`, `meetsMinN === false`는 빠진다. `meetsMinN === null`은 남는다
  - 기준일 = 남은 품종 중 가장 최근 `surveyedOn`. 남은 것이 없으면 `asOf: null`, `rows: []`
  - 기준일의 달로 `isInSeason`을 부른다. 제철 묶음이 먼저, 묶음 안은 `verdict.pct` 오름차순, 같으면 이름순
  - `inSeason` 값이 행마다 붙는다
- [x] `packages/price/src/list.ts`에 `cheapNow(rows, isInSeason)` 구현. `isInSeason: (id: string, month: number) => boolean`. `packages/seasonal`을 import하지 않는다
- [x] `packages/price/src/copy.ts`의 `PRICE_COPY.home`에 문구를 더하고 `copy.test.ts`에 필요한 만큼 테스트
  - 제목 "평소보다 싼 식재료"
  - 기준일 줄: `(date) => "12월 3일 시세 기준"` 꼴 (`monthDay` 재사용 검토)
  - % 줄: `(pct) => "평소보다 N% 싸요"` (N은 절댓값)
  - 안내: 평소가 대비 판정, 최근 3 조사일 기준, 오래된 시세 · 표본이 적은 품종은 뺀다
  - 빈 상태 "오늘은 평소보다 싼 식재료가 없어요", 더 보기 `(n) => "더 보기 (n)"`, 제철 표시 문구
- [x] `docs/project-structure.md`에 새 export가 목록으로 적혀 있으면 함께 고친다

## 완료 기준

- `pnpm --filter @workspace/price test` 통과, 루트 검사(타입 · 린트) 통과.
- 2026-12-03 운영 데이터와 같은 모양의 표본으로 브로콜리 · 대파가 앞에 오는 테스트가 있다.

## Comments

2026-12-04 한 일
- `packages/price/src/list.ts`에 `cheapNow(rows, isInSeason)`와 `CheapNow` 타입. `packages/seasonal`은 import하지 않는다. 기준일의 달(`asOf`의 월)로 `isInSeason`을 부른다.
- `pct`가 null인 싸요(스키마상 가능, 실제로는 없을 것)는 묶음 맨 뒤로 보낸다. 스펙에 없던 경우라 정해 둔 것.
- `PRICE_COPY.home.cheap`: `title`, `asOf(iso)`, `info`(3줄), `pct(pct)`, `inSeason`("제철"), `empty`, `more(n)`.
- 기준일 줄은 스펙대로 "12월 3일 시세 기준"으로 썼다. `monthDay`("12/3")는 다른 화면과 모양이 달라 쓰지 않았다.
- `docs/project-structure.md`의 `list.ts` 줄에 `cheapNow`를 더했다.

확인: `pnpm --filter @workspace/price test` 130개 통과, 루트 `pnpm typecheck` · `pnpm lint` 통과. 브로콜리 · 대파가 앞에 오는 표본 테스트 있음.

하지 않은 것 · 03이 알 것
- 제철 표시 문구("제철")와 % 줄을 칩과 함께 둘지는 02 시안 선택에 따라 바뀔 수 있다. 바뀌면 03에서 `copy.ts`를 고친다.
- `info` 문구는 ⓘ 안에 넣을 초안이다. 문장 수 · 길이는 02 시안에서 맞춘다.
