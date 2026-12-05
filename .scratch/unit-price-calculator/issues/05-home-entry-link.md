# 05. 시세 홈(`/`) 왼쪽 열 진입 링크

Status: resolved (2026-12-06)
Type: task (AFK)
Blocked by: 04

## 목적

시세 홈에서 단위가격 계산기로 가는 길을 둔다(스펙 Q13).

## 할 일

- [x] `features/price/home/` 안에 한 줄 링크 컴포넌트를 둔다. `features/price/unit-price/`를 import하지 않는다
- [x] `home-view.tsx` 왼쪽 열의 `상품 판매가`와 `DownloadsCard` 사이에 놓는다(모바일은 같은 순서)
- [x] 문구는 `PRICE_COPY`에 둔다

## 완료 기준

- 375 · 1280에서 자리 확인, 링크가 `/unit-price`로 간다. 콘솔 오류 · 하이드레이션 경고 없음. 루트 검사 통과.

## Comments

2026-12-06 한 일
- `features/price/home/unit-price-link.tsx`: 계산기 아이콘 · "단위가격 계산기" · "100g당 가격으로 두 상품을 견줘요" · › 한 줄 카드. `unit-price/`는 import하지 않고 `routes.price.unitPrice`만 쓴다.
- `home-view.tsx`: 왼쪽 열 `상품 판매가` 다음 · `DownloadsCard` 앞. 모바일도 같은 순서.
- 문구 `PRICE_COPY.unitPrice.homeLink`.

확인 (`next start -p 3210`, 04와 같은 이유): 375 · 1280에서 자리 확인(375는 앞이 "상품 판매가", 뒤가 "제철 달력·포스터·이유식 자료"), 누르면 `/unit-price`. 콘솔 에러 · 하이드레이션 경고 없음. 루트 검사 통과.

하지 않은 것: 클릭 이벤트(`unit_price_entry_click`)는 06.
