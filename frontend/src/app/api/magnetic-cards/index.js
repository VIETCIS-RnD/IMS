import { getFetcher, postFetcher, putFetcher, deleteFetcher } from "../globalFetcher";

export async function fetchMagneticCards(page, pageSize, search) {
  const url = `/api/magnetic-cards?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách thẻ từ hoặc chưa đăng nhập");
  return data;
}

export async function createMagneticCard(cardData) {
  const data = await postFetcher("/api/magnetic-cards/", cardData);
  if (!data) throw new Error("Lỗi khi tạo thẻ từ");
  return data;
}

export async function updateMagneticCard(id, cardData) {
  const data = await putFetcher(`/api/magnetic-cards/${id}`, cardData);
  if (!data) throw new Error("Lỗi khi cập nhật thẻ từ");
  return data;
}

export async function deleteMagneticCard(id) {
  await deleteFetcher(`/api/magnetic-cards/${id}`);
}

export async function getMagneticCards() {
  try {
    const data = await getFetcher("/api/magnetic-cards/list");
    return data || [];
  } catch (error) {
    console.error("Error fetching magnetic cards:", error);
    return [];
  }
}
