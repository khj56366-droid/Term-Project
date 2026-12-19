# ⚽ 축구 기록장 (FOOTBALL LOG)

경기 결과와 선수 기록을 남기고, 시즌 목표를 얼마나 달성했는지 확인하는 웹 서비스입니다.

- **배포 주소 (JCloud):** http://s.jedutools.io:22249
- **저장소:** https://github.com/khj56366-droid/Term-Project
- **기술:** React 19, Vite 8, Firebase Authentication, Cloud Firestore

## 주요 기능

| 화면 | 작동 |
|---|---|
| 계정 | 회원가입, 로그인, 로그아웃, 비밀번호 변경, 비밀번호 재설정 |
| 홈 | 전체 성적(승·무·패, 승률, 골, 도움), 축구/풋살 필터, 다가오는 일정 |
| 팀 기록 | 경기 결과와 골·도움 선수 등록, 조회, 수정, 삭제 |
| 선수 | 선수 등록, 조회, 삭제, 골·어시스트·공격포인트 순 정렬 |
| 일정 | 경기 일정 등록, 조회, 삭제, D-day 표시 |
| 목표 | 시즌 목표 등록, 조회, 수정, 삭제, 달성률 표시 |

라이트·다크 모드로 화면 변경 가능.

### 서비스 규칙

- 선수들의 골 합계와 도움 합계는 각각 우리 팀 점수를 넘을 수 없다.
- 한 경기에 기록할 수 있는 선수는 축구 18명, 풋살 12명까지이다.
- 아직 열리지 않은 경기의 결과는 기록할 수 없고, 지난 날짜에는 일정을 등록할 수 없다.
- 등록한 일정은 팀 기록에 D-day로 잠긴 채 보이고, 경기 당일부터 결과를 입력 가능하다.
- 같은 시즌에 같은 항목의 목표는 하나만 만들 수 있다.
- 목표 달성률은 저장하지 않고, 그 시즌의 경기 기록으로 매번 계산합니다.

## 기능 확인 순서

테스트 계정은 LMS 제출란에 적었습니다. 새로 가입해서 확인해도 됩니다.

1. 배포 주소에 접속해 로그인한다.
2. **선수**에서 선수를 등록한다.
3. **일정**에서 앞으로 있을 경기를 등록하고, **팀 기록**에 D-day로 잠겨 보이는지 확인한다.
4. **팀 기록**에서 경기 결과와 골·도움 선수를 기록하고, **수정**으로 점수를 바꿔 본다.
5. 골 합계를 우리 팀 점수보다 크게 입력해 안내 문구가 나오는지 확인한다.
6. **목표**에서 목표를 만들고 수정한 뒤 달성률을 확인한다.
7. **홈**에서 전체 성적이 바뀌었는지 확인한다.
8. 새로고침하거나 다시 로그인해도 기록이 남아 있는지 확인한다.

## 로컬에서 실행하기

Node.js 24 LTS가 필요합니다.

```sh
git clone https://github.com/khj56366-droid/Term-Project.git
cd Term-Project
npm ci
cp .env.example .env.local
```

`.env.local`에 아래 4개 값을 입력합니다. 값은 Firebase 콘솔의 **프로젝트 설정 → 내 앱 → 웹 앱**에 있습니다.

