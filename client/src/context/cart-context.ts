import React from "react";
import type { ICartContextType } from "../interfaces/ICartContext";

const CartContext = React.createContext<ICartContextType | undefined>(undefined);

export default CartContext;