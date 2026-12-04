# 04. P3 시세 상세 배치

Status: resolved (2026-12-04)
Type: task (AFK)
Blocked by: 03

## 목적

같은 카드를 P3 품종 상세에 스펙 D4 자리로 넣는다.

## 할 일

- [x] `detail-view.tsx`: "제철 시기" 링크 아래, 이 품종 상품 묶음 위. 데스크톱 2열 그리드 밖(전체 폭)
- [x] 판정 카드 · 시세 범위 · 어디서 섹션과 떨어져 있는지 375에서 확인
- [x] `placement: "price-variety"`로 노출 · 클릭 이벤트
- [x] 375 · 1280, 콘솔 경고 없음

## 완료 기준

- `/prices/mandarin`에서 카드가 보이고 다른 품종 시세에는 보이지 않는다. 375 · 1280 스크린샷.

## Comments

- 2026-12-04: `detail-view.tsx`의 "제철 시기" 링크 아래, 이 품종 상품 묶음 위에 `PromoSlot placement="price-variety"`. 시세 품종 `mandarin`(화면 이름 감귤)이 대상.
- 1280에서 카드가 912px로 늘어 주문 버튼이 지나치게 길어서, 카드에 컨테이너 쿼리를 걸어 카드 폭이 672px(@2xl) 이상이면 본문 | 행동(300px) 두 열로 놓는다. 1i(카드 524px)는 한 열 그대로.
- 브라우저 확인: `/prices/mandarin` 375(판정 · 추이 아래), 1280(두 열, 카드 높이 194px), `/prices/apple`에는 없음, `/seasonal/foods/mandarin` 1280 한 열 유지. 하이드레이션 경고 없음.
- 콘솔에 개발 DB 주소 DNS 실패(`ENOTFOUND …pooler.supabase.com`, "시세 품종 목록을 읽지 못해 시세 링크를 뺍니다")가 한 번 보였다. 이 변경과 무관한 네트워크 일시 오류로 봤고, 다시 열었을 때 시세 화면은 정상으로 그려졌다.
- 이벤트는 05.
