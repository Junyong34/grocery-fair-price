# 04. P3 시세 상세 배치

Status: ready-for-agent
Type: task (AFK)
Blocked by: 03

## 목적

같은 카드를 P3 품종 상세에 스펙 D4 자리로 넣는다.

## 할 일

- [ ] `detail-view.tsx`: "제철 시기" 링크 아래, 이 품종 상품 묶음 위. 데스크톱 2열 그리드 밖(전체 폭)
- [ ] 판정 카드 · 시세 범위 · 어디서 섹션과 떨어져 있는지 375에서 확인
- [ ] `placement: "price-variety"`로 노출 · 클릭 이벤트
- [ ] 375 · 1280, 콘솔 경고 없음

## 완료 기준

- `/prices/mandarin`에서 카드가 보이고 다른 품종 시세에는 보이지 않는다. 375 · 1280 스크린샷.
