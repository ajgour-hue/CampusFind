import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, setUnauthorizedHandler } from "../services/api";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loginTransition, setLoginTransition] = useState(false);
  const { showToast } = useToast();

  const checkSession = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser((prev) => {
        if (prev) {
          showToast("Your session has expired. Please log in again.", "info");
        }
        return null;
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [showToast]);

  const login = async (identifier, password, remember = false) => {
    const data = await authApi.login({ identifier, password, remember });
    setLoginTransition(true);
    await new Promise((resolve) => setTimeout(resolve, 1800));
    setUser(data.user);
    setLoginTransition(false);
    showToast(`Welcome, ${data.user.name.split(" ")[0]}!`, "success");
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // clear local state even if network fails
    }
    setUser(null);
    showToast("You have been logged out", "info");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginTransition,
        isAuthenticated: Boolean(user),
        login,
        logout,
        refreshUser: checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
