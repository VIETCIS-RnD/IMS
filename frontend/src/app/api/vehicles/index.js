import { getFetcher, postFetcher, putFetcher, deleteFetcher } from "../globalFetcher";

export async function fetchVehicles(page, pageSize, search) {
  const url = `/api/vehicles?page=${page + 1}&page_size=${pageSize}&search=${
    search || ""
  }`;
  const data = await getFetcher(url);
  if (!data) throw new Error("Lỗi khi tải danh sách phương tiện hoặc chưa đăng nhập");
  return data;
}

export async function createVehicle(vehicleData) {
  const data = await postFetcher("/api/vehicles/", vehicleData);
  if (!data) throw new Error("Lỗi khi tạo phương tiện");
  return data;
}

export async function updateVehicle(id, vehicleData) {
  const data = await putFetcher(`/api/vehicles/${id}`, vehicleData);
  if (!data) throw new Error("Lỗi khi cập nhật phương tiện");
  return data;
}

export async function deleteVehicle(id) {
  await deleteFetcher(`/api/vehicles/${id}`);
}

export async function getVehicles() {
  try {
    const data = await getFetcher("/api/vehicles/list");
    return data || [];
  } catch (error) {
    console.error("Error fetching vehicles:", error);
    return [];
  }
}
