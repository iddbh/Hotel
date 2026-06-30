import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import {
  login as apiLogin,
  logout as apiLogout,
  register as apiRegister,
  getCurrentUser,
  updateProfile as apiUpdateProfile,
} from '../api/authApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('token');
    const root = localStorage.getItem('root');
    return token ? { token, root } : null;
  });
  const [profileLoading, setProfileLoading] = useState(false);

  const clearAuth = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('root');
    setUser(null);
  }, []);

  const saveAuth = useCallback((data, profile) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('root', data.root || profile?.root || '0');
    setUser({
      token: data.token,
      root: data.root || profile?.root || '0',
      profile: profile || null,
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!localStorage.getItem('token')) return null;
    setProfileLoading(true);
    try {
      const res = await getCurrentUser();
      if (res.code === 200 && res.data) {
        const root = res.data.root || localStorage.getItem('root') || '0';
        localStorage.setItem('root', root);
        setUser((current) => ({
          ...(current || {}),
          token: localStorage.getItem('token'),
          root,
          profile: res.data,
        }));
        return res.data;
      }
      clearAuth();
      return null;
    } catch {
      clearAuth();
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, [clearAuth]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = useCallback(async (username, password) => {
    const res = await apiLogin(username, password);
    if (res.code === 200 && res.data) {
      saveAuth(res.data);
      await refreshProfile();
    }
    return res;
  }, [refreshProfile, saveAuth]);

  const register = useCallback(async (guestData) => {
    const res = await apiRegister(guestData);
    if (res.code === 200 && res.data?.token) {
      saveAuth(res.data);
      await refreshProfile();
    }
    return res;
  }, [refreshProfile, saveAuth]);

  const updateProfile = useCallback(async (profile) => {
    const res = await apiUpdateProfile(profile);
    if (res.code === 200 && res.data) {
      setUser((current) => ({
        ...(current || {}),
        root: res.data.root || current?.root || '0',
        profile: res.data,
      }));
    }
    return res;
  }, []);

  const logout = useCallback(async () => {
    apiLogout().catch(() => {});
    clearAuth();
  }, [clearAuth]);

  return (
    <AuthContext.Provider value={{
      user,
      profile: user?.profile || null,
      profileLoading,
      login,
      register,
      logout,
      refreshProfile,
      updateProfile,
      isLoggedIn: !!user,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
