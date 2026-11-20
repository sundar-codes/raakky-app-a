import React, { createContext, useContext, useState, useEffect } from 'react';
import { StaffUser } from '../types';

interface AuthContextType {
  user: StaffUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: StaffUser) => void;
  logout: () => void;
  isOwner: boolean;
  isManager: boolean;
  isStaff: boolean;
  canManageCatalogue: boolean;
  canManageSettings: boolean;
  canRecordPayment: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<StaffUser | null>(() => {
    // Restore or default to shop admin
    try {
      const savedUserStr = localStorage.getItem('raakky_staff_user');
      return savedUserStr ? JSON.parse(savedUserStr) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('raakky_staff_token') || null;
  });

  const [isLoading, setIsLoading] = useState(false);

  const login = (newToken: string, newUser: StaffUser) => {
    setToken(newToken);
    setUser(newUser);
    localStorage.setItem('raakky_staff_token', newToken);
    localStorage.setItem('raakky_staff_user', JSON.stringify(newUser));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('raakky_staff_token');
    localStorage.removeItem('raakky_staff_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        isOwner: true,
        isManager: true,
        isStaff: true,
        canManageCatalogue: true,
        canManageSettings: true,
        canRecordPayment: true,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
