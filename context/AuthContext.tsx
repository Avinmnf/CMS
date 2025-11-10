"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

type Permission = {
  name: string;
};

type Role = {
  name: string;
  permissions: Permission[];
};

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  imageUrl?: string;
};

type AuthContextType = {
  token?: string;
  user: User | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [token, setToken] = useState<string | undefined>(undefined);

  const fetchUser = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/me", { credentials: "include" });
      if (!res.ok) throw new Error("User not authenticated");

      const data = await res.json();
      setUser(data.user);
      setToken(data.token);
      setIsLoggedIn(true);
    } catch {
      setUser(null);
      setToken(undefined); // ✅ clear token on error
      setIsLoggedIn(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const refreshUser = async () => {
    await fetchUser();
  };

  const logout = async () => {
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      // ✅ Directly clear state instead of calling fetchUser again
      setUser(null);
      setToken(undefined);
      setIsLoggedIn(false);
      setIsLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{ token, user, isLoggedIn, isLoading, refreshUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};
