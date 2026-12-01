import { ApiError, useAuthStore } from "@/stores/authStore";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";

interface Options {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
}

export async function api<T = void>(
  path: string,
  { method = "GET", body }: Options = {},
): Promise<T> {
  const call = (token: string | null) =>
    fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await call(useAuthStore.getState().accessToken);
  if (res.status === 401) {
    const token = await useAuthStore.getState().refresh();
    if (token) res = await call(token);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.error ?? "Request failed");
  }
  return data as T;
}