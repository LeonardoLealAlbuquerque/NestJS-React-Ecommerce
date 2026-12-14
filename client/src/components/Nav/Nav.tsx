import { useCallback, useRef, useState } from "react";

import s from "./Nav.module.css";
import useMyContext from "../../hooks/useMyContext.tsx";
import CartContext from "../../context/cart-context.ts";
import FullNavMenu from "./FullNavMenu.tsx";
import Hamburger from "./Hamburger.tsx";
import CartMenu from "./cartMenu.tsx";
import CartIcon from "../../icons/cartIcon.tsx";
import SearchBar from "./searchBar.tsx";
import AccountMenu from "./accountMenu.tsx";
import useOnClickOutside from "../../hooks/useOnClickOutside.tsx";

export default function Nav() {
  const { items, totalQuantity, cartError } = useMyContext(CartContext);
  const [openMenu, setOpenMenu] = useState<"cart" | "account" | null>(null);
  const cartRef = useRef<HTMLDivElement>(null);

  const toggleMenu = (menu: "cart" | "account") => {
    setOpenMenu((current) => (current === menu ? null : menu));
  };

  const closeMenus = useCallback(() => setOpenMenu(null), []);
  useOnClickOutside(cartRef, closeMenus, openMenu === "cart");

  return (
    <nav className={`${s.navWrapper}`}>
      <div className={s.navLft}>
        <Hamburger />
        <FullNavMenu />
      </div>
      <SearchBar />
      <div className={s.navRht}>
        {cartError && (
          <span className={s.cartError} role="alert">
            {cartError}
          </span>
        )}
        <div className={s.cartSlot} ref={cartRef}>
          <button
            type="button"
            className={`${s.cart} noBtn`}
            onClick={() => toggleMenu("cart")}
            aria-expanded={openMenu === "cart"}
            aria-controls="cart-menu"
            aria-label={`Abrir carrinho, ${totalQuantity} item(s)`}
          >
            <CartIcon />
            {items.length > 0 && (
              <span className={s.cartIconCount}>{totalQuantity}</span>
            )}
          </button>
          {openMenu === "cart" && (
            <CartMenu items={items} onShowCart={closeMenus} />
          )}
        </div>
        <AccountMenu
          open={openMenu === "account"}
          onToggle={() => toggleMenu("account")}
          onClose={closeMenus}
        />
      </div>
    </nav>
  );
}
