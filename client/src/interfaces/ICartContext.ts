import type { ICartItem } from "./ICartItem";
import type { ICartSummary } from "./ICart";

export interface ICartContextType {
  items: ICartItem[];
  totalQuantity: number;
  summary: ICartSummary;
  cartError: string | null;
  addItem: (item: ICartItem) => Promise<void>;
  setItemQuantity: (item: ICartItem, quantity: number) => Promise<void>;
  removeItem: (item: ICartItem) => Promise<void>;
  clearCart: () => void;
}