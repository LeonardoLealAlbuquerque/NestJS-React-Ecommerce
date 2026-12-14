import { useState } from "react";

import s from './Cart.module.css';
import CartIncrement from "./cartIncrement";
import AddToCart from "./addToCart";
import type { ICartItem } from "../../interfaces/ICartItem";

type CartActionProps = {
  item: ICartItem;
  stock: number;
};

export default function CartAction({ item, stock }: CartActionProps) {
  const [quantity, setQuantity] = useState(1);
  const normalizedStock = Math.max(0, stock);
  const selectedQuantity = normalizedStock === 0 ? 0 : Math.min(quantity, normalizedStock);

  return (
    <div className={s.cartActionWrapper}>
      <CartIncrement
        quantity={selectedQuantity}
        stock={normalizedStock}
        onQuantityChange={setQuantity}
      />
      <AddToCart
        item={item}
        quantity={selectedQuantity}
        disabled={normalizedStock === 0}
      />
    </div>
  );
}