import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('ums_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('ums_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('ums_token');
    localStorage.removeItem('ums_user');
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('ums_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      localStorage.setItem('ums_user', JSON.stringify(data.user));
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => logout();
    window.addEventListener('ums:unauthorized', onUnauthorized);
    return () => window.removeEventListener('ums:unauthorized', onUnauthorized);
  }, [refreshUser, logout]);

  const login = (token, userData) => {
    localStorage.setItem('ums_token', token);
    localStorage.setItem('ums_user', JSON.stringify(userData));
    setUser(userData);
  };

  const updateStoredUser = (userData) => {
    localStorage.setItem('ums_user', JSON.stringify(userData));
    setUser(userData);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser, updateStoredUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
