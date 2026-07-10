import { useState } from "react";

import s from './Cart.module.css';
import CartIncrement from "./cartIncrement";
import AddToCart from "./addToCart";
import type { ICartItem } from "../../interfaces/ICartItem";

export default function CartAction({ item }: { item: ICartItem }) {
  const [incDefault, setIncDefault] = useState<number>(0);
  const [incAction, setIncAction] = useState(undefined);

  return (
    <div className={s.cartActionWrapper}>
      <CartIncrement inc={incDefault} onInc={setIncDefault} onIncAct={setIncAction} />
      <AddToCart item={item} quantity={incDefault} action={incAction} />
    </div>
  );
}