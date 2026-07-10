import { useState } from "react";
import image_avatar from '../../assets/image_avatar.png';
import logo from '../../assets/logo.svg';
import s from "./Nav.module.css";
import useMyContext from "../../hooks/useMyContext.tsx";
import CartContext from "../../context/cart-context.ts";
import FullNavMenu from "./FullNavMenu.tsx";
import Hamburger from "./Hamburger.tsx";
import CartMenu from "./cartMenu.tsx";
import CartIcon from "../../icons/cartIcon.tsx";


export default function Nav() {
  const { items, totalQuantity } = useMyContext(CartContext);
  const [showCart, setShowCart] = useState(false);

  const showCartHandler = () => setShowCart(!showCart);
  
  return (
    <nav className={`${s.navWrapper}`}>
      <div className={s.navLft}>
        <div className={s.logo}>
          <img
            src={logo}
            alt="Company logo."
          />
        </div>
        <Hamburger />
        <FullNavMenu />
      </div>
      <div className={s.navRht}>
        <div className={s.cart} onClick={showCartHandler}>
          <CartIcon />
          {items.length > 0 && (
            <span className={s.cartIconCount}>{totalQuantity}</span>
          )}
        </div>
        {showCart && <CartMenu items={items} onShowCart={showCartHandler} />}
        <div className={s.profile}>
          <img
            src={image_avatar}
            alt="Profile image"
          />
        </div>
      </div>
    </nav>
  );
}