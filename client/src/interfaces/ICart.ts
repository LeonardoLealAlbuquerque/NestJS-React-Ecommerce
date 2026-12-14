export interface ICartSummaryItem {
  id: string;
  productId: string;
  productName: string;
  price: number;
  quantity: number;
  subtotal: number;
  image: string;
  stock: number;
}

export interface ICartSummary {
  id: string;
  totalItems: number;
  totalPrice: string | null;
  items: ICartSummaryItem[];
}
