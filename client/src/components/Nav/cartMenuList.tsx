import useMyContext from '../../hooks/useMyContext';
import CartContext from '../../context/cart-context';

import s from "./Nav.module.css";
import DeleteIcon from '../../icons/deleteIcon';
import { formatPrice } from '../../utils/formatPrice';

export default function CartMenuList() {
  const {items, removeItem} = useMyContext(CartContext);
  return (
    <ul className={`noList ${s.cartMenuListWrapper}`}>
      {
        items.map( (item, i) => {
            return (
                <li className={s.cartMenuListItem} key={i}>
                    <span className={s.itemImg}><img src={item.image} /></span>
                    <span className={s.itemInfo}>
                        {item.name}
                        <span className={s.itemPrice}>
                            {formatPrice(item.currentPrice)} x {item.quantity} <span>{formatPrice(item.currentPrice * item.quantity)}</span>
                        </span>
                    </span>
                    <span className={s.itemDelete} onClick={()=>removeItem(item)}>
                        <DeleteIcon  />
                    </span>
                </li>
            )
        })
      }
    </ul>
  )
}