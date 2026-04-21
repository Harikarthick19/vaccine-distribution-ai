import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, getMyProfile } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('vaxai_token'));

  useEffect(() => {
    if (token) {
      loadProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await getMyProfile();
      setUser(res.data);
    } catch (err) {
      console.error('Failed to load profile', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const res = await loginUser(email, password);
      const { access_token, role, name } = res.data;
      
      localStorage.setItem('vaxai_token', access_token);
      setToken(access_token);
      
      const profileRes = await getMyProfile();
      setUser(profileRes.data);
      return { success: true };
    } catch (err) {
      return { 
        success: false, 
        message: err.response?.data?.detail || 'Login failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('vaxai_token');
    setToken(null);
    setUser(null);
  };

  const hasPermission = (permission) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    
    // Simple check: for this demo, we can just check role
    // or expand to a more granular permission list if needed
    return true; // placeholder
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
