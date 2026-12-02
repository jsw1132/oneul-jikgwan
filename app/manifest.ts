import type { MetadataRoute } from "next";

// 휴대폰 홈 화면에 앱처럼 추가할 수 있게
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "오늘의 직관",
    short_name: "오늘의 직관",
    description: "서울 실시간 도시데이터로 보는 경기장 직관 컨디션",
    start_url: "/",
    display: "standalone",
    background_color: "#eef3ef",
    theme_color: "#13241b",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
