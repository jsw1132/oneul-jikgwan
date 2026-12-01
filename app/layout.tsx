import type { Metadata } from "next";
// 제목·전광판 숫자용 굵은 한글 서체 (경기장 안내판 느낌). 패키지로 넣어 외부 폰트 서버에 의존하지 않음
import "@fontsource/black-han-sans/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "오늘의 직관",
  description: "서울 실시간 도시데이터로 보는 경기장 직관 컨디션",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        {/* 한글 웹폰트 (Pretendard) */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
