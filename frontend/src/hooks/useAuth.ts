import { useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';

export function useAuth() {
  const { user, token, isAuthenticated, login, logout, setUser } = useAuthStore();

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) throw new Error('Signup failed');
    const data = await res.json();
    login(data.user, data.token);
    return data.user;
  }, [login]);

  const signin = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) throw new Error('Login failed');
    const data = await res.json();
    login(data.user, data.token);
    return data.user;
  }, [login]);

  const signout = useCallback(() => {
    logout();
  }, [logout]);

  const getMe = useCallback(async () => {
    if (!token) return null;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      logout();
      return null;
    }
    const data = await res.json();
    setUser(data);
    return data;
  }, [token, logout, setUser]);

  return { user, token, isAuthenticated, signup, signin, signout, getMe };
}
