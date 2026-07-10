import useMyContext from '../../hooks/useMyContext';
import CartContext from '../../context/cart-context';

import s from './Cart.module.css';
import CartIcon from '../../icons/cartIcon';
import type { ICartItem } from '../../interfaces/ICartItem';

interface IAddToCartProps {
  item: ICartItem,
  quantity: number;
  action?: string;
}

export default function AddToCart({ item, quantity, action }: IAddToCartProps) {
  const { items, addItem, removeItem } = useMyContext(CartContext);

  const addToCartHandler = () => {
    if (quantity === 0) return;

    const newItem = { ...item, quantity: quantity };

    if (action === 'inc') {
      addItem(newItem);
    } else if (action === 'dec') {
      if (items.length > 0) {
        removeItem(newItem);
      } else {
        addItem(newItem);
      }
    }
  }

  return (
    <button className={`noBtn ${s.addToCartBtn}`} onClick={addToCartHandler}>
      <span className={s.cartIcon}>
        <CartIcon fill={`#fff`} />
      </span>
      <span>Adicionar no Carrinho</span>
    </button>
  )
}