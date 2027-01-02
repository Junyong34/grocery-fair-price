# 검색 색인(SEO)

`apps/web`을 구글과 네이버에 색인시키는 장치다. 결정과 근거는 `.scratch/seo/spec.md`에 있다. 이 문서는 새 페이지를 연결하는 방법과 운영 전환 절차를 적는다.

## 구성

| 파일 | 역할 |
|---|---|
| `shared/seo/pages.ts` | 색인 정책의 단일 출처. 모든 페이지를 `SEO_PAGES`(색인·sitemap), `NOINDEX_ROUTES`·`NOINDEX_PAGES`(noindex), `REDIRECT_ROUTES` 가운데 하나에 등록한다 |
| `shared/seo/pages.test.ts` | 가드 테스트. `app/**/page.tsx`가 위 셋 가운데 어디에도 없으면 `pnpm test`가 실패한다 |
| `shared/seo/route-pattern.ts` | page 파일 경로 → 라우트 패턴. 라우트 그룹 `(x)`는 지우고, `@slot`·가로채기 라우트는 뺀다 |
| `app/(price)/page.tsx` | 홈(`routes.home`, P1 시세 메인)의 `WebSite`·`Organization` JSON-LD. 홈이 바뀌면 새 홈 페이지로 옮긴다 |
| `shared/seo/indexing.ts` | 색인 스위치 `isIndexable()`, 소유 확인 메타 `searchVerification()` |
| `shared/seo/json-ld.tsx` | `<JsonLd>`, `website()`, `organization()`, `breadcrumb()` |
| `shared/seo/titles.ts` | 페이지 종류별 `<title>`·description 패턴(`homeSeo()`, `monthSeo()`, `foodSeo()` …). 페이지는 `createMetadata({ ...xxxSeo(), path, ogImage })`로 쓴다 |
| `shared/meta.ts` | `createMetadata()`: title·description·canonical·OG·robots. `absoluteUrl()` |
| `app/sitemap.xml/route.ts` | 섹션별 하위 사이트맵(`/sitemap/seasonal.xml` · `prices.xml` · `products.xml` · `baby-food.xml`)을 묶는 사이트맵 인덱스 |
| `app/sitemap/[id]/route.ts` | `SITEMAP_SECTION_OF`와 데이터 입구로 섹션별 하위 사이트맵 XML을 만든다. `priority`·`changefreq`는 넣지 않는다 |
| `app/robots.ts` | 스위치가 꺼져 있으면 `Disallow: /`, 켜져 있으면 `Allow: /`와 sitemap 인덱스 주소(`/sitemap.xml`) |

## 새 페이지 연결 체크리스트

1. `shared/routes.ts`에 경로를 더한다.
2. `shared/seo/pages.ts`에 등록한다.
   - 검색에 나와야 하면 `SEO_PAGES`에 라우트 패턴을 키로 넣고 `SITEMAP_SECTION_OF`에 섹션(`seasonal` · `prices` · `products` · `baby-food`)을 지정한다. 값은 sitemap 줄을 돌려주는 함수다. 동적 세그먼트는 `generateStaticParams`와 같은 목록을 펼친다.
   - 기기 저장 데이터처럼 크롤러에게 빈 화면이면 `NOINDEX_ROUTES`에 넣고, 페이지에서 `createMetadata({ noIndex: true })`를 쓴다. robots.txt의 `Disallow`로 막지 않는다. 막으면 크롤러가 noindex를 읽지 못한다.
   - 다른 곳으로 보내기만 하면 `REDIRECT_ROUTES`에 넣는다.
   - 하위 주소가 색인 대상이면 해당 페이지 주소만 `NOINDEX_PAGES`에 등록한다. 예를 들어 `/baby-food`는 재료 선택 페이지이고 `/baby-food/pairings`는 색인 대상이다. 상품 상세 `/products/[product]`도 여기 있다(2026-12-21): 판정이 없고 본문이 서로 비슷해 색인은 `/products/categories/[category]`와 품종 상세에 모은다.
