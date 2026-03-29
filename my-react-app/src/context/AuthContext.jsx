import React, { createContext, useState, useContext, useEffect } from 'react';
import { login as loginAPI, getCurrentUser } from '../services/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

// Derive role from Django user flags:
//   admin   → is_superuser
//   manager → is_staff but NOT is_superuser
//   intern  → neither
const deriveRole = (user) => {
  if (!user) return null;
  if (user.is_superuser) return 'admin';
  if (user.is_staff)     return 'manager';
  return 'intern';
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (token) {
      loadUser();
    } else {
      setLoading(false);
    }
  }, []);

  const loadUser = async () => {
    try {
      const response = await getCurrentUser();
      setUser(response.data);
    } catch (err) {
      console.error('Failed to load user:', err);
      localStorage.clear();
    } finally {
      setLoading(false);
    }
  };

  const login = async (username, password) => {
    try {
      const response = await loginAPI(username, password);
      localStorage.setItem('access_token', response.data.access);
      localStorage.setItem('refresh_token', response.data.refresh);
      await loadUser();
      setError(null);
      return true;
    } catch (err) {
      setError(err.response?.data?.detail || 'Login failed');
      return false;
    }
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
  };

  const role = deriveRole(user); // 'admin' | 'manager' | 'intern' | null

  const value = {
    user,
    loading,
    error,
    login,
    logout,
    role,
    isAuthenticated: !!user,
    isAdmin:   role === 'admin',
    isManager: role === 'manager',
    isIntern:  role === 'intern',
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};