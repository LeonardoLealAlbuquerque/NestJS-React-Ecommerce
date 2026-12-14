import { OrderStatus } from '../entities/order.entity';
import { AddressDto } from 'src/profile/dto/address.dto';
import { PaymentStatus } from 'src/payments/dto/payment-status.dto';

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
  idempotencyKey: string | null;
  status: OrderStatus;
  total: number | null;
  shippingAddress: AddressDto | null;
  paymentStatus: PaymentStatus;
  items: OrderItemDto[];
  createdAt: Date;
  updatedAt: Date;
}
