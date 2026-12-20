import type { Metadata } from "next";
import "@fontsource/black-han-sans/400.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://oneul-jikgwan.vercel.app"),
  title: { default: "오늘의 직관", template: "%s · 오늘의 직관" },
  description: "서울 야구·축구·농구·배구 경기장, 지금 가도 좋을까? 서울 실시간 도시데이터로 보는 직관 컨디션",
  openGraph: {
    title: "오늘의 직관",
    description: "서울 실시간 도시데이터로 보는 경기장 직관 컨디션 · 빅매치 지수 · 퇴장 러시",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
    locale: "ko_KR",
    type: "website",
  },
  appleWebApp: { title: "오늘의 직관", capable: true, statusBarStyle: "default" },
};

export const viewport = { themeColor: "#13241b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