3. `shared/seo/titles.ts`에 그 페이지의 제목·설명 함수를 더하고(테스트 `titles.test.ts`의 목록에도 넣는다), 페이지에서 `createMetadata({ ...xxxSeo(), path, ogImage })`를 돌려준다.
   - `title`은 사람들이 실제로 검색하는 말로 쓴다("대게 제철 시기", "3월 제철 음식"). 화면의 `h1`과 달라도 된다.
   - `description`은 페이지마다 다르게 쓴다.
4. 상세 페이지면 `<JsonLd data={breadcrumb([...])} />`를 넣는다. 홈(`routes.home`)은 `breadcrumb()`이 앞에 붙이므로 그 아래 단계만 넘긴다. 이름은 `titles.ts`의 제목을 쓴다. 크롤러가 HTML 원문에서 읽도록 정적으로 그려지는 자리(프리렌더되는 Suspense 안 포함)에 둔다.
5. 페이지에 `h1`이 정확히 하나 있는지 확인한다.
6. `pnpm test`로 가드 테스트를 통과시킨다.

## 환경 변수

정적으로 만든 페이지·sitemap·robots는 빌드 때 값을 굳히고, 요청 시점에 그리는 응답(404 등)은 실행 때 값을 읽는다. 그래서 **빌드와 실행 환경에 같은 값**을 넣는다. 바꾸면 다시 빌드한다. `turbo.json`의 `build.env`에 선언되어 있다. `NEXT_PUBLIC_*`는 Turborepo가 Next 패키지에서 자동으로 넘긴다.

| 변수 | 넣는 곳 | 내용 |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | 운영 | 공개 주소(예: `https://example.com`). canonical, sitemap, JSON-LD 주소의 기준 |
| `SITE_INDEXABLE` | 운영만 | `true`일 때만 색인을 허용한다. 없으면 robots가 전체를 막고 모든 페이지에 `noindex`가 붙는다. 프리뷰·스테이징에는 넣지 않는다 |
| `GOOGLE_SITE_VERIFICATION` | 운영 | Search Console URL 접두어 속성의 HTML 태그 값. DNS로 확인하면 필요 없다 |
| `NAVER_SITE_VERIFICATION` | 운영 | 서치어드바이저 HTML 태그 값(`naver-site-verification`) |
| `GA_MEASUREMENT_ID` | 운영 | GA4 측정 ID(`G-…`). 있을 때만 운영 빌드에 GA 스크립트가 붙는다(`shared/analytics/config.ts`). 공개 값이다 |
| `GA_DEBUG` | 로컬만 | `true`면 개발 서버에서도 GA를 붙이고 DebugView로 보낸다. 운영에는 넣지 않는다 |

`/sitemap.xml`은 스위치와 상관없이 열려 있다. 로컬에서 목록을 확인하는 데 쓴다.

## 운영 전환 절차 (도메인이 정해진 뒤)

1. 운영 환경에 `NEXT_PUBLIC_SITE_URL`과 `SITE_INDEXABLE=true`를 넣고 다시 빌드한다.
2. 구글 Search Console에 도메인 속성을 추가하고 DNS TXT 레코드로 확인한다. URL 접두어 속성을 쓰면 받은 값을 `GOOGLE_SITE_VERIFICATION`에 넣고 다시 빌드한다.
3. 네이버 서치어드바이저에 사이트를 등록하고, HTML 태그 값을 `NAVER_SITE_VERIFICATION`에 넣은 뒤 다시 빌드하고 확인을 누른다.
4. 두 곳에 `https://<도메인>/sitemap.xml`을 제출한다. 네이버는 robots.txt도 "수집 요청" 화면에서 검사한다.
5. Search Console URL 검사로 홈과 품종 페이지 하나씩 렌더 결과, canonical, noindex 여부를 확인한다. 구조화 데이터는 Rich Results Test로 확인한다.

## 인쇄 자료 무료 다운로드 검색

2026년 12월 22일 [운영 점검](../../../.scratch/seo-discovery/report.md)과 [2027년 제철달력 개선 계획](../../../.scratch/seo-discovery/spec.md)을 반영한 현재 동작이다.

