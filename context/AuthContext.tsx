import { createContext, useContext, useEffect, useState } from 'react';

type SessionUser = {
  name: string;
  email: string;
  role?: {
    name: string;
    permissions: { name: string }[];
  };
};

const AuthContext = createContext<SessionUser | null>(null);

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    // مثال: fetch از Keystone session endpoint یا GraphQL
    fetch('/api/session')
      .then(res => res.json())
      .then(data => setUser(data?.session?.data || null));
  }, []);

  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
};