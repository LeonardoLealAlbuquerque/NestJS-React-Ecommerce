import { useEffect, useRef, useState, type ReactNode } from "react";
import CartContext from "./cart-context";
import type { ICartSummary, ICartSummaryItem } from "../interfaces/ICart";
import type { ICartItem } from "../interfaces/ICartItem";
import { toast } from "sonner";
import {
  addCartItem,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../services/cart";

const emptyCart: ICartSummary = {
  id: "",
  totalItems: 0,
  totalPrice: null,
  items: [],
};

function toCartItem(item: ICartSummaryItem): ICartItem {
  return {
    id: item.productId,
    name: item.productName,
    quantity: item.quantity,
    image: item.image,
    stock: item.stock,
  };
}

export default function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState(emptyCart);
  const [cartError, setCartError] = useState<string | null>(null);
  const cartVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const initialVersion = cartVersion.current;

    getCart()
      .then((cart) => {
        if (active && initialVersion === cartVersion.current) {
          setCart(cart);
          setCartError(null);
        }
      })
      .catch(() => {
        if (active) {
          setCartError("Não foi possível carregar o carrinho.");
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const addToCartHandler = async (item: ICartItem) => {
    try {
      const cart = await addCartItem({ productId: item.id, quantity: item.quantity });
      cartVersion.current += 1;
      setCart(cart);
      setCartError(null);
      toast.success("Produto adicionado ao carrinho.");
    } catch {
      toast.error("Não foi possível adicionar o produto ao carrinho.");
    }
  };

  const setItemQuantityHandler = async (item: ICartItem, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > item.stock) {
      return;
    }

    const cartItem = cart.items.find((entry) => entry.productId === item.id);
    if (!cartItem) {
      toast.error("Não foi possível encontrar o produto no carrinho.");
      return;
    }

    try {
      const updatedCart = await updateCartItem(cartItem.id, { quantity });
      cartVersion.current += 1;
      setCart(updatedCart);
      setCartError(null);
      toast.success("Quantidade do produto atualizada.");
    } catch {
      toast.error("Não foi possível atualizar a quantidade do produto.");
    }
  };

  const removeFromCartHandler = async (item: ICartItem) => {
    const cartItem = cart.items.find((entry) => entry.productId === item.id);
    if (!cartItem) {
      toast.error("Não foi possível encontrar o produto no carrinho.");
      return;
    }

    try {
      const updatedCart = await removeCartItem(cartItem.id);
      cartVersion.current += 1;
      setCart(updatedCart);
      setCartError(null);
      toast.success("Produto removido do carrinho.");
    } catch {
      toast.error("Não foi possível remover o produto do carrinho.");
    }
  };

  const clearCartHandler = () => {
    cartVersion.current += 1;
    setCart(emptyCart);
    setCartError(null);
  };

  const cartContext = {
    items: cart.items.map(toCartItem),
    totalQuantity: cart.totalItems,
    summary: cart,
    cartError,
    addItem: addToCartHandler,
    setItemQuantity: setItemQuantityHandler,
    removeItem: removeFromCartHandler,
    clearCart: clearCartHandler,
  };

  return (
    <CartContext.Provider value={cartContext}>{children}</CartContext.Provider>
  );
}