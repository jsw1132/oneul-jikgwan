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
