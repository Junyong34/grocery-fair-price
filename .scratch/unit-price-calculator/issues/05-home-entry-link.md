# 05. 시세 홈(`/`) 왼쪽 열 진입 링크

Status: ready-for-agent
Type: task (AFK)
Blocked by: 04

## 목적

시세 홈에서 단위가격 계산기로 가는 길을 둔다(스펙 Q13).

## 할 일

- [ ] `features/price/home/` 안에 한 줄 링크 컴포넌트를 둔다. `features/price/unit-price/`를 import하지 않는다
- [ ] `home-view.tsx` 왼쪽 열의 `상품 판매가`와 `DownloadsCard` 사이에 놓는다(모바일은 같은 순서)
- [ ] 문구는 `PRICE_COPY`에 둔다

## 완료 기준

- 375 · 1280에서 자리 확인, 링크가 `/unit-price`로 간다. 콘솔 오류 · 하이드레이션 경고 없음. 루트 검사 통과.

## Comments
