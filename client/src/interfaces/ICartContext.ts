import type { ICartItem } from "./ICartItem";

export interface ICartContextType {
  items: ICartItem[];
  totalQuantity: number;
  totalAmount: number;
  isCartShowing: boolean;
  addItem: (item: ICartItem) => void;
  removeItem: (item: ICartItem) => void;
  onDelete: (item: ICartItem) => void;    
}