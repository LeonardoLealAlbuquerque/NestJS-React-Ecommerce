export class CartItemResponseDto {
  id: string;
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export class CartResponseDto {
  id: string;
  totalItems: number;
  totalPrice: string;
  items: CartItemResponseDto[];
}