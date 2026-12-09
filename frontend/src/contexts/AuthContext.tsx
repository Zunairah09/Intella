import React, { createContext, useContext, useEffect, useState } from 'react';
import { authService } from '@/services/endpoints';
import type { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    email: string;
    password: string;
    fullName: string;
    role: 'FACULTY' | 'STUDENT';
    studentCode?: string;
    classYear?: string;
    department?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const token = localStorage.getItem('intella_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const current = await authService.me();
      setUser(current);
    } catch {
      localStorage.removeItem('intella_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await authService.login({ email, password });
    localStorage.setItem('intella_token', res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (payload: Parameters<AuthContextValue['register']>[0]) => {
    const res = await authService.register(payload);
    localStorage.setItem('intella_token', res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Ignore network errors during logout
    }
    localStorage.removeItem('intella_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
