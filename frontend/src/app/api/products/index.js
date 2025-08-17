import { getFetcher } from "../globalFetcher";

export async function getProducts() {
  try {
    const data = await getFetcher("/api/products/list");
    return data || [];
  } catch (error) {
    console.error("Error fetching products:", error);
    return [];
  }
}
