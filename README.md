# 오늘의 직관

서울시 실시간 도시데이터로 서울 프로스포츠 경기장의 혼잡, 날씨, 대기질, 교통을 모아
"지금 직관 가도 될까?"를 알려주는 웹 서비스입니다.

- 사이트: https://oneul-jikgwan.vercel.app
- 경기장: 잠실야구장, 고척스카이돔, 서울월드컵경기장, 목동종합운동장, 잠실학생체육관, 장충체육관
- 홈팀: LG, 두산, 키움, FC서울, 서울 이랜드, 서울 SK, 서울 삼성, 우리카드, GS칼텍스

## 주요 기능

- 경기장별 직관 점수 (혼잡, 날씨, 대기질을 합친 0~100점)
- 언제 가면 덜 붐빌까: 수집 기록, 평소 같은 시간, 서울시 12시간 예측, 경기 반영 예측
- 경기 일정: 예상 관중, 추천 도착 시간, 입장·퇴장 러시, 빅매치 지수, 내 팀 맞춤 추천
- 퇴장 판단: 최근 10분 지하철·버스 승차를 30분 평균과 비교
- 가는 길, 날씨와 준비물, 주변 먹거리

## 구조

```
서울시 실시간 도시데이터 API
  → cron-job.org가 15분마다 /api/collect 호출
  → Neon(Postgres)에 저장
  → Next.js(Vercel)에서 점수 계산 후 화면 표시
```

| 경로 | 내용 |
| --- | --- |
| `app/page.tsx` | 메인 화면 |
| `app/stadium/[id]/page.tsx` | 경기장 화면 (지금, 경기, 가는 길, 먹거리, 날씨 탭) |
| `app/api/collect` | 데이터 수집 |
| `app/api/health` | 수집 상태 확인 |
| `lib/seoul.ts` | 서울시 API 호출 |
| `lib/db.ts`, `lib/collect.ts`, `lib/data.ts` | 저장과 조회 |
| `lib/score.ts`, `lib/gamecond.ts` | 직관 점수 |
| `lib/games.ts` | 경기 일정, 관중 예측, 빅매치 지수 |
| `lib/exit.ts` | 퇴장 러시 판단 |
| `lib/stadiums.ts`, `lib/teams.ts`, `lib/venue.ts` | 경기장, 팀, 꿀팁 정보 |

## 실행

1. `.env.example`을 복사해 `.env.local`을 만들고 값을 채운다.
2. `npm install`
3. `npm run dev` 후 http://localhost:3000 접속

## 데이터 출처

- 서울 열린데이터광장 「서울시 실시간 도시데이터」
- 경기 일정: K리그, KBL, KOVO 공식 홈페이지
