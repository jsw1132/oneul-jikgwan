// 상세 페이지에서 쓰는 "지금 바로" 데이터 (지하철 도착 등)
// 15분마다 저장한 값은 열차 도착 정보로 쓰기엔 너무 오래돼서,
// 상세 페이지를 열 때 API를 직접 부르고 1분 동안만 캐시한다.

import { cacheLife } from "next/cache";
import { fetchCityData, type CityData } from "./seoul";

export async function getLiveCity(area: string): Promise<CityData | null> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 60, expire: 300 });
  try {
    return await fetchCityData(area);
  } catch {
    return null;
  }
}
