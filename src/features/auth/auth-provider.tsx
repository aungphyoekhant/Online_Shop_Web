import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

type AuthContextValue = { ready: boolean; authenticated: boolean; login: () => void; logout: () => void; token: undefined };
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authenticated, setAuthenticated] = useState(true);
  const value = useMemo(() => ({ ready: true, authenticated, login: () => setAuthenticated(true), logout: () => setAuthenticated(false), token: undefined }), [authenticated]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() { const context = useContext(AuthContext); if (!context) throw new Error('useAuth must be used inside AuthProvider'); return context; }
