import { api } from "./api";

export interface User {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  message: string;
  user?: User;
}

export interface SecurityEvent {
  id: string;
  event_type: string;
  event_metadata: Record<string, unknown>;
  created_at: string;
}

export async function registerUser(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/register", { email, password });
  return data;
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>("/api/auth/login", { email, password });
  return data;
}

export async function logoutUser(): Promise<void> {
  await api.post("/api/auth/logout");
}

export async function fetchCurrentUser(): Promise<User> {
  const { data } = await api.get<User>("/api/auth/me");
  return data;
}

export async function fetchSecurityEvents(): Promise<SecurityEvent[]> {
  const { data } = await api.get<SecurityEvent[]>("/api/security/events");
  return data;
}

export interface SecurityStatus {
  data_encryption: string;
  key_derivation: string;
  password_hashing: string;
  key_separation: string;
  sensitive_data_logging: string;
  session_cookie_policy: string;
  session_expiry_minutes: number;
  cors_restricted: boolean;
}

export async function fetchSecurityStatus(): Promise<SecurityStatus> {
  const { data } = await api.get<SecurityStatus>("/api/security/status");
  return data;
}
