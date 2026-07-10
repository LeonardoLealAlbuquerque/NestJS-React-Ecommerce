import { OrderStatus } from '../entities/order.entity';

export class OrderItemDto {
  id: string;
  productId: string;
  productName: string;
  priceAtPurchase: number;
  quantity: number;
  subtotal: number;
}

export class OrderDto {
  id: string;
  userId: string;
  status: OrderStatus;
  total: number;
  shippingAddress: Record<string, any>;
  items: OrderItemDto[];
  createdAt: Date;
  updatedAt: Date;
}
