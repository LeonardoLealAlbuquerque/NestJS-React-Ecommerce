import { Navigate, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/authContext";

export default function AdminLayout() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) return <Navigate to="/signin" replace />;
  if (!isAdmin) return <Navigate to="/home" replace />;

  return (
    <div style={{ minHeight: "100vh", background: "#f7f7f7" }}>
      <nav
        style={{
          display: "flex",
          gap: 16,
          alignItems: "center",
          padding: "16px 24px",
          background: "#1f2937",
        }}
      >
        <strong style={{ color: "white", marginRight: 16 }}>Administração</strong>
        <NavLink to="/admin/products" style={{ color: "white" }}>
          Produtos
        </NavLink>
        <NavLink to="/admin/orders" style={{ color: "white" }}>
          Pedidos
        </NavLink>
        <NavLink to="/home" style={{ color: "white", marginLeft: "auto" }}>
          Loja
        </NavLink>
      </nav>
      <main style={{ maxWidth: 1200, margin: "0 auto", padding: 24 }}>
        <Outlet />
      </main>
    </div>
  );
}
