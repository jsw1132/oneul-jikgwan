# 오늘의 직관

서울 실시간 도시데이터 API로 서울 프로스포츠 경기장(잠실·고척·상암·목동·장충)의
혼잡도, 날씨, 대기질, 교통 정보를 실시간으로 보여주고, 수집한 데이터를 쌓아
"평소 대비 혼잡", "언제 가면 좋을지"를 알려주는 직관 가이드 서비스입니다.

## 구조
- `lib/stadiums.ts` : 경기장과 수집 지역 설정
- `lib/seoul.ts` : 서울 실시간 도시데이터 API 호출·파싱
- `lib/db.ts` : Postgres(Neon) 연결과 테이블 생성
- `app/api/collect` : 데이터 수집 API (15분마다 호출)
- `.github/workflows/collect.yml` : GitHub Actions 스케줄러

## 실행
1. `.env.example` 을 복사해 `.env.local` 을 만들고 값을 채운다.
2. `npm install`
3. `npm run dev` 후 http://localhost:3000
4. 수집 테스트: `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/collect`

데이터 출처: 서울 열린데이터광장 「서울시 실시간 도시데이터」
