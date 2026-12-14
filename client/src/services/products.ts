import Api from "./api";
import type { IProduct } from "../interfaces/IProduct";
import type { IPaginatedResponse } from "../interfaces/IPagination";

export async function getAllProducts(
  params?: Record<string, unknown>,
): Promise<IPaginatedResponse<IProduct>> {
  const { data } = await Api.get<IPaginatedResponse<IProduct>>(
    "/api/v1/products",
    { params },
  );
  return data;
}

export async function getProductsPage({
  page,
  limit,
  params,
}: {
  page: number;
  limit: number;
  params?: Record<string, unknown>;
}): Promise<IPaginatedResponse<IProduct>> {
  const { data } = await Api.get<IPaginatedResponse<IProduct>>(
    "/api/v1/products",
    {
      params: { ...params, page, limit },
    },
  );
  return data;
}

export async function getProductById(
  id: string
): Promise<IProduct> {
  const { data } = await Api.get<IProduct>(`/api/v1/products/${id}`);
  return data;
}
