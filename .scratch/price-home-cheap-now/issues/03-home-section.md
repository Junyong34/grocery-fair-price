# 03. 시세 홈에 섹션 구현

Status: ready-for-agent
Type: task (AFK)
Blocked by: 01, 02

## 목적

시세 홈에 "평소보다 싼 식재료" 섹션을 02에서 고른 시안대로 넣는다.

## 할 일

- [ ] `apps/web/features/price/home/cheap-section.tsx`(서버 컴포넌트): `findFood(id)?.months.includes(month)`로 `isInSeason`을 만들어 `cheapNow(varieties, isInSeason)`를 부른다. 데이터는 `HomeView`가 이미 받는 `varieties`를 쓰고 새 쿼리를 만들지 않는다
- [ ] 행은 `VarietyRow` + `AddButton`. % 줄과 제철 표시는 `VarietyRow`의 `footer`나 `name` 자리를 먼저 검토하고, 부족할 때만 행을 넓힌다. 다른 목록의 칩 모양은 바꾸지 않는다
- [ ] "더 보기" 펼치기는 작은 클라이언트 잎(`'use client'`)으로만 둔다. 앞 6개는 서버 HTML에 있어야 한다
- [ ] 기준일 줄, 안내(ⓘ, 기존 `Popover` 방식), 빈 상태
- [ ] `home-view.tsx`: 모바일은 최근 본 시세 아래 · 자주 사는 식재료 위, 데스크톱은 오른쪽 열 맨 위(스펙 Q1)
- [ ] `new Date()`를 쓰지 않는다. 제철 달은 `cheapNow`의 기준일에서 얻는다(스펙 1장 마지막 행)
- [ ] `docs/project-structure.md`의 features/price/home 항목에 새 파일을 적는다

## 완료 기준

- 375 · 1280에서 섹션이 02의 시안대로 보이고, 행을 누르면 품종 상세, + 를 누르면 담기가 된다. "더 보기"가 펼쳐진다.
- 빈 상태를 확인한다(예: 테스트용으로 필터 결과를 비운 로컬 확인, 또는 컴포넌트 단위 확인).
- 콘솔 오류 · 하이드레이션 경고 없음. 루트 검사 통과. `verify` 스킬로 증거를 남긴다.
