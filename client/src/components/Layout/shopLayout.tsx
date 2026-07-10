import CartProvider from "../../context/cartProvider";
import Header from "../header/header";
import Footer from "../footer/footer";
import { useAuth } from "../../context/authContext";
import { Navigate, Outlet } from "react-router-dom";

export default function ShopLayout(){
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace />;
  }

    return (
        <CartProvider>
            <Header/>
            <Outlet />
            <Footer/>
        </CartProvider>
    )
}