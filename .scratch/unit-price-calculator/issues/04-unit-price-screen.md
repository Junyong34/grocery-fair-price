# 04. `/unit-price` 라우트 · 셸 · SEO 등록과 단일 흐름 계산기 화면

Status: ready-for-agent
Type: task (AFK)
Blocked by: 02, 03

## 목적

가격 · 용량 입력만으로 단위가격을 보이고, 같은 입력에서 품종 시세 비교와 상품 B 비교를 붙이는 화면을 만든다(스펙 Q1 · Q2 · Q12~Q14, 2.3 · 2.4).

## 할 일

- [ ] `shared/routes.ts`에 `routes.price.unitPrice = "/unit-price"`
- [ ] `shell/screens.ts`에 `sub / pinned`, `shell/menus.ts`의 `"시세"` `also`에 등록(+ 해당 테스트)
- [ ] `seo/pages.ts` 색인 등록, 섹션 `"prices"`. `seo/titles.ts`에 `unitPriceSeo()`(설명 120자 이내) + `titles.test.ts`
- [ ] `app/(price)/unit-price/page.tsx`: `createMetadata`, `BreadcrumbList` JSON-LD만, `UnitPriceView`
- [ ] `features/price/unit-price/`
  - `unit-price-view.tsx`: 서버 틀, 정적 SEO 안내(예시 3개 계산식 · 결과, 가격표시제 단위 기준 · 출처, 시세 바로가기), 시세 영역만 `<Suspense>`
  - `calculator-client.tsx`: 단일 흐름 상태, 모바일 상단 고정 요약 바, 데스크톱 2열(오른쪽 `sticky`)
  - `item-card.tsx`, `variety-compare-section.tsx`(초성 · 별칭 검색, 키보드 · IME), `ab-summary.tsx`
- [ ] 입력값은 `localStorage` · URL에 저장하지 않는다. 예시 버튼은 클라이언트 상태만 채운다
- [ ] DB 장애 격리: 시세 조회가 실패해도 제목 · 계산기 · 예시가 렌더된다
- [ ] `docs/project-structure.md`에 라우트 · feature 폴더

## 완료 기준

- 루트 검사(`typegen`, `typecheck`, `lint`, `test`) 통과. `pages.test.ts` 가드 통과.
- 375(고정 요약 · 키보드 가림) · 1280에서 화면 확인, 콘솔 오류 · 하이드레이션 경고 없음. 한글 IME로 품종 검색 확인.
- DB 장애 격리 확인(시세 조회를 일부러 실패시켜 계산기가 남는지).

## Comments
