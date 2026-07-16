// API Client — fetch wrapper with JWT auth, auto-refresh, and error handling

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:5095'
  : ''; // On Render, the API and UI may share a domain

let accessToken = localStorage.getItem('accessToken') || null;
let refreshToken = localStorage.getItem('refreshToken') || null;

export function setTokens(access: string | null, refresh: string | null) {
  accessToken = access;
  refreshToken = refresh;
  if (access) localStorage.setItem('accessToken', access);
  else localStorage.removeItem('accessToken');
  if (refresh) localStorage.setItem('refreshToken', refresh);
  else localStorage.removeItem('refreshToken');
}

export function getAccessToken() { return accessToken; }
export function getRefreshToken() { return refreshToken; }

export function clearAuth() {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('currentUser');
}

export function isAuthenticated() {
  return !!accessToken;
}

export interface UserInfo {
  id?: string;
  fullName?: string;
  email: string;
  phone?: string;
  role?: string;
  walletBalance?: number;
  vehiclePlateNumber?: string;
}

export function getCurrentUser(): UserInfo | null {
  try {
    return JSON.parse(localStorage.getItem('currentUser') || 'null');
  } catch { return null; }
}

export function setCurrentUser(user: UserInfo | null) {
  if (user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
  } else {
    localStorage.removeItem('currentUser');
  }
}

async function tryRefresh() {
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken })
    });
    if (res.ok) {
      const data = await res.json();
      setTokens(data.accessToken, data.refreshToken);
      return true;
    }
  } catch {}
  return false;
}

export interface ApiError extends Error {
  status?: number;
  body?: any;
}

export async function api(path: string, options: RequestInit = {}): Promise<any> {
  const url = `${API_BASE}${path}`;
  const headers: Record<string, string> = { 
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>)
  };
  
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  let res = await fetch(url, { ...options, headers });

  // Auto-refresh on 401
  if (res.status === 401 && refreshToken) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers['Authorization'] = `Bearer ${accessToken!}`;
      res = await fetch(url, { ...options, headers });
    }
  }

  if (!res.ok) {
    let errorBody: any;
    try { errorBody = await res.json(); } catch { errorBody = { error: res.statusText }; }
    const err = new Error(errorBody.error || errorBody.message || errorBody.title || `HTTP ${res.status}`) as ApiError;
    err.status = res.status;
    err.body = errorBody;
    throw err;
  }

  if (res.status === 204) return null;
  return res.json();
}

// Convenience methods
export const get = (path: string) => api(path);
export const post = (path: string, body?: any) => api(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
export const put = (path: string, body?: any) => api(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
export const del = (path: string) => api(path, { method: 'DELETE' });

// Auth-specific helpers
export async function login(email: string, password: string, role: string) {
  // Select path based on role
  let endpoint = '/api/auth/login';
  if (role === 'Admin') endpoint = '/api/auth/login-admin';
  else if (role === 'BuildingOwner') endpoint = '/api/auth/login-owner';
  else if (role === 'Guard') endpoint = '/api/auth/login-guard';

  const data = await api(endpoint, {
    method: 'POST',
    body: JSON.stringify({ email, password })
  });
  
  setTokens(data.accessToken, data.refreshToken);
  
  // Try to parse the token to set current user info, or query API for details later
  // For prototype convenience, decode JWT payload
  let parsedUser: UserInfo = { email };
  try {
    const parts = data.accessToken.split('.');
    if (parts.length === 3) {
      const payload = JSON.parse(atob(parts[1]));
      parsedUser = {
        id: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
        email: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] || email,
        fullName: payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
        phone: payload['phone'],
        role: payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
      };
    }
  } catch {}
  
  setCurrentUser(parsedUser);
  return data;
}

export async function seedDemo() {
  return api('/api/prototypeseed/demo', { method: 'POST' });
}
