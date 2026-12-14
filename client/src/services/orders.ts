import Api from "./api";
import type { IOrder, IShippingAddress } from "../interfaces/IOrder";

export interface CreateOrderPayload {
  shippingAddress: IShippingAddress;
}

export interface IPaymentPreference {
  orderId: string;
  paymentStatus: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  checkoutUrl: string;
}

export async function createOrder(
  payload: CreateOrderPayload,
  idempotencyKey: string,
): Promise<IOrder> {
  const { data } = await Api.post<IOrder>("/orders", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  console.log(data)
  return data;
}

export async function getOrder(orderId: string): Promise<IOrder> {
  const { data } = await Api.get<IOrder>(`/orders/${orderId}`);
  console.log(data)
  return data;
}

export async function createPaymentPreference(
  orderId: string,
): Promise<IPaymentPreference> {
  const { data } = await Api.post<IPaymentPreference>(
    `/api/v1/orders/${encodeURIComponent(orderId)}/payment-preference`,
  );
  console.log(data);
  return data;
}
