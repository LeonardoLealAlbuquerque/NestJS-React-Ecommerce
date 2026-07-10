import type { ICartItem } from "./ICartItem";

export interface ICart {
  items: ICartItem[];
  totalQuantity: number;
  totalAmount: number;
  isCartShowing: boolean;
}