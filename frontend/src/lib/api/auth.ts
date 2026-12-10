"use client";

import { api, setSession } from "./client";
import type { AuthSession, User } from "./types";

export async function login(email: string, password: string) {
  const session = await api<AuthSession>("/auth/login", { method: "POST", body: { email, password } });
  setSession(session);
  return session;
}

export function register(body: { email: string; password: string; fullName: string; phone?: string }) {
  return api<void>("/auth/register", { method: "POST", body });
}

export function forgotPassword(email: string) {
  return api<void>("/auth/forgot-password", { method: "POST", body: { email } });
}

export function resetPassword(token: string, newPassword: string) {
  return api<void>("/auth/reset-password", { method: "POST", body: { token, newPassword } });
}

export async function verifyEmail(token: string) {
  const session = await api<AuthSession | null>("/auth/verify-email", { method: "POST", body: { token } });
  if (session?.accessToken) setSession(session);
}

export function resendVerification(email: string) {
  return api<void>("/auth/resend-verification", { method: "POST", body: { email } });
}

export function getMe() {
  return api<User>("/auth/me");
}

export function safeNext(next: string | null | undefined, fallback: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^(\+84|0)\d{9}$/;
