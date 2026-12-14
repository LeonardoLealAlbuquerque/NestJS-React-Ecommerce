import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";

export interface AuthContextType {
  isAuthenticated: boolean;
  role: "admin" | "customer" | "seller" | null;
  isAdmin: boolean;
  login: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [role, setRole] = useState<"admin" | "customer" | "seller" | null>(null);
  const [loading, setLoading] = useState(true);

  function readRole(accessToken: string) {
    try {
      const payload = JSON.parse(atob(accessToken.split(".")[1]));
      return (payload.role as "admin" | "customer" | "seller") ?? null;
    } catch {
      return null;
    }
  }

  useEffect(() => {
    async function restoreSession() {
      const refreshToken = localStorage.getItem("refreshToken");

      if (!refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.post(
          `${import.meta.env.VITE_API_URL}/auth/refresh`,
          { refreshToken },
        );

        localStorage.setItem("accessToken", res.data.accessToken);
        setIsAuthenticated(true);
        setRole(readRole(res.data.accessToken));
      } catch {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        setIsAuthenticated(false);
        setRole(null);
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  const login = (accessToken: string, refreshToken: string) => {
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("refreshToken", refreshToken);
    setIsAuthenticated(true);
    setRole(readRole(accessToken));
  };

  const logout = () => {
    localStorage.clear();
    setIsAuthenticated(false);
    setRole(null);
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        role,
        isAdmin: role === "admin",
        login,
        logout,
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
