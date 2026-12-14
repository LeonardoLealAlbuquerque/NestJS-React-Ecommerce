export enum PaymentStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

export class PaymentPreferenceResponseDto {
  orderId: string;
  paymentStatus: PaymentStatus;
  checkoutUrl: string;
}

export class OrderPaymentStatusDto {
  paymentStatus: PaymentStatus;
}
