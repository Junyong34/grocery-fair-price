# 03. 시세 홈에 섹션 구현

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 01, 02

## 목적

시세 홈에 "평소보다 싼 식재료" 섹션을 02에서 고른 시안대로 넣는다.

## 할 일

- [x] `apps/web/features/price/home/cheap-section.tsx`(서버 컴포넌트): `findFood(id)?.months.includes(month)`로 `isInSeason`을 만들어 `cheapNow(varieties, isInSeason)`를 부른다. 데이터는 `HomeView`가 이미 받는 `varieties`를 쓰고 새 쿼리를 만들지 않는다
- [x] 행은 `VarietyRow` + `AddButton`. % 줄과 제철 표시는 `VarietyRow`의 `footer`나 `name` 자리를 먼저 검토하고, 부족할 때만 행을 넓힌다. 다른 목록의 칩 모양은 바꾸지 않는다
- [x] "더 보기" 펼치기는 작은 클라이언트 잎(`'use client'`)으로만 둔다. 앞 6개는 서버 HTML에 있어야 한다
- [x] 기준일 줄, 안내(ⓘ, 기존 `Popover` 방식), 빈 상태
- [x] `home-view.tsx`: 모바일은 최근 본 시세 아래 · 자주 사는 식재료 위, 데스크톱은 오른쪽 열 맨 위(스펙 Q1)
- [x] `new Date()`를 쓰지 않는다. 제철 달은 `cheapNow`의 기준일에서 얻는다(스펙 1장 마지막 행)
- [x] `docs/project-structure.md`의 features/price/home 항목에 새 파일을 적는다

## 완료 기준

- 375 · 1280에서 섹션이 02의 시안대로 보이고, 행을 누르면 품종 상세, + 를 누르면 담기가 된다. "더 보기"가 펼쳐진다.
- 빈 상태를 확인한다(예: 테스트용으로 필터 결과를 비운 로컬 확인, 또는 컴포넌트 단위 확인).
- 콘솔 오류 · 하이드레이션 경고 없음. 루트 검사 통과. `verify` 스킬로 증거를 남긴다.

## Comments

2026-12-04 한 일 (02 Answer의 E · 히트맵 타일을 따름. "행은 `VarietyRow`" 줄은 02가 타일로 대체)
- `features/price/home/cheap-section.tsx`(서버): `findFood`로 `isInSeason`을 만들어 `cheapNow`를 부르고, 머리(제목 · ⓘ · 기준일 · 범례), 타일, 빈 상태를 그린다. 제철 달은 `asOf`의 달.
- `features/price/home/cheap-grid.tsx`(`'use client'`): 격자와 "더 보기 (N) · 접기". 앞 6개는 서버 HTML에 있고, 나머지는 펼칠 때 붙인다.
- 타일: 전체가 상세 링크, `AddButton`은 링크 밖 형제로 오른쪽 위에 둔다. 링크 읽기용 이름은 `PRICE_COPY.home.cheap.tileLabel`.
- 진하기: `packages/price`의 `cheapLevel(pct)`(30 · 20 경계, 테스트 먼저). 가운데 단계 바탕은 새 토큰 `--color-verdict-cheap-mid`(globals.css).
- 01 문구 변경(02 Answer): `legend`, `less`, `pctShort`, `inSeason(month)`, `tileLabel`, `info`에 색 설명 한 줄.
- `home-view.tsx`: 섹션과 자주 사는 식재료를 한 열로 묶었다(모바일 gap-9, 데스크톱 오른쪽 열 gap-6).

확인 (`verify`, 다른 세션이 띄운 3000번 서버, 증거는 세션 scratchpad `verify/cheap/`)
- 375 · 1280 스크린샷: 모바일은 검색 아래 · 자주 사는 식재료 위, 데스크톱은 오른쪽 열 맨 위. 콘솔 에러 · 하이드레이션 경고 없음.
- 더 보기 (8) → 타일 14개 · "접기" · `aria-expanded=true`, 접기 → 6개. 브로콜리 담기 → `price:basket`에 들어가고 "브로콜리 빼기"로 바뀜. ⓘ 안내 4줄. 홍고추 타일 → `/prices/red-chili`.
- 빈 상태: `varieties={[]}`로 잠깐 바꿔 "오늘은 평소보다 싼 식재료가 없어요"만 보이는 것을 확인하고 되돌림.
- 루트 typecheck · lint(오류 0, ui 스크립트 기존 경고 4) · test 통과.

하지 않은 것 · 확인하지 못한 것
- 실제 토큰으로 글자 대비를 다시 재지 않았다(02 시안 측정값: 3단계 흰 글자 5.89:1 등). 스크린샷상 읽기는 문제없어 보인다.
- 최근 본 시세가 있는 상태(모바일에서 섹션 위에 붙는 자리)는 기록이 없는 새 세션이라 보지 못했다. 자리는 코드상 `RecentPills` 바로 뒤다.
- 분석 이벤트는 04.

2026-12-27 남은 확인(시험 데이터로 `HomeView`를 띄운 임시 화면, 확인 뒤 지움)
- 글자 대비를 실제 토큰으로 쟀다: 가장 낮은 값이 2단계 타일의 % · 가격 글자 5.35:1이고, 3단계 흰 글자는 5.89:1이다. 모두 4.5:1을 넘는다.
- 최근 본 시세가 있을 때 자리: 375는 최근 본 시세 → 이 섹션 → 자주 사는 식재료 순서, 1280은 최근 본 시세가 왼쪽 열, 이 섹션이 오른쪽 열 맨 위. 가로 넘침 없음.
- 운영(jangbol.kr) 첫 HTML에 섹션이 나온다: "12월 24~26일 시세 기준", 타일 6개, "더 보기 (8)".
