import { useReducer, type ReactNode } from "react";
import CartContext from "./cart-context";
import type { ICart } from "../interfaces/ICart";
import type { ICartItem } from "../interfaces/ICartItem";

const defaultContext: ICart = {
  items: [],
  totalQuantity: 0,
  totalAmount: 0,
  isCartShowing: false
};

interface IAction {
  type: string;
  data: ICartItem
}

const cartReducer = (state: ICart, action:IAction) => {
  const { type, data } = action;
  switch (type) {
    case "ADD":
      let newItems, totalQt, totalAmt;

      // check if cart empty, add
      let itemIndex = state.items.findIndex((item) => item.id === data.id);
      let currentItem = state.items[itemIndex];

      if (itemIndex !== -1) {
        // update existing item count and cart total quantity
        let updatedItem = {
          ...currentItem,
          quantity: currentItem.quantity + data.quantity,
        };
        // copy items array
        newItems = [...state.items];
        newItems[itemIndex] = updatedItem;
      } else {
        newItems = [...state.items, data];
      }

      totalQt = state.totalQuantity + data.quantity;
      totalAmt = state.totalAmount + data.currentPrice * data.quantity;

      return {
        ...state,
        items: newItems,
        totalQuantity: totalQt,
        totalAmount: totalAmt,
      };
    case "REMOVE":
      let { id, quantity } = data;
      let index = state.items.findIndex((item) => item.id === id);

      let current = state.items[index];
      if (index !== -1) {
        let newItems, totalQt, totalAmt;
        let countDiff = current.quantity - quantity;

        totalAmt = state.totalAmount - countDiff * current.currentPrice;

        if (current.quantity === 1 || type === "REMOVE") {
          // remove item entirely f rom cart
          totalQt = 0;
          (totalAmt = state.totalAmount - current.currentPrice * current.quantity);
          newItems = state.items.filter((item) => item.id !== current.id);
        } else {
          // reduce item count
          let newItem = {
            ...current,
            quantity: quantity,
          };
          newItems = [...state.items];
          newItems[index] = newItem;

          totalQt = state.totalQuantity - countDiff;
        }
        return {
          ...state,
          items: newItems,
          totalAmount: totalAmt,
          totalQuantity: totalQt,
        };
      } else {
        return state;
      }
  }
  return defaultContext;
};

export default function CartProvider({ children }:{children: ReactNode}) {
  const [cartState, cartDispatcher] = useReducer(cartReducer, defaultContext);

  const addToCartHandler = (item: ICartItem) => {
    cartDispatcher({ type: "ADD", data: item });
  };

  const removeFromCartHandler = (item: ICartItem) => {
    cartDispatcher({ type: "REMOVE", data: item }); 
  };

  const onDelete = (item: ICartItem) =>{
    cartDispatcher({type: "DELETE" , data: item})
  }

  const cartContext = {
    items: cartState.items,
    isCartShowing: cartState.isCartShowing,
    totalQuantity: cartState.totalQuantity,
    totalAmount: cartState.totalAmount,
    addItem: addToCartHandler,
    removeItem: removeFromCartHandler,
    onDelete: onDelete
  };

  return (
    <CartContext.Provider value={cartContext}>{children}</CartContext.Provider>
  );
}