# 장학킥

## 실행

Node 24 이상을 권장해요.

```
npm install
npm run dev
npm test
npm run build
```

## 자동 업데이트

GitHub Actions(`update-data`)가 매일 오전 6시 17분(한국 시간)에 실행돼요. GitHub 사정에 따라 늦어질 수 있어요.

- 장학 공고: `public-data/scholarships.json`을 만들어요. 앱은 켤 때 이 파일을 읽어요.
- 원본: [한국장학재단_학자금지원정보(대학생)](https://www.data.go.kr/data/15028252/fileData.do) (월 1회 갱신)

원본은 둘 중 하나로 넣어요.

1. CSV 업로드: 위 페이지에서 받은 파일을 `data/source`에 올려요. 파일 이름의 날짜(예: `_20261110`)는 그대로 두세요.
2. API(이 방식은 아직 검증 전이에요): 인증키를 저장소 Settings > Secrets and variables > Actions에 `DATA_GO_KR_KEY`로 등록해요.

모집 중인 대외활동은 `data/activities.json`, 곧 모집할 활동은 `data/upcoming.json`에 직접 추가해요. `activities.json`의 `category`는 봉사, 멘토링, 근로 중 하나로 적고(그 밖의 값은 '그 외'로 보여요), 꼭 필요한 지원 조건은 `limit`에 짧게, 제출 서류는 `docs`에 목록으로 적어요. 마감 시각을 모르면 `deadline`을 `T23:59:59+09:00`으로 적어요. 저장하면 앱에 반영돼요.

60일 동안 저장소에 변화가 없으면 GitHub가 예약 실행을 꺼요. 그럴 때는 Actions 탭에서 다시 켜 주세요.

## 출시 전 할 일

1. 앱인토스 콘솔에서 앱을 등록하고 appName을 `apps-in-toss.config.ts`와 똑같이 맞춰요.
2. `npx ait token add`로 키를 등록한 뒤 `npm run deploy`로 업로드해요.
3. 토스 앱에서 QR로 열어 저장, 외부 링크, 공고 불러오기를 확인해요.
4. 검수를 요청해요.

## 장학금 정보 고치기

- 자동 진단하는 장학금: `src/data.ts`, `src/match.ts`
- 지원구간 경곗값 (해마다 갱신): `src/band.ts`
- 화면 미리보기 파일 만들기: `npm run build:demo`

지원금킥 바로 가기 버튼은 `data/partner.json`에서 켜요. `url`에 `intoss://앱이름`을 적고 `on`을 `true`로 바꾸면 결과 화면 아래에 나와요.

한 대학교 학생만 지원할 수 있는 공고는 이름을 `[연세대] 장학금 이름`처럼 적으면 공고 탭과 대외활동 탭에서 대학교별로 묶여 나와요.

직접 고른 장학금은 `data/scholarships.json`에 `public-data/scholarships.json`과 같은 항목으로 적고 `npm run update`를 실행해요. 제출 서류는 `docs`에 목록으로 적고, 학교마다 마감이 다르면 `varies`를 `true`로 적어요. 같은 기관·이름이면 공공데이터 대신 여기 적은 내용이 나와요. 공공데이터와 합쳐져 공고 탭에 나오고, 마감되면 빠져요. `public-data/scholarships.json`은 자동으로 만들어지니 직접 고치지 않아요.
