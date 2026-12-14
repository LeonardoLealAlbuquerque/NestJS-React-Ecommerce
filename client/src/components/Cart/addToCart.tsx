import useMyContext from '../../hooks/useMyContext';
import CartContext from '../../context/cart-context';

import s from './Cart.module.css';
import CartIcon from '../../icons/cartIcon';
import type { ICartItem } from '../../interfaces/ICartItem';

interface IAddToCartProps {
  item: ICartItem;
  quantity: number;
  disabled: boolean;
}

export default function AddToCart({
  item,
  quantity,
  disabled,
}: IAddToCartProps) {
  const { addItem } = useMyContext(CartContext);

  const addToCartHandler = () => {
    if (disabled || quantity < 1) return;
    addItem({ ...item, quantity });
  };

  return (
    <button
      type="button"
      className={`noBtn ${s.addToCartBtn}`}
      onClick={addToCartHandler}
      disabled={disabled}
      aria-label={
        disabled
          ? "Produto indisponível"
          : `Adicionar ${quantity} unidade(s) ao carrinho`
      }
    >
      <span className={s.cartIcon}>
        <CartIcon fill={`#fff`} />
      </span>
      <span>Adicionar no Carrinho</span>
    </button>
  )
}