import { createContext, useContext, useEffect, useState } from 'react';
import { api, setToken, getToken } from './api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    api.me()
      .then(res => setUser(res.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  async function signin(payload) {
    const res = await api.signin(payload);
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  async function signup(payload) {
    const res = await api.signup(payload);
    setToken(res.token);
    setUser(res.user);
    return res;
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  function refreshUser() {
    return api.me().then(res => setUser(res.user));
  }

  return (
    <AuthContext.Provider value={{ user, loading, signin, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
