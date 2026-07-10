import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/authContext";

export default function AuthLayout() {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}