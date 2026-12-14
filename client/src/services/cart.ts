import Api from "./api";
import type { ICartSummary } from "../interfaces/ICart";

export interface AddCartItemPayload {
  productId: string;
  quantity: number;
}

export interface UpdateCartItemPayload {
  quantity: number;
}

export async function getCart(): Promise<ICartSummary> {
  const { data } = await Api.get<ICartSummary>("/cart");
  return data;
}

export async function addCartItem(
  payload: AddCartItemPayload,
): Promise<ICartSummary> {
  const { data } = await Api.post<ICartSummary>("/cart", payload);
  return data;
}

export async function updateCartItem(
  cartItemId: string,
  payload: UpdateCartItemPayload,
): Promise<ICartSummary> {
  const { data } = await Api.patch<ICartSummary>(
    `/cart/${cartItemId}`,
    payload,
  );
  return data;
}

export async function removeCartItem(
  cartItemId: string,
): Promise<ICartSummary> {
  await Api.delete(`/cart/${cartItemId}`);
  return getCart();
}
