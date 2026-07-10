import { BrowserRouter, Routes, Route } from "react-router-dom";
import { lazy, Suspense } from "react";
import ShopLayout from "../components/Layout/shopLayout";
import AuthLayout from "../components/Layout/AuthLayout";
import Profile from "../pages/profile/profile";

const Signin = lazy(() => import("../pages/signIn/signIn"));
const Signup = lazy(() => import("../pages/signUp/signUp"));
const Home = lazy(() => import("../pages/home/home"));
const ProductPage = lazy(() => import("../pages/product/productPage"));

export default function RoutesApp() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div>Loading...</div>}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/signin" element={<Signin />} />
            <Route path="/signup" element={<Signup />} />
          </Route>
          <Route element={<ShopLayout />}>
            <Route path="/home" element={<Home />} />
            <Route path="/user" element={<Profile />} />

            <Route path="/product/:id" element={<ProductPage />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
