# 장볼날 검색 색인과 무료 PDF 점검

2026년 12월 22일 · 운영 [jangbol.kr](https://jangbol.kr/) · 코드 `8f201bd` · [수정 및 구현 계획](spec.md)

**첫 목표는 [무료 다운로드 목록](https://jangbol.kr/seasonal/downloads)이 Google에 색인되고, 방문자가 바로 원하는 달력을 선택하는 것이다.** 현재 목록은 검색엔진이 접근할 수 있고, 사이트맵에도 실려 있다. 게시된 달력 5종을 한눈에 비교할 수 있다는 장점이 첫 제목과 설명에 드러나지 않는다. 서버가 처음 보내는 HTML에도 2027년 달력 링크는 1종만 있다.

검색 순위는 색인 이후에 평가한다. Google의 저장 색인과 실시간 테스트를 따로 확인했고, 계정별 결과와 수치는 공개 저장소에서 분리해 운영자용 기준선에 기록했다. 이번 조사에서 사이트나 검색엔진 설정을 변경하지 않았다.

## 1. 무엇을 검사했나

- GitHub에서 SEO 스킬을 검색하고 [seo-audit](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/SKILL.md)와 [기술 점검표](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/references/technical-seo.md)의 순서에 따라 접근·색인부터 살폈다. [콘텐츠 점검표](https://github.com/coreyhaines31/marketingskills/blob/main/skills/seo-audit/references/on-page-and-content.md), [site-architecture](https://github.com/coreyhaines31/marketingskills/blob/main/skills/site-architecture/SKILL.md), [schema](https://github.com/coreyhaines31/marketingskills/blob/main/skills/schema/SKILL.md)는 각각 제목·본문, 내부 링크, 구조화 데이터와 검색 기능을 구분하는 데 참고했다. 외부 스크립트는 설치하거나 실행하지 않았다.
- 운영 XML의 모든 URL과 이미지 항목을 파싱했다. **본문 검사는 527개 중 38개**다. 공개 색인 대상 화면 유형별로 표본을 뽑고 인쇄물 상세 15개는 모두 확인했다. HTML 파서로 실제 요소와 JSON-LD를 읽었으며 스크립트 안의 직렬화된 링크는 세지 않았다.
- 별도 Chrome에서 375px·1280px로 목록, 월간 크림색 시트와 상세 직접 진입을 검사했다. 외부 통계 요청을 차단한 환경이라 네트워크 오류가 기록됐다. 해당 환경에서 실사용자 성능이나 GA4 수집 성공을 판단하지 않았다.
- 검색어 조사에서는 [강남구의 연도별 인쇄용 달력 안내](https://www.gangnam.go.kr/board/B_000001/1074928/view.do?mid=ID05_04010)처럼 파일과 미리보기를 제시한 결과와 [온라인 제철 음식 달력](https://took.jp/tools/ko/shunfood)처럼 월별 재료를 바로 찾게 하는 결과가 함께 보였다. 키워드별 검색량·고정 순위를 확인한 자료는 아니다. 두 의도를 구분해 웹 탐색은 `/seasonal`, 인쇄는 `/seasonal/downloads`로 안내한다.

## 2. 접근과 사이트맵

[robots.txt](https://jangbol.kr/robots.txt)는 모든 사용자 에이전트에 `Allow: /`를 내리고 [루트 인덱스](https://jangbol.kr/sitemap.xml)를 안내한다. 인덱스와 하위 4개 모두 HTTP 200, XML 파싱 성공. 전체 주소가 운영 HTTPS 호스트를 가리키며 페이지 URL 중복은 없다.

| 하위 사이트맵 | URL | 이미지 항목 | 구성 |
|---|---:|---:|---|
| [제철](https://jangbol.kr/sitemap/seasonal.xml) | 345 | 274 | 품종 256, 인쇄물 목록 1·상세 15, 나머지 73. 그림 256개와 인쇄물 미리보기 18개 |
| [시세](https://jangbol.kr/sitemap/prices.xml) | 135 | 0 | 품종 132, 홈·단위가격 계산기·개인정보 처리방침 |
| [상품](https://jangbol.kr/sitemap/products.xml) | 15 | 0 | 목록 1, 카테고리 14. 12월 21일 `130b78b`부터 상품 상세 제외 |
| [이유식](https://jangbol.kr/sitemap/baby-food.xml) | 32 | 0 | 궁합표와 재료 25개, 과일 도감과 월령 5단계 |
| 합계 | **527** | **274** | 이미지 수는 페이지 수에 더하지 않는다 |

**경로와 제출을 구분한다.** 하위 XML은 `/sitemap/`에 있고 대상 URL은 다른 디렉터리에 있다. [Google 사이트맵 위치 규칙](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)에 Search Console 직접 제출 예외가 있다. 기존 제출의 처리 여부를 우선한다. 경로만으로 실패를 단정하거나 4개 주소를 즉시 바꿀 근거는 없다. [네이버](https://searchadvisor.naver.com/guide/request-feed)도 인덱스 형식을 지원한다. 홈의 네이버 확인 메타는 있으나 계정 승인·제출·색인 여부는 별도 확인 대상이다.

모든 XML에서 `lastmod`는 비어 있다. 생성기는 지원하지만 입력 데이터가 없다. Google은 정확하고 검증 가능한 중요한 변경일을 참고한다. 매 빌드 시각, 매일 오늘 날짜, PDF의 파일 생성일을 HTML 변경일로 일괄 복사하지 않는다. `priority`와 `changefreq`도 추가하지 않는다.

### 응답 표본과 제외 정책

| 대상 | 관찰 |
|---|---|
| 사이트맵 안 38개 | 모두 200. 각 페이지에 H1·canonical·description·OG 기본 필드·Twitter 카드 존재. 제목 38종, 설명 38종. canonical과 og:url은 자기 주소와 일치하며 홈의 끝 슬래시만 정규화했다. HTML에 noindex 없음 |
| 다운로드 목록 HTTP 및 HTTPS www | 각각 308로 `https://jangbol.kr/seasonal/downloads` 이동 후 200 |
| `/seasonal/at/2026-12` | 200, canonical은 `/seasonal`. 내부 주소는 사이트맵에 없음 |
| `/seasonal/festivals`, 과거 월령 `12-23-months`·`24-months` | 점검일 명절은 307 → `/seasonal/festivals/dongji`, 과거 월령은 각각 308 → `/baby-food/fruits/12-months`. 최종 모두 200 |
| `/search`, `/basket`, `/settings`, `/seasonal/my-table`, `/baby-food`, `/products/1786` | 200과 `noindex, nofollow`. 사이트맵 제외. 공개 자식 페이지로 가는 링크는 색인 가능한 화면에도 둔다 |
| 잘못된 주소 | `/seasonal/downloads/no-such-edition`, `/seasonal/foods/no-such-food`, `/baby-food/fruits/nope`, `/prices/definitely-not-a-variety`, `/products/nope`, `/sitemap/other.xml`, `/seasonal/downloads/monthly-2/a3` 모두 404 |

본문 표본은 제철 27개(이달, 월별 목록·1월, 계절 목록·겨울, 식재료 목록·채소 1월, 1월 회, 설날·동지, 가지, 다운로드 목록·15종), 시세 4개(홈·녹두·계산기·개인정보), 상품 2개(목록·grain), 이유식 5개(궁합표·감자, 과일 도감·준비기·12개월 이상)다.

## 3. PDF 검색에서 내려받기까지

| 단계 | 확인한 현상 | 해석 |
|---|---|---|
| 홈·이달·1월 상세 → 목록 | 첫 HTML에 모두 목록 링크가 있다. 문구는 ‘제철 달력·포스터·이유식 자료’와 ‘집에서 인쇄할 수 있는 무료 A4 PDF’다 | 연도와 제공하는 종류를 문구에 드러낼 수 있다. 월별 **전체** `/seasonal/months`는 품종 256개로 연결하면서 인쇄 목록 링크는 없다 |
| 목록의 제목 | title은 ‘제철 달력·포스터·이유식 자료 무료 다운로드 · A4 PDF’, H1은 ‘제철·이유식 인쇄 자료’다. 두 요소와 description에 연도가 없다 | 최신 달력과 포스터·이유식 자료를 동등하게 나열해 연도별 다운로드 의도에 대한 답이 늦다 |
| 최초 HTML | 게시 15종 중 고유 상세 링크 9종. 연도 없는 8종과 `year-sheet-2`만 있다. 월간 2종, 과일·해산물, 2026년 2종이 빠진다 | [YearFilter](../../apps/web/features/seasonal/downloads/year-filter.tsx)가 서울 날짜를 받기 전 빈 영역을 반환한다. [목록](../../apps/web/features/seasonal/downloads/downloads-view.tsx)의 대표 카드가 필터 밖에 있다 |
| 렌더링 후 | 두 폭 모두 고유 상세 13종, 2027년 5종 전부. 연간 종합은 대표 카드와 목록에서 중복 노출된다. 목록·월간 상세 문서 폭 넘침 없음 | Google 실시간 렌더링도 5종을 읽었다. 첫 HTML 개선은 JS 의존을 줄이고 모든 연도를 직접 탐색할 수 있게 한다. 이 현상만으로 미색인을 설명할 수 없다 |
| 상세 | 15개 모두 자기 주소, 탐색경로, A4 링크와 다른 인쇄물 링크가 있다. `monthly-2`는 시트·직접 진입 모두 다운로드 링크가 있다 | 전체 상세가 고립됐다는 근거는 없다. 관련 자료는 같은 해·종류를 먼저 보여 주고, 링크 목적을 구체화한다 |
| 파일 | 아래 5개 모두 `/a4`에서 302·no-store·X-Robots-Tag noindex. 이동 후 바이트 0~15 요청에 206·application/pdf·attachment | 302의 헤더는 최종 PDF의 색인 정책을 입증하지 않는다. [60초 서명 주소](../../apps/web/features/seasonal/downloads/server/download-url.ts)는 검색·공유·구조화 데이터에 넣지 않는다. 전체 파일 수신과 출력 품질은 별도 검수 대상이다 |

| 2027년 상세 | 실제 구성 | 파일 크기 | 첫 HTML의 목록 링크 |
|---|---|---:|---|
| [월간 크림색](https://jangbol.kr/seasonal/downloads/monthly-2) | 표지와 12개월, 한글 월 이름 | 13.6 MiB | 없음 |
| [월간 흰색](https://jangbol.kr/seasonal/downloads/monthly-3) | 표지와 12개월, 영어 월 이름 | 23.9 MiB | 없음 |
| [연간 종합](https://jangbol.kr/seasonal/downloads/year-sheet-2) | 열두 달과 대표 제철 음식 한 장 | 0.8 MiB | 있음 |
| [연간 해산물](https://jangbol.kr/seasonal/downloads/year-sheet-3) | 해산물 한 장 | 0.8 MiB | 없음 |
| [연간 과일](https://jangbol.kr/seasonal/downloads/year-sheet-4) | 과일 한 장 | 1.0 MiB | 없음 |

## 4. Google 결과에 표시될 수 있는 정보

| 요소 | 현행과 판단 |
|---|---|
| 사이트 이름·아이콘 | 홈의 `WebSite` 이름은 장볼날, `Organization` 로고는 512×512 PNG다. 로고와 favicon.ico가 200이며 홈은 아이콘 링크도 제공한다. [사이트 이름](https://developers.google.com/search/docs/appearance/site-names)과 [파비콘](https://developers.google.com/search/docs/appearance/favicon-in-search) 설정을 유지한다 |
| 제목·요약 | Google은 [여러 제목 신호](https://developers.google.com/search/docs/appearance/title-link)를 사용하고 [검색어별로 본문에서 요약](https://developers.google.com/search/docs/appearance/snippet)을 만들 수 있다. 메타와 첫 문단, 링크 문구를 함께 고친다 |
| 탐색경로 | 38개 중 31개에 `BreadcrumbList`가 있다. 순서와 끝 주소가 맞았다. 목록과 인쇄물 상세는 이미 제공한다. [Google 탐색경로](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb)는 데스크톱에서 지원한다. 식재료 월 상세 36개는 공통 코드에 빠져 있다 |
| 검색 대표 그림 | 목록의 `WebPage.primaryImageOfPage`는 본문과 같은 연간 종합 WebP다. 상세 15개에는 이 신호가 없고 이미지 사이트맵은 반대로 상세만 포함한다. 목록·월간의 실제 WebP 표본 3개는 200, 480×679다. [Google 이미지 안내](https://developers.google.com/search/docs/appearance/google-images)는 대표 이미지와 OG를 모두 참고할 수 있다고 설명한다 |
| 공유 카드 | 홈·목록·월간 크림색·녹두의 실제 og:image 4개는 200, PNG 1200×630이다. [OG 생성기](../../apps/web/app/api/og/route.tsx)는 로고와 문구 중심이다. 인쇄물 그림을 우선하는 별도 구성을 시험한다. 검색 썸네일 노출은 보장되지 않는다 |
| 부가 링크 | [Google 사이트링크](https://developers.google.com/search/docs/appearance/sitelinks)는 검색어와 사이트 링크 구조에 따라 자동으로 정해진다. 탐색경로 JSON-LD는 사이트링크를 지정하지 못한다. [일반 HTML 링크](https://developers.google.com/search/docs/crawling-indexing/links-crawlable)와 의미가 분명한 이름을 먼저 다듬는다 |

## 5. 함께 발견한 문구와 운영 위험

1. **먼저 검수할 내용**은 [이유식 준비기](https://jangbol.kr/baby-food/fruits/4-5-months)다. 설명과 H2는 사과·배를 4~5개월에 줄 수 있다고 안내하는데, 같은 화면 경고와 [데이터](../../packages/seasonal/src/data/infant-fruits.ts)의 두 과일 `firstStage`는 6개월을 가리킨다. 이 점검은 문구와 데이터의 모순을 확인했다. 실제 섭취 지침은 전문가와 근거 자료로 검토해야 한다. 12개월 이상 description에는 ‘등 등’도 보인다.
2. [월별 포스터](https://jangbol.kr/seasonal/downloads/month-poster-3)에는 ‘과일·채소 월별 제출 월별 제철 포스터’, [계절 포스터](https://jangbol.kr/seasonal/downloads/season-poster-3)에는 ‘포스터-2 계절 제철 포스터’가 출력된다. 원본과 [이름 조합](../../packages/seasonal/src/print/listing.ts)이 겹친다. 해산물 연간판의 설명은 ‘제철 해산물’뿐이다.
3. [1월 채소](https://jangbol.kr/seasonal/ingredients/vegetables/1) 설명의 ‘채소과’는 같은 템플릿으로 12개월에 반복된다. 홈의 ‘오늘 식재료 시세’는 품종별 조사일과 다를 수 있다. 표본 녹두 설명은 12월 17일 조사값이었다. 자료의 기준일과 출처가 검색 문구에 남아야 한다.
4. 로컬 A4 달력 5개의 문서 제목은 ‘인쇄 | 장볼날’이다. 게시 15종의 생성 기록에 현행 최신 여부 판정에 쓰는 `dataHash`도 없다. 파일 내용 오류로 간주하지 않는다. [게시 중 PDF 생성](../../apps/web/features/admin-print/server/actions.ts)은 운영 R2 파일을 덮어쓰므로 내용 검수와 메타 문구 교정을 분리한다.

## 6. 검증 한계

기존 웹 SEO 테스트 33개와 인쇄물 목록·에디션 테스트 60개는 통과했다. 실행 환경은 Node 25.9.0으로 저장소 권장 24.x와 버전 경고가 있었다. 정적 레지스트리·함수 검증만으로 운영 DB URL, 원문 링크, 날짜 전환, 검색엔진의 실제 색인 여부까지 보장할 수 없다. 전체 527개 본문 전수 검사, 네이버 계정 보고서, GA4 실적, 실사용자 속도, 실제 검색 결과의 이미지와 사이트링크 확정은 이번 공개 점검 범위에서 확인하지 못했다.
