export type OrderStatus =
  "PENDING" | "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED";

export type PaymentStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface IOrderItem {
  id: string;
  productId: string;
  productName: string;
  priceAtPurchase: number;
  quantity: number;
  subtotal: number;
}

export interface IShippingAddress {
  cep: string;
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  zipCode?: string;
}

export interface IOrder {
  id: string;
  userId: string;
  idempotencyKey: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  total: number | null;
  shippingAddress: IShippingAddress | null;
  items: IOrderItem[];
  createdAt: string;
  updatedAt: string;
}
