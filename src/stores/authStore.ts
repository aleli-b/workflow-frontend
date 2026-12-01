// src/stores/authStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export interface User {
  id: string;
  email: string;
  username: string;
  is_active: boolean;
  created_at: string;
}

type AuthStatus = "unknown" | "authenticated" | "anonymous";

interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  method: "GET" | "POST",
  path: string,
  opts: { body?: unknown; token?: string | null } = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(opts.body !== undefined && { "Content-Type": "application/json" }),
      ...(opts.token && { Authorization: `Bearer ${opts.token}` }),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Request failed");
  return data as T;
}

interface AuthStore {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;

  register: (
    email: string,
    username: string,
    password: string,
  ) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  refresh: () => Promise<string | null>;
  hydrate: () => Promise<void>;
}

let refreshing: Promise<string | null> | null = null;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => {
      const setSession = (r: AuthResponse) =>
        set({
          user: r.user,
          accessToken: r.access_token,
          refreshToken: r.refresh_token,
          status: "authenticated",
        });

      const doRefresh = async (): Promise<string | null> => {
        const { refreshToken } = get();
        if (!refreshToken) return null;
        try {
          const { access_token } = await request<{ access_token: string }>(
            "POST",
            "/auth/refresh",
            { token: refreshToken },
          );
          set({ accessToken: access_token });
          return access_token;
        } catch (e) {
          if (e instanceof ApiError) get().logout();
          return null;
        }
      };

      return {
        status: "unknown",
        user: null,
        accessToken: null,
        refreshToken: null,

        register: async (email, username, password) => {
          setSession(
            await request<AuthResponse>("POST", "/auth/register", {
              body: { email, username, password },
            }),
          );
        },

        login: async (email, password) => {
          setSession(
            await request<AuthResponse>("POST", "/auth/login", {
              body: { email, password },
            }),
          );
        },

        logout: () => {
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            status: "anonymous",
          });
        },

        refresh: () => {
          refreshing ??= doRefresh().finally(() => {
            refreshing = null;
          });
          return refreshing;
        },

        hydrate: async () => {
          const { accessToken, refreshToken } = get();
          if (!accessToken && !refreshToken) {
            set({ status: "anonymous" });
            return;
          }
          const fetchMe = (token: string) =>
            request<User>("GET", "/auth/me", { token });
          try {
            let token = accessToken ?? (await get().refresh());
            if (!token) {
              set({ status: "anonymous" });
              return;
            }
            let user: User;
            try {
              user = await fetchMe(token);
            } catch (e) {
              if (!(e instanceof ApiError && e.status === 401)) throw e;
              token = await get().refresh();
              if (!token) {
                set({ status: "anonymous" });
                return;
              }
              user = await fetchMe(token);
            }
            set({ user, status: "authenticated" });
          } catch {
            set({ status: "anonymous" });
          }
        },
      };
    },
    {
      name: "auth",
      partialize: (s) => ({
        accessToken: s.accessToken,
        refreshToken: s.refreshToken,
      }),
    },
  ),
);
