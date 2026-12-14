import { useNavigate } from "react-router-dom";

import s from "./Nav.module.css";
import CartMenuList from "./cartMenuList";
import type { ICartItem } from "../../interfaces/ICartItem";

type CartMenuProps = {
  items: ICartItem[];
  onShowCart: () => void;
};

export default function CartMenu({ items, onShowCart }: CartMenuProps) {
  const navigate = useNavigate();

  const cartMenu =
    items.length > 0 ? (
      <CartMenuList />
    ) : (
      <span className={s.empty}>Seu carrinho está vazio.</span>
    );

  return (
    <div className={s.cartMenuWrapper} id="cart-menu">
      <div className={`${s.cartMenuHeader} ${s.item}`}>Carrinho</div>
      <div className={`${s.cartMenuContent} ${s.item}`}>{cartMenu}</div>
      {items.length > 0 && (
        <div className={s.cartMenuBtnWrapper}>
          <button
            className={`noBtn ${s.cartMenuBtn}`}
            type="button"
            onClick={() => {
              onShowCart();
              navigate("/checkout");
            }}
          >
            Finalizar compra
          </button>
          <button
            className={`noBtn ${s.cartMenuSecondary}`}
            type="button"
            onClick={() => {
              onShowCart();
              navigate("/home");
            }}
          >
            Continuar comprando
          </button>
        </div>
      )}
    </div>
  );
}
