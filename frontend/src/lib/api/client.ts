"use client";

import { toast } from "sonner";
import { ApiError } from "./errors";
import type { ApiEnvelope, AuthSession } from "./types";

type SessionListener = (session: AuthSession | null) => void;

let accessToken: string | null = null;
let currentSession: AuthSession | null = null;
let refreshing: Promise<AuthSession | null> | null = null;
const listeners = new Set<SessionListener>();

export function setSession(session: AuthSession | null) {
  currentSession = session;
  accessToken = session?.accessToken ?? null;
  listeners.forEach((listener) => listener(session));
}

export function updateSessionUser(user: AuthSession["user"]) {
  if (currentSession) setSession({ ...currentSession, user });
}

export function onSessionChange(listener: SessionListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function refreshSession(): Promise<AuthSession | null> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST", credentials: "same-origin" })
    .then(async (res) => {
      const body = (await res.json().catch(() => null)) as ApiEnvelope<AuthSession> | null;
      const session = res.ok && body?.data ? body.data : null;
      setSession(session);
      return session;
    })
    .catch(() => {
      setSession(null);
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export interface ApiOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
}

function buildUrl(path: string, query?: ApiOptions["query"]) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const qs = params.toString();
  return `/api${path}${qs ? `?${qs}` : ""}`;
}

async function send(path: string, options: ApiOptions): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  return fetch(buildUrl(path, options.query), {
    method: options.method ?? "GET",
    headers,
    body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
    credentials: "same-origin",
    signal: options.signal,
  });
}

export async function api<T>(path: string, options: ApiOptions = {}): Promise<T> {
  let res = await send(path, options);

  if (res.status === 401 && !path.startsWith("/auth/")) {
    const session = await refreshSession();
    if (session) res = await send(path, options);
  }

  const body = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  if (!res.ok || body?.success === false) {
    const retryAfter = Number(res.headers.get("Retry-After")) || null;
    const error = new ApiError(
      res.status,
      body?.message ?? res.statusText ?? "Request failed",
      body?.code,
      body?.errors ?? [],
      retryAfter,
    );
    if (res.status === 429) {
      toast.error("Quá nhiều yêu cầu", {
        id: "rate-limit",
        description: retryAfter ? `Vui lòng thử lại sau ${retryAfter} giây.` : "Vui lòng thử lại sau ít phút.",
      });
    }
    throw error;
  }

  return body?.data as T;
}
