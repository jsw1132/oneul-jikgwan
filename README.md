# 오늘의 직관

지능사물인터넷 기말 프로젝트로 만든 서울 프로스포츠 직관 도우미입니다.

사이트: https://oneul-jikgwan.vercel.app

## 대상 경기장

잠실야구장, 고척스카이돔, 서울월드컵경기장, 목동종합운동장, 잠실학생체육관, 장충체육관

## 할 수 있는 것

- 경기장마다 혼잡, 날씨, 대기질을 합쳐서 0~100점으로 보여줌
- 시간대별로 언제 가면 덜 붐비는지 그래프로 보여줌 (실제 수집값, 평소 값, 서울시 예측, 경기 반영 예측)
- 경기 일정에 예상 관중, 추천 도착 시간, 입장/퇴장 러시 시간 표시
- 경기 끝날 때쯤 지하철/버스 승차 인원을 보고 지금 나가도 되는지 판단
- 가는 길, 날씨랑 준비물, 주변 먹거리 정보

## 구조

서울시 API → cron-job.org가 15분마다 `/api/collect` 호출 → Neon(Postgres)에 저장 → Vercel의 Next.js에서 계산해서 화면에 표시

주요 파일

- `app/page.tsx` 메인 화면
- `app/stadium/[id]/page.tsx` 경기장 상세 화면
- `app/api/collect` 데이터 수집, `app/api/health` 수집 상태 확인
- `lib/seoul.ts` 서울시 API 호출
- `lib/db.ts`, `lib/collect.ts`, `lib/data.ts` 저장, 조회
- `lib/score.ts`, `lib/gamecond.ts` 점수 계산
- `lib/games.ts` 경기 일정, 관중 예측, 빅매치
- `lib/exit.ts` 퇴장 판단
- `lib/stadiums.ts`, `lib/teams.ts`, `lib/venue.ts` 경기장, 팀, 꿀팁 데이터

## 실행 방법

```
npm install
npm run dev
```

`.env.example` 보고 `.env.local` 만들어서 키를 넣어야 돌아갑니다.

## 데이터

- 서울 열린데이터광장 서울시 실시간 도시데이터
- 경기 일정은 각 리그 공식 홈페이지 참고
