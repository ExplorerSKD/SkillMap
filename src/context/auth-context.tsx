'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type User = {
  uid: string;
  name: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
} | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  login: (name: string, email: string) => void;
  logout: () => void;
};

const STORAGE_KEY = 'skillmap_local_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.email === 'string') {
          setUser({
            uid: parsed.uid || 'local-user',
            name: parsed.name || parsed.displayName || 'Student',
            displayName: parsed.displayName || parsed.name || 'Student',
            email: parsed.email,
            photoURL: parsed.photoURL ?? null,
          });
        }
      }
    } catch {
      // Ignore invalid local storage data
    } finally {
      setLoading(false);
    }
  }, []);

  const login = (name: string, email: string) => {
    const cleanName = name.trim() || email.split('@')[0] || 'Student';
    const nextUser: NonNullable<User> = {
      uid: 'local-user',
      name: cleanName,
      displayName: cleanName,
      email: email.trim(),
      photoURL: null,
    };
    setUser(nextUser);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota errors
    }
  };

  const logout = () => {
    setUser(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
};