- 대표 페이지는 `/seasonal/downloads`다. 최신 게시 연도 기준(예: 2027년) 제목·H1·소개 문구·OG 이미지를 보여 주며, 본문 상단에 존재하는 섹션(`#calendars`, `#posters`, `#baby-food`, `#download-guide`) 바로가기 링크를 둔다. 문구는 `packages/seasonal/src/data/copy.ts`에서 관리한다.
- SSR 첫 HTML과 하이드레이션 전 렌더에 모든 연도의 달력 패널과 링크를 그대로 노출하고, 연도가 2개 이상이면 상단 점프 링크를 제공한다. 하이드레이션 후에는 기본 연도를 선택해 `Segmented`로 전환하고, 비선택 연도는 `<details>`로 접어 DOM에 유지한다. 최신 연도가 아닌 연도를 고른 경우 최신 연도 이동 안내를 보여 준다.
- 연도 패널 안에서는 대표 미리보기 카드와 같은 에디션을 카드 목록에서 중복 제거하고, 최신 게시 연도의 대표 미리보기 썸네일만 eager로 불러오며 나머지 썸네일은 lazy 로딩한다.
- 개별 인쇄물은 `editionSeo()`로 연도·종류·설명을 담은 제목과 설명을 만들고, 목록과 상세 모두 탐색경로 JSON-LD와 `webPageWithPrimaryImage()` 대표 이미지 JSON-LD를 제공한다. 내려간 인쇄물은 기존대로 noindex다.
- 목록과 게시된 상세는 이미지 사이트맵과 함께 노출하고 `max-image-preview:large`를 허용한다. 월별 전체(`/seasonal/months`) 화면에도 `DownloadsCard`(`placement="months-index"`) 입구 카드를 둔다.
- 배포 후 Search Console에서 목록 주소와 상세 하나의 실제 HTML·canonical·색인 허용 여부를 검사하고 색인 생성을 요청한다. 네이버 서치어드바이저에서도 목록 URL의 수집을 요청한다.
- 운영의 `SITE_INDEXABLE=true` 및 공개 도메인 설정은 위 운영 전환 절차대로 확인한다. 로컬 검증만으로 운영 색인 상태나 검색 순위를 확인할 수는 없다.

## 검색 대표 그림

구글은 `og:image`와 `primaryImageOfPage`를 썸네일 후보로 읽고, 로고나 글자가 든 그림은 피하라고 안내한다([이미지 SEO](https://developers.google.com/search/docs/appearance/google-images)). 선택은 구글이 자동으로 하므로 노출을 보장하지 않는다.

- 글자 없는 모음 그림(1200×800 JPEG)을 연간 1장, 월별 12장 둔다. 품종은 `packages/seasonal/src/data/search-images.ts`에서 고르고 `pnpm images:search`로 만든다.
- `/seasonal/months`는 연간, `/seasonal/months/[month]`는 그 달 그림을 본문 `<img>`, `og:image`, `primaryImageOfPage`, 이미지 사이트맵에 같은 주소로 쓴다. 주소와 대체 글은 `shared/seo/search-images.ts` 한 곳에서 나온다.
- `/seasonal`은 연간 그림을 메타·구조화 데이터·사이트맵에만 쓴다. 본문에는 이미 이달의 그림 판이 있다.

## 나중에 할 것

- 쿠키 동의 배너(국내 이용자 대상이라 넣지 않았다). GA4는 `shared/analytics/`에 있다. 운영 절차: `apps/web/docs/analytics.md`.
- IndexNow(네이버·Bing 지원). 페이지 수가 늘어 sitemap만으로 반영이 늦을 때.
- 다음 웹마스터도구. robots.txt에 `#DaumWebMasterTool:<PIN>` 주석 줄이 필요해 `app/robots.ts`를 Route Handler(`app/robots.txt/route.ts`)로 바꿔야 한다.
- `manifest`.
- 2a(`/seasonal`) 본문이 `connection()` 뒤에서 스트리밍되는 문제. 색인에는 문제없지만 LCP에 불리하다.
- 품종 페이지 본문 보강(`.scratch/seo/issues/08`).
- 없는 상세 주소(`/seasonal/foods/nope`, `/prices/nope`, `/products/nope` 등)는 첫 요청부터 404다(2026-12-21 라이브 확인). 상세 페이지가 `instant = false`로 두고 Suspense 밖에서 params를 검사하기 때문이다. Suspense 안에서 `notFound()`를 부르면 정적 셸이 먼저 나가 200(soft 404)이 된다.
