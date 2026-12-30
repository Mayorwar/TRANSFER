import { AppState, AuthUser } from '../types';

const API_BASE = '/api';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }
  if (!res.ok) {
    const serverMsg =
      typeof data.error === 'string' && data.error.trim()
        ? data.error
        : text && !text.trim().startsWith('<')
        ? text.slice(0, 180)
        : `Request failed (${res.status})`;
    throw new Error(serverMsg);
  }
  return data as T;
}

export async function apiSignup(payload: {
  fullName: string;
  email: string;
  phone: string;
  bvn: string;
  password: string;
}): Promise<{ ok: boolean; message: string; user: AuthUser }> {
  return requestJson('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiLogin(payload: {
  identifier: string;
  password: string;
}): Promise<{ ok: boolean; token: string; requiresFaceVerification: boolean; user: AuthUser }> {
  return requestJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiVerifyFace(
  token: string,
  method: 'camera' | 'sensor'
): Promise<{ ok: boolean; faceVerified: boolean; method: string; user: AuthUser }> {
  return requestJson('/auth/verify-face', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ method }),
  });
}

export async function apiGetMe(
  token: string
): Promise<{ ok: boolean; faceVerified: boolean; user: AuthUser }> {
  return requestJson('/auth/me', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function apiLogout(token: string): Promise<void> {
  await requestJson('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

export interface CreditAlertPayload {
  id: string;
  amount: number;
  fromName: string;
  ref: string;
  createdAt?: string;
}

export async function apiGetHealth(): Promise<{
  status: string;
  backend?: string;
  usersCount?: number;
}> {
  return requestJson('/health', { method: 'GET' });
}

export async function apiLoadState(
  token: string
): Promise<{
  ok: boolean;
  state: AppState | null;
  lastCreditAlert?: CreditAlertPayload | null;
  updatedAt: string;
}> {
  return requestJson('/state', {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function apiSaveState(
  token: string,
  state: AppState,
  clientId: string
): Promise<{ ok: boolean; savedAt: string }> {
  return requestJson('/state', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ state, clientId }),
  });
}

export interface DirectoryAccount {
  id: string;
  fullName: string;
  accountNumber: string;
  phone: string;
  bank: string;
}

export async function apiLookupAccount(
  token: string,
  accountNumber: string
): Promise<{ ok: boolean; found: boolean; isSelf?: boolean; account?: DirectoryAccount }> {
  return requestJson(`/accounts/lookup?accountNumber=${encodeURIComponent(accountNumber)}`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function apiDispenseTransfer(
  token: string,
  payload: {
    source?: 'main_wallet' | 'auto_drip';
    autoDripVaultId?: string;
    recipientAccountNumber?: string;
    recipientBank?: string;
    recipientName?: string;
    amount?: number;
    note?: string;
    roundUpEnabled?: boolean;
    clientId: string;
  }
): Promise<{
  ok: boolean;
  ref: string;
  amount: number;
  roundUpAmount: number;
  recipientName: string;
  recipientBank: string;
  recipientAccountNumber: string;
  recipientCreditedInRealtime: boolean;
  senderState: AppState;
  savedAt: string;
}> {
  return requestJson('/transfers/dispense', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
}
