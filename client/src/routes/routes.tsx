import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense } from "react";
import ShopLayout from "../components/Layout/shopLayout";
import AuthLayout from "../components/Layout/AuthLayout";
import Profile from "../pages/profile/profile";
import AdminLayout from "../components/Layout/AdminLayout";
import AdminProducts from "../pages/admin/AdminProducts";
import AdminOrders from "../pages/admin/AdminOrders";

const Signin = lazy(() => import("../pages/signIn/signIn"));
const Signup = lazy(() => import("../pages/signUp/signUp"));
const Home = lazy(() => import("../pages/home/home"));
const ProductPage = lazy(() => import("../pages/product/productPage"));
const Checkout = lazy(() => import("../pages/checkout/checkout"));
const OrderConfirmation = lazy(
  () => import("../pages/orders/orderConfirmation"),
);

export default function RoutesApp() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route element={<AuthLayout />}>
            <Route path="/signin" element={<Signin />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
          <Route element={<ShopLayout />}>
            <Route path="/home" element={<Home />} />
            <Route path="/user" element={<Profile />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/orders/:id" element={<OrderConfirmation />} />

            <Route path="/product/:id" element={<ProductPage />} />
          </Route>
          <Route element={<AdminLayout />}>
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
