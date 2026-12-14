import useMyContext from '../../hooks/useMyContext';
import CartContext from '../../context/cart-context';

import s from "./Nav.module.css";
import DeleteIcon from '../../icons/deleteIcon';
import type { ICartItem } from '../../interfaces/ICartItem';
import { formatPrice } from '../../utils/formatPrice';

export default function CartMenuList() {
  const { items, summary, setItemQuantity, removeItem } = useMyContext(CartContext);

  const changeQuantity = async (item: ICartItem, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.stock) {
      return;
    }

    await setItemQuantity(item, quantity);
  };

  const removeItemFromCart = async (item: ICartItem) => {
    await removeItem(item);
  };

  return (
    <>
      <ul className={`noList ${s.cartMenuListWrapper}`}>
      {
        items.map((item) => {
            const summaryItem = summary.items.find(
              (cartItem) => cartItem.productId === item.id,
            );
            return (
                <li className={s.cartMenuListItem} key={item.id}>
                    <span className={s.itemImg}>
                      <img src={item.image} alt="" />
                    </span>
                    <span className={s.itemInfo}>
                        {item.name}
                        <span className={s.itemQuantityControls}>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                            aria-label={`Diminuir quantidade de ${item.name}`}
                          >
                            -
                          </button>
                          <span aria-live="polite" aria-label={`Quantidade: ${item.quantity}`}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item, item.quantity + 1)}
                            disabled={item.quantity >= item.stock}
                            aria-label={`Aumentar quantidade de ${item.name}`}
                          >
                            +
                          </button>
                        </span>
                    </span>
                    {summaryItem && (
                        <span className={s.itemSubtotal}>
                          <span className={s.itemSubtotalLabel}>Subtotal:</span>
                          <strong>{formatPrice(summaryItem.subtotal)}</strong>
                        </span>
                    )}
                    <button
                      type="button"
                      className={s.itemDelete}
                        onClick={() => removeItemFromCart(item)}
                      aria-label={`Remover ${item.name} do carrinho`}
                    >
                        <DeleteIcon />
                    </button>
                </li>
            )
        })
      }
      </ul>
      <div className={s.cartSummary} aria-live="polite">
        <span>Quantidade total: {summary.totalItems}</span>
        <strong>Subtotal: {summary.totalPrice ?? formatPrice(0)}</strong>
      </div>
    </>
  )
}