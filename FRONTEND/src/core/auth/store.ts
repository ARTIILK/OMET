import { create } from 'zustand';
import type { Role } from '../../types/plugin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface AuthState {
  user: User | null;
  login: (user: User, token: string, rememberSession?: boolean) => void;
  logout: () => void;
  getAccessToken: () => string | null;
  hasRefreshSession: () => boolean;
  is: (role: Role | Role[]) => boolean;
}

const REFRESH_COOKIE_KEY = 'refresh_session';
let inMemoryAccessToken: string | null = null;

const setRefreshSessionCookie = (rememberSession: boolean) => {
  if (typeof document === 'undefined') return;
  const base = `${REFRESH_COOKIE_KEY}=1; path=/; SameSite=Strict; Secure`;
  if (rememberSession) {
    document.cookie = `${base}; Max-Age=${60 * 60 * 24 * 7}`;
    return;
  }
  document.cookie = base;
};

const clearRefreshSessionCookie = () => {
  if (typeof document === 'undefined') return;
  document.cookie = `${REFRESH_COOKIE_KEY}=; path=/; Max-Age=0; SameSite=Strict; Secure`;
};

const hasRefreshSessionCookie = () => {
  if (typeof document === 'undefined') return false;
  return document.cookie.split(';').some((cookie) => cookie.trim().startsWith(`${REFRESH_COOKIE_KEY}=`));
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  login: (user, token, rememberSession = false) => {
    inMemoryAccessToken = token;
    setRefreshSessionCookie(rememberSession);
    set(() => ({ user }));
  },
  logout: () => {
    inMemoryAccessToken = null;
    clearRefreshSessionCookie();
    set(() => ({ user: null }));
  },
  getAccessToken: () => inMemoryAccessToken,
  hasRefreshSession: () => hasRefreshSessionCookie(),
  is: (role) => {
    const u = get().user;
    if (!u) return false;
    if (Array.isArray(role)) return role.includes(u.role);
    return u.role === role;
  },
}));
