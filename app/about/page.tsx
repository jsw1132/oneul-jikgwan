// 서비스 소개: 실시간 데이터 파이프라인, 사용하는 데이터, 점수 계산 방법

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import LiveBadge from "@/components/LiveBadge";
import { getCollectStats } from "@/lib/data";
import { COLLECT_AREAS } from "@/lib/stadiums";

export const metadata: Metadata = { title: "서비스 소개" };

const PIPE = [
  { icon: "🏙️", title: "서울 실시간 도시데이터", body: "서울시 Open API. 121개 핫스팟 중 경기장 주변 8곳" },
  { icon: "⏱️", title: "15분마다 자동 수집", body: "cron-job.org가 호출 + 방문 시 보조 수집 (중복 방지 잠금)" },
  { icon: "☁️", title: "클라우드 서버", body: "Vercel (Next.js) /api/collect 가 8곳을 받아 정리" },
  { icon: "🗄️", title: "데이터베이스", body: "Neon Postgres: 시계열 기록·최신값·경기 일정·수집 로그" },
  { icon: "🧮", title: "가공", body: "직관 컨디션·경기 시각 예보·빅매치 지수·예상 관중·퇴장 러시·인사이트" },
  { icon: "📱", title: "웹 서비스", body: "PC·휴대폰 어디서나, 홈 화면에 앱처럼 추가" },
];

const DATA = [
  ["👥 실시간 인구·혼잡도", "LIVE_PPLTN_STTS", "직관 컨디션, 혼잡 알림, 관중 유입 트래커, 성별·연령"],
  ["🔮 인구 예측 (12시간)", "FCST_PPLTN", "경기 시각 직관 컨디션, 언제 갈까, 경기 반영 예측"],
  ["🌤️ 날씨 + 24시간 예보", "WEATHER_STTS", "체감온도, 우천 위험, 준비물, 경기 시각 날씨"],
  ["😷 미세먼지·초미세먼지", "PM10 / PM25", "대기질 점수, 마스크 안내"],
  ["🛣️ 도로 소통", "ROAD_TRAFFIC_STTS", "주변 도로 지도, 자가용 추천, 퇴장 판단"],
  ["🚇 지하철 도착·승하차", "SUB_STTS · LIVE_SUB_PPLTN", "어느 역으로 갈까, 퇴장 러시 지표"],
  ["🚌 버스 승하차", "LIVE_BUS_PPLTN", "퇴장 러시 지표"],
  ["🅿️ 주차장", "PRK_STTS", "주변 주차장·요금"],
  ["🚲 따릉이", "SBIKE_STTS", "대여 가능 대수, 반납 빈 자리"],
  ["🍽️ 실시간 상권 (카드 결제)", "LIVE_CMRCL_STTS", "먹거리 업종별 혼잡, 주변 상권"],
];

async function Stats() {
  await connection();
  const st = await getCollectStats().catch(() => []);
  const total = st.reduce((a, r) => a + r.cnt, 0);
  const since = st.length ? new Date(Math.min(...st.map((r) => new Date(r.first).getTime()))) : null;
  return (
    <div className="grid grid-cols-3 gap-3 text-center">
      {[
        { k: "누적 기록", v: `${total.toLocaleString()}건` },
        { k: "수집 구역", v: `${COLLECT_AREAS.length}곳` },
        {
          k: "수집 시작",
          v: since ? since.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" }) : "-",
        },
      ].map((x) => (
        <div key={x.k} className="rounded-xl bg-white p-4">
          <p className="text-xs text-mute">{x.k}</p>
          <p className="mt-1 font-display text-2xl">{x.v}</p>
        </div>
      ))}
    </div>
  );
}

export default function About() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-6">
      <Link href="/" className="font-display text-xl text-ink hover:text-turf">
        오늘의 직관
      </Link>
      <h1 className="mt-3 font-display text-4xl">서비스 소개</h1>
      <p className="mt-2 max-w-2xl text-mute">
        서울 야구·축구·농구·배구 경기장 주변의 <b className="text-ink">실시간 도시 센서·통신 데이터</b>를 15분마다 모아서, 지금
        직관 가기 좋은지, 경기 시간엔 어떨지, 언제 어떻게 가고 언제 나오면 좋은지 알려주는 직관 도우미예요.
      </p>
      <div className="mt-4">
        <Suspense fallback={null}>
          <LiveBadge />
        </Suspense>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-2xl">실시간 데이터 파이프라인</h2>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PIPE.map((p, i) => (
            <li key={p.title} className="relative rounded-2xl border border-line bg-white p-4">
              <span className="absolute right-4 top-3 font-display text-3xl text-line">{i + 1}</span>
              <p className="text-2xl">{p.icon}</p>
              <p className="mt-1 font-bold">{p.title}</p>
              <p className="mt-1 text-sm text-mute">{p.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-4">
          <Suspense fallback={null}>
            <Stats />
          </Suspense>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl">사용하는 실시간 데이터 {DATA.length}종</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <thead className="bg-paper text-left text-xs text-mute">
              <tr>
                <th className="px-4 py-2.5">데이터</th>
                <th className="px-4 py-2.5">API 항목</th>
                <th className="px-4 py-2.5">이 사이트에서 쓰는 곳</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {DATA.map(([a, b, c]) => (
                <tr key={a}>
                  <td className="whitespace-nowrap px-4 py-2.5 font-semibold">{a}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-mute">{b}</td>
                  <td className="px-4 py-2.5">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display text-xl">직관 컨디션 (0~100)</h2>
          <p className="mt-1 text-sm text-mute">지금, 또는 경기 시각 예보로 계산한 ‘가기 좋은 정도’</p>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-mute">
              <tr>
                <th className="py-1">항목</th>
                <th>야외</th>
                <th>실내</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-1">👥 혼잡도</td>
                <td>30%</td>
                <td>50%</td>
              </tr>
              <tr>
                <td className="py-1">🌤️ 날씨 (체감온도·비·바람)</td>
                <td>40%</td>
                <td>20%</td>
              </tr>
              <tr>
                <td className="py-1">😷 대기질 (미세·초미세 중 나쁜 쪽)</td>
                <td>30%</td>
                <td>30%</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-3 text-sm">
            85점 이상 최고, 70점 이상 좋음, 50점 이상 보통, 그 아래는 비추천
            <br />
            <span className="text-mute">비·혹한·나쁜 공기 중 하나라도 심하면 최대 49점, 붐빔 등 한 항목이 40점 미만이면 최대 69점</span>
          </p>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <h2 className="font-display text-xl">빅매치 지수 (0~100)</h2>
          <p className="mt-1 text-sm text-mute">경기 일정으로 계산한 ‘그 경기가 얼마나 뜨거운지’ (직관 컨디션과 별개)</p>
          <ul className="mt-3 space-y-1 text-sm">
            <li>기본 20 + 공휴일 20 / 주말 15 / 금요일 6 + 주말 낮 5</li>
            <li>진출·승격 결정전 30, 플레이오프 25, S-더비 25, 아시아 대회 15</li>
            <li>라이벌 더비 12, 리턴매치 12, 단판 10, 최종전 8</li>
            <li>1·2위 맞대결 15, 상위권 맞대결 10, 1위 팀 6, 최하위 상대 −5</li>
          </ul>
          <p className="mt-3 text-sm">70+ 놓치면 아쉬운 빅매치 · 45+ 주목할 경기 · 그 아래 편하게 보기 좋은 경기</p>
          <p className="mt-1 text-xs text-mute">
            예상 관중 = 홈팀 시즌 평균 × 요일 배수 × 대회·매치업 배수 (좌석 수 상한)
          </p>
        </div>
      </section>

      <section className="mt-10 rounded-2xl border border-line bg-white p-5 text-sm">
        <h2 className="font-display text-xl">만든 방법</h2>
        <ul className="mt-2 grid gap-1 sm:grid-cols-2">
          <li>⚙️ Next.js (App Router) · TypeScript · Tailwind CSS</li>
          <li>☁️ Vercel 클라우드 배포 · Neon Postgres</li>
          <li>⏱️ cron-job.org 15분 예약 수집 + 방문 시 보조 수집</li>
          <li>🗺️ Leaflet + OpenStreetMap 지도 · Recharts 그래프</li>
          <li>📅 경기 일정: KBL · KOVO · 한국프로축구연맹 공식 발표</li>
          <li>🛡️ 팀 배지는 구단 로고 대신 팀 색으로 만든 방패</li>
        </ul>
      </section>
    </main>
  );
}
