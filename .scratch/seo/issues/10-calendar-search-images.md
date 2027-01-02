# 10. 월별 제철 달력의 검색 문구와 글자 없는 대표 그림

Status: resolved (2027-01-02)
Blocked by: 09

- [x] `/seasonal/months`의 제목·H1·첫 문단을 "월별 제철 달력, 무료"에 맞춘다.
- [x] 글자 없는 대표 그림을 연간 1장, 월별 12장 만든다(`pnpm images:search`).
- [x] `/seasonal/months`와 월별 상세의 본문 그림·`og:image`·`primaryImageOfPage`·이미지 사이트맵을 같은 주소로 맞춘다.

## Comments

- "무료제철 달력" 검색에서 1위인 jecheori.com은 글자 없는 모음 그림을 본문과 `og:image`에 함께 쓴다. 우리 쪽은 글자 카드(`/api/og`)뿐이었다.
- `/seasonal`은 메타·구조화 데이터·사이트맵에만 연간 그림을 쓴다. 본문에 이미 이달의 그림 판이 있어 더하지 않았다.
- 개발 서버에서 375·1280 폭의 `/seasonal`, `/seasonal/months`, 1월, 10월을 봤고 콘솔 오류와 경고가 없었다. 월별 상세의 375 가로 넘침 3px은 이 변경 전 운영 화면에도 있다(고치지 않음).
- typecheck·lint·test를 Node 22에서 통과했다(저장소 기준은 24).
- 확인하지 못한 것: 운영 빌드, 실제 색인 상태, 구글 썸네일 노출, 카카오톡 공유 카드 모양.