| 설정 항목 | 내용 |
|---|---|
| `VITE_FIREBASE_API_KEY` | 웹 API 키 |
| `VITE_FIREBASE_AUTH_DOMAIN` | 인증 도메인 |
| `VITE_FIREBASE_PROJECT_ID` | 프로젝트 ID |
| `VITE_FIREBASE_APP_ID` | 앱 ID |

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발 서버 실행 (http://127.0.0.1:5173) |
| `npm test` | 핵심 규칙 테스트 46개 실행 |
| `npm run build` | 배포용 파일을 `dist`에 생성 |

## Firebase 설정

1. Firebase 콘솔에서 프로젝트와 웹 앱을 만듭니다.
2. **Authentication → 로그인 방법**에서 이메일/비밀번호를 켭니다.
3. **Firestore Database**에서 `(default)` 데이터베이스를 만듭니다.
4. **Firestore → 규칙**에 [`firestore.rules`](firestore.rules) 전체를 붙여 넣고 게시합니다.

### 데이터 구조

모든 데이터는 로그인한 사용자의 `users/{uid}` 아래에 저장합니다.

| 경로 | 필드 |
|---|---|
| `users/{uid}/players/{id}` | `name`, `position`, `createdAt` |
| `users/{uid}/matches/{id}` | `type`, `date`, `opponent`, `ourScore`, `theirScore`, `scorers`, `createdAt` |
| `users/{uid}/schedules/{id}` | `type`, `date`, `time`, `opponent`, `place`, `createdAt` |
| `users/{uid}/goals/{id}` | `season`, `metric`, `target`, `createdAt` |

`scorers`는 `{ playerId, goals, assists }` 목록이고, `playerId`로 선수와 연결됩니다.

### 접근 권한

| 사용자 | 읽기 | 쓰기·삭제 |
|---|---|---|
| 로그인하지 않음 | 거부 | 거부 |
| 다른 계정 | 거부 | 거부 |
| 본인 계정 | 허용 | 허용 (등록·수정은 필드와 값 형식이 맞을 때만) |

Security Rules가 주소의 `uid`와 로그인한 사용자의 `uid`를 비교합니다. 그래서 화면을 거치지 않은 요청도 거부됩니다.

## 코드 구조

```text
src/
├─ components/   화면
├─ domain/       입력 검사, 경기 유형, 순위, 달성률 (처리 규칙)
├─ data/         저장, 구독, 데이터 변환 (데이터 접근)
├─ use*.js       화면과 데이터를 잇는 React 훅
├─ stats.js      팀·선수 통계
├─ firebase.js   Firebase 연결
└─ App.jsx       화면 이동, 테마, 메뉴
tests/           자동화 테스트
```

### 디자인 패턴 8종

| 패턴 | 적용한 기능 | 위치 |
|---|---|---|
| Singleton | Firebase 연결을 하나만 생성 | `src/firebase.js` · `FirebaseClient` |
| Adapter | Firestore 문서와 앱 데이터 변환 | `src/data/adapters.js` · `FirestoreAdapter` |
| Factory Method | 축구·풋살 경기 유형 생성 | `src/domain/matchTypes.js` · `MatchType.create` |
| Chain of Responsibility | 입력 규칙을 차례로 검사 | `src/domain/validation.js` · `Rule` |
| Visitor | 경기 기록을 돌며 팀·선수 통계 계산 | `src/stats.js` · `StatsVisitor` |
| Strategy | 선수 정렬 기준 교체 | `src/domain/rankings.js` · `RankingStrategy` |
| Observer | 데이터가 바뀌면 구독한 화면에 알림 | `src/data/store.js` · `ObservableStore` |
| Decorator | 저장 기능에 검사·변환·오류 안내 추가 | `src/data/repository.js` · `RepositoryDecorator` |

## 테스트와 배포

- **자동 검사:** push와 PR마다 GitHub Actions가 테스트와 빌드를 실행합니다. ([`ci.yml`](.github/workflows/ci.yml))
- **JCloud 배포:** `npm run build`로 만든 `dist` 폴더의 파일을 서버의 `/var/www/mini-todo`에 올리고 Nginx로 제공합니다. 설정은 [`deploy/nginx-mini-todo.conf`](deploy/nginx-mini-todo.conf)에 있습니다.

## 알려진 제한

- 선수와 일정은 수정할 수 없어서 삭제한 뒤 다시 등록해야 합니다.
- 배포 주소는 HTTPS가 아닌 HTTP입니다.
- 자동화 테스트는 검사와 계산 규칙을 다룹니다. 화면과 Security Rules는 직접 확인했습니다.

## 자료와 도움

- **수업 코드:** 7주차 React + Firebase 실습 코드(Firebase 연결, 로그인, 오류 안내, 배포 설정)에서 시작했습니다.
- **AI 활용:** Claude Code의 도움을 받아 화면 디자인, 테스트했습니다. 코드부분에서 구현이 안되거나 작동이 안되는 부분에서 도움을 받았습니다. 화면 동작과 접근 권한은 직접 확인했습니다.
- **이미지:** `src/assets/`의 맨체스터 유나이티드 엠블럼, 선수 사진, 챔피언스리그 트로피는 외부 이미지를 편집한 것이며, 권리는 각 권리자에게 있습니다.
  - 엠블럼 출처: (https://www.yna.co.kr/view/AKR20180117116400007)
  - 선수 사진 출처: (https://news.kbs.co.kr/news/view.do?ncd=5316606)
  - 트로피 출처: (https://namu.wiki/w/%EB%B9%85%20%EC%9D%B4%EC%96%B4)

## 기능 추가 및 오류 수정

추가로 구현한 기능과 수정한 오류입니다.

| 구분 | 내용 |
|---|---|
| 버그 수정 | 팀 득점을 선수 골 합계가 아닌 우리 팀 점수로 계산 (득점 선수를 일부만 적은 경기에서 득점이 적게 나오던 문제) |
| 버그 수정 | 목표 숫자가 0인 목표가 경기 없이도 '달성'으로 표시되던 문제 |
| 버그 수정 | Firestore 규칙이 일정 시간 24:00~29:59를 허용하던 문제, 선수 이름·득점 선수 수 제한을 화면 검사와 맞춤 |
| 버그 수정 | 오류 객체가 없을 때 `errorMessage()`가 멈추던 문제, 안내 문구 추가 |
| 기능 추가 | 선수 이름·포지션 수정, 같은 이름 선수 중복 등록 방지, 기록이 있는 선수 삭제 시 안내 |
| 기능 추가 | 다가오는 경기 일정 수정 |
| 기능 추가 | 홈 화면에 실점·골득실, 최근 5경기 흐름 표시 |
| 정리 | 팀 기록 화면의 중복 날짜 함수를 `todayString`으로 통일 |

테스트는 46개에서 59개로 늘었습니다. (`npm test`)
