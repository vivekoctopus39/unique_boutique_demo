import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);

/** Holds the logged-in admin. `admin` is undefined while loading, null when logged out. */
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(undefined);
  const [storeUrl, setStoreUrl] = useState("http://localhost:3000");

  const refresh = useCallback(async () => {
    try {
      const data = await api("/auth/me");
      setAdmin(data.admin);
      setStoreUrl(data.storeUrl);
    } catch {
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUnauthorized = () => setAdmin(null);
    window.addEventListener("admin:unauthorized", onUnauthorized);
    return () => window.removeEventListener("admin:unauthorized", onUnauthorized);
  }, [refresh]);

  const login = async (email, password) => {
    await api("/auth/login", { method: "POST", body: { email, password } });
    await refresh();
  };

  const logout = async () => {
    await api("/auth/logout", { method: "POST", body: {} }).catch(() => {});
    setAdmin(null);
  };

  return <AuthContext.Provider value={{ admin, storeUrl, login, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
