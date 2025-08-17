import { getFetcher } from "../globalFetcher";

export async function getTanks() {
  try {
    const data = await getFetcher("/api/tanks/list");
    return data || [];
  } catch (error) {
    console.error("Error fetching tanks:", error);
    return [];
  }
}
