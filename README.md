# APR SIGNAL · 에이피알 추적기

[공개 대시보드](https://sungwookmay-stack.github.io/apr-signal/) · [공개판 개발 안내](public-site/README.md) · [현재 배포의 기준일·커밋](https://sungwookmay-stack.github.io/apr-signal/data/public-build.json)

에이피알(278470)의 시세·재무와 메디큐브·브랜드501의 수요 및 유통 지표를 보는 공개 대시보드입니다. 매매를 실행하지 않습니다.

## 공개판을 이어서 개발하기

Node.js 22와 저장소 체크아웃이 필요합니다. API 키나 증권사 로그인 없이 빌드할 수 있습니다.

```bash
node public-site/build.mjs . _site
python -m http.server 8787 --directory _site
```

`http://localhost:8787`에서 확인하세요. 공개 화면은 `public-site/index.html`, 스타일과 스크립트는 `public-site/assets/`에 있습니다. `public-site/build.mjs`는 명시된 공개용 데이터만 패키징하고, 원문 링크가 있는 공개 관측은 `public-site/seed/`에 둡니다. 저장소 루트의 `index.html`을 그대로 배포하지 마세요.

## 수집과 배포는 별개입니다

| GitHub Actions | 예약 시각(한국시간) | 하는 일 |
| --- | --- | --- |
| [APR SIGNAL - data refresh for private site](.github/workflows/update-and-publish.yml) | 07:30, 23:30 | 원천 데이터를 수집·갱신합니다. 공개 Pages를 배포하지 않습니다. |
| [APR SIGNAL - publish public dashboard](.github/workflows/publish-public-pages.yml) | 01:20, 09:20 | 이미 있는 공개용 원천 자료를 검증하고 Pages에 배포합니다. 공급사 API를 호출하지 않습니다. |

공개판만 다시 올리려면 **Actions → APR SIGNAL - publish public dashboard → Run workflow**에서 `main`을 선택하세요. Pages의 배포 소스는 **GitHub Actions**입니다. 예약 실행은 늦어질 수 있습니다. Actions의 성공 여부와 배포에 포함된 자료의 실제 기준일은 위 링크에서 따로 확인하세요.

## 자료 범위와 해석

- 공개판에는 비공개 메모와 증권사 연동 데이터가 들어가지 않습니다. 공개판 메모는 각 방문자의 브라우저에만 저장됩니다. 비공개판 및 노트북 연동은 별도 운영·인수인계 대상입니다.
- Google Trends는 국가·기간·검색어 묶음에 맞춰 정규화한 관심도(0–100)입니다. Amazon BSR은 카테고리 순위, 리뷰 수는 관측 지표이며 둘 다 판매량이 아닙니다. 확인되지 않은 값을 0으로 해석하지 마세요.
