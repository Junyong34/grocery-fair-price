# 06. 귤 원고에 "타이벡 귤" 정보 단락

Status: ready-for-human
Type: task (HITL, 원고 승인)
Blocked by: 없음

## 목적

"타이벡감귤" 검색에 장볼날 귤 페이지가 정직하게 걸리게 한다(스펙 D11). 광고와 상관없이 쓸모 있는 정보로 쓴다.

## 할 일

- [ ] `packages/seasonal/content/foods/fruit-01.md`의 `mandarin` 절에 단락 추가: 타이벡 재배가 무엇인지, 노지 · 하우스 · 비가림과의 차이와 나오는 때, 고르는 법. 출처(제주농산물수급관리센터, 농촌진흥청 등) 확인일과 함께
- [ ] 판매처 이름 · 광고 문구는 원고에 넣지 않는다
- [ ] 원고 생성 명령으로 `food-content.generated`를 다시 만든다(`packages/seasonal/AGENTS.md`)
- [ ] `foodSeo` 설명이 원고 첫 줄에서 오므로 설명이 바뀌는지 확인. 제목 패턴은 그대로

## 완료 기준

- 사용자가 원고를 승인했고, `/seasonal/foods/mandarin` 본문에 단락이 보인다.
