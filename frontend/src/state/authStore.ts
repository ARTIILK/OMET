import { create } from "zustand";

export type UserRole = "ADMIN" | "STAFF" | "STUDENT";

export type AuthUser = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  theme: string | null;
};

type LoginPayload = {
  access: string;
  refresh: string;
  user: AuthUser;
};

type AuthState = {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => void;
  logout: () => void;
  setUser: (user: AuthUser | null) => void;
  setTokens: (accessToken: string | null, refreshToken?: string | null) => void;
};

const ACCESS_TOKEN_KEY = "auth_access_token";
const REFRESH_TOKEN_KEY = "auth_refresh_token";
const USER_KEY = "auth_user";

const readUser = (): AuthUser | null => {
  const rawUser = localStorage.getItem(USER_KEY);
  if (!rawUser) {
    return null;
  }

  try {
    return JSON.parse(rawUser) as AuthUser;
  } catch {
    localStorage.removeItem(USER_KEY);
    return null;
  }
};

const initialAccessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
const initialRefreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
const initialUser = readUser();

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: initialAccessToken,
  refreshToken: initialRefreshToken,
  user: initialUser,
  isAuthenticated: Boolean(initialAccessToken && initialRefreshToken && initialUser),
  login: ({ access, refresh, user }) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, access);
    localStorage.setItem(REFRESH_TOKEN_KEY, refresh);
    localStorage.setItem(USER_KEY, JSON.stringify(user));

    set({
      accessToken: access,
      refreshToken: refresh,
      user,
      isAuthenticated: true,
    });
  },
  logout: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);

    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
    });
  },
  setUser: (user) => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }

    set({
      user,
      isAuthenticated: Boolean(get().accessToken && get().refreshToken && user),
    });
  },
  setTokens: (accessToken, refreshToken) => {
    if (accessToken) {
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    } else {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
    }

    const nextRefreshToken =
      refreshToken === undefined ? get().refreshToken : refreshToken;

    if (nextRefreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, nextRefreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }

    set({
      accessToken,
      refreshToken: nextRefreshToken ?? null,
      isAuthenticated: Boolean(accessToken && nextRefreshToken && get().user),
    });
  },
}));
