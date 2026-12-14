export class CartItemResponseDto {
  id: string;
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
  image: string;
  stock: number;
}

export class CartResponseDto {
  id: string;
  totalItems: number;
  totalPrice: string | null;
  items: CartItemResponseDto[];
}