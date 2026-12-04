# 품종 상세 광고 카드(산지 직송)

> 완료 (2026-12-04): 티켓 01~07 resolved. 광고가 끝나면(2027-02-28 뒤) `registry.ts`에서 항목을 지우고 배포한다.

제철 품종 상세(1i, `/seasonal/foods/[food]`)와 시세 품종 상세(P3, `/prices/[variety]`)에 판매처 광고 카드 하나를 넣는다. 첫 광고는 제주 서귀포 남원 "주연이네 농장"의 타이벡 감귤이고, 귤(`mandarin`) 두 페이지에 보인다. 다른 식재료의 구매 링크도 같은 틀에 데이터만 더해 붙인다. 작성 2026-12-04.

장볼날은 "이 값이 평소보다 싼가"를 판정하는 서비스다. 광고는 판정의 중립성을 해치지 않는 자리와 표시로만 넣는다. 이 원칙이 아래 결정 대부분의 근거다.

## 이슈 목록

| # | 제목 | 상태 | 선행 |
|---|---|---|---|
| 01 | 광고 카드 시안 비교와 선택 | resolved | — |
| 02 | 광고 타입 · 레지스트리 · `findPromotion` | resolved | — |
| 03 | 광고 카드와 1i 제철 상세 배치 | resolved | 01, 02 |
| 04 | P3 시세 상세 배치 | resolved | 03 |
| 05 | 광고 노출 · 클릭 이벤트 | resolved | 02 |
| 06 | 귤 원고에 "타이벡 귤" 정보 단락 | resolved | — |
| 07 | 광고주 관계 · 게재 조건 확인 | resolved | — |

## 0. 먼저 읽을 것

- 루트 `AGENTS.md` 레이어 표, `apps/web/AGENTS.md`(화면 완료 기준, 오늘 날짜, 분석 이벤트, 바텀시트)
- `docs/rules/ticket-workflow.md`: 375 · 1280 확인, 순수 함수 테스트 먼저, 커밋 규칙
- 색 조합과 중첩: `apps/web/DESIGN.md` "장볼날 공통 색상 조합"
- 1i: `apps/web/app/seasonal/foods/[food]/page.tsx`, `apps/web/features/seasonal/food-detail/food-detail.tsx`(시트 `@sheet/(.)foods/[food]`도 같은 본문)
- P3: `apps/web/app/(price)/prices/[variety]/page.tsx`, `apps/web/features/price/variety-detail/detail-view.tsx`
- 분석: `apps/web/shared/analytics/events.ts`, `tracked-link.tsx`, `apps/web/docs/analytics.md`
- SEO: `apps/web/shared/seo/titles.ts`(`foodSeo`, `varietySeo`), `apps/web/docs/seo.md`
- 귤 원고: `packages/seasonal/content/foods/fruit-01.md`의 `mandarin` 절(이미 "노지·타이벡·비가림" 언급이 있다)

## 1. 결정

| # | 결정 | 근거 |
|---|---|---|
| D1 | 카드 맨 위에 "광고" 표시를 늘 단다. 지인 · 가족 농장이어도 단다 | 경제적 이해관계가 있는 추천은 표시 대상이다(공정위 추천 · 보증 심사지침). 판정 서비스의 신뢰를 지킨다 |
| D2 | 광고 가격에 판정(싸요 · 보통 · 비싸요)을 붙이지 않는다. kg당 환산만 보인다 | 판정이 광고를 보증하는 것처럼 읽히면 안 된다. kg당 환산은 계산일 뿐이라 중립적이다 |
| D3 | 1i 자리: 원고 본문(+ 대표 산지) 아래, 관련 명절 위 | 고르는 법 · 보관법을 다 읽은 뒤 "사러 가기"로 이어진다 |
| D4 | P3 자리: 추이 섹션과 "제철 시기" 링크 아래, 이 품종 상품 묶음 위. 판정 카드 · 시세 범위 · 어디서 섹션 근처에는 두지 않는다 | 판정을 다 본 뒤에 보인다. "어디서"는 조사 데이터라 광고와 섞지 않는다 |
| D5 | 포스터 원본은 카드에 넣지 않는다. 카드는 HTML 글자로 그리고, 원본은 "전단 크게 보기" 시트에서만 보인다 | 375에서 포스터 글자는 읽히지 않는다. 그림 속 글자는 검색엔진이 읽지 못한다 |
| D6 | 링크는 `rel="sponsored noopener"`, 새 탭. 광고 상품에 `Product` · `Offer` JSON-LD를 넣지 않는다 | 구조화 데이터는 페이지의 주 내용(제철 · 시세)을 설명해야 한다 |
| D7 | 계좌번호 · 전화번호는 HTML에 쓰지 않는다. 주문 행동은 판매처의 주문 링크(네이버 폼) 하나 | 크롤링되어 퍼진다. 행동이 하나여야 고르기 쉽다 |
| D8 | 광고 데이터는 `apps/web/shared/promotions/`의 정적 TS 레지스트리. DB · 어드민은 광고가 4개를 넘을 때 다시 본다 | 1i(seasonal)와 P3(price) 두 feature가 함께 쓰므로 app shared 층이다. 지금 하나뿐이라 DB는 과하다 |
| D9 | 광고는 기간(`from`~`to`)이 있다. 정적 페이지라 서버가 오늘을 모르므로, 카드를 기간의 오늘 표시 키(`TodayShow`, `periodTodayKeys`)로 감싸 브라우저가 첫 그리기 전에 켠다. 기간이 끝난 광고는 레지스트리에서 지우고 배포한다 | 1i는 서버가 오늘을 계산하지 않는다(`apps/web/AGENTS.md`). 키 방식은 깜빡임 · 하이드레이션 불일치가 없고 날짜 단위로 정확하다(03에서 바꿈) |
| D10 | "타이벡"은 품종이 아니라 규격(재배 방식)이다. 새 품종 · 별칭을 만들지 않는다 | `grocery-price/GLOSSARY.md` "규격"(재배 방식) |
| D11 | 검색 노출은 키워드 나열이 아니라 귤 원고에 "타이벡 귤" 정보 단락을 더하는 것으로 한다. `<title>` 패턴(`귤 제철 시기 · …`)은 바꾸지 않는다 | 키워드 나열은 검색엔진 스팸 정책 위반이다. 제목을 바꾸면 기존 유입이 흔들린다 |
| D12 | 노출과 클릭을 GA 이벤트로 남긴다 | 광고를 계속할지, 다른 식재료로 넓힐지의 근거 |

## 2. 동작

### 카드 모양

01에서 정했다(2026-12-04): 본문은 컴팩트 카드(A), 1i 바텀시트 안은 한 줄 배너(C), 카드의 보조 버튼과 한 줄 배너는 가격표(B)와 원본 전단을 바텀시트로 연다. 자세한 구성은 `issues/01-card-design.md` `## Answer`. 모든 모양에 아래가 들어간다.

- 머리: "광고" 표시 · 판매처 이름 · 지역(제주 서귀포 남원)
- 제목(예: "고당도 타이벡 감귤 산지 직송")과 한두 문장 본문
- 가격: 규격(선물용 · 가정용 · 주스용)과 무게별 값, kg당 환산. 배송비 포함 여부와 출발 요일
- 행동: "네이버 폼으로 주문" 하나(주된 행동), "전단 크게 보기"(보조, 바텀시트)
- 각주: "판매처가 직접 판매하며 장볼날은 주문 · 배송에 관여하지 않아요" 한 줄

### 시트(@sheet)

1i는 제철 화면 안에서 누르면 바텀시트로 열린다. 시트 안에서는 한 줄 배너(C)를 보인다(`placement: "seasonal-sheet"`). 누르면 가격표 · 전단 시트가 위에 겹쳐 열린다.

### 분석 이벤트

- `promo_view`: 카드가 뷰포트에 처음 들어올 때 페이지당 한 번. `promo_id`, `placement`(`seasonal-food` · `seasonal-sheet` · `price-variety`).
- `promo_click`: 주문 링크를 누를 때. `promo_id`, `placement`.
- "전단 크게 보기"는 세지 않는다.

### 검색 노출

- 카드 글자가 HTML이라 색인된다. 썸네일 `alt`는 그림을 설명한다("제주 남원 타이벡 감귤 밭과 바구니에 담긴 귤").
- 귤 원고에 타이벡 재배(흰 부직포로 땅을 덮어 수분을 줄이고 햇빛을 반사해 당도를 높이는 방식), 노지 · 하우스와의 차이, 고르는 법을 출처와 함께 더한다(06).
- 쓰지 않는 말: "실패없는 과일" 같은 검색량 없는 홍보 문구를 제목 · 설명에 넣지 않는다. 광고 카드 문구로는 판매처 원문을 따를 수 있다.

## 3. 구조

| 층 | 자리 | 하는 일 |
|---|---|---|
| App shared | `apps/web/shared/promotions/types.ts` | `Promotion` 타입 |
| App shared | `apps/web/shared/promotions/registry.ts` | 광고 목록(지금은 하나) |
| App shared | `apps/web/shared/promotions/find.ts` + 테스트 | `findPromotion({ placement, foodId?, varietyId?, on })`: 대상 · 자리 · 기간으로 고른다. 순수 함수 |
| App shared | `apps/web/shared/promotions/promo-slot.tsx`(서버: 고르기 · 기간 가림 · 카드) + `promo-details.tsx`(클라이언트: 한 줄 배너, 가격표 · 전단 시트) + `copy.ts` | 카드 |
| Feature | `food-detail.tsx`, `detail-view.tsx` | D3 · D4 자리에 카드를 둔다 |
| App shared | `apps/web/shared/analytics/events.ts` | 이벤트 2개, 매개변수 `promo_id` |
| 정적 파일 | `apps/web/public/promotions/<id>/` | 썸네일(webp, 작게)과 원본 전단 |

`Promotion` 스케치:

```ts
export type PromoPlacement = "seasonal-food" | "seasonal-sheet" | "price-variety"

export type Promotion = {
  id: string
  targets: { foodIds: readonly string[]; varietyIds: readonly string[] }
  placements: readonly PromoPlacement[]
  seller: { name: string; region: string }
  headline: string
  body: string
  offers: readonly { label: string; kg: number; price: number; note?: string }[]
  shipping: string
  thumbnail: { src: string; alt: string; width: number; height: number }
  poster?: { src: string; alt: string; width: number; height: number }
  cta: { label: string; href: string }
  period: { from: string; to: string } // YYYY-MM-DD, 서울 날짜
}
```

## 4. 바꾸지 않는 것

- 판정 계산, 판정 카드, 시세 범위, 어디서(조사 판매처) 섹션
- `foodSeo` · `varietySeo` 제목 패턴, 기존 JSON-LD
- 품종 · 별칭 목록(타이벡은 규격)
- 광고 등록 어드민, 광고 DB 테이블, 결제 · 정산
