// ──────────────────────────────────────────────────────────────────────────────
// API Configuration
// Client-side requests use relative path by default to leverage the Next.js
// rewrite proxy, completely eliminating CORS friction and connection drops.
// ──────────────────────────────────────────────────────────────────────────────
export const API_BASE_URL =
  typeof window !== 'undefined'
    ? ''
    : process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export const API_BASE = API_BASE_URL;

// ──────────────────────────────────────────────────────────────────────────────
// Token management (localStorage, sessionStorage, document.cookie)
// ──────────────────────────────────────────────────────────────────────────────
export const getToken = (): string | null => {
  if (typeof window === 'undefined') return null;

  // 1. Check localStorage
  const local = localStorage.getItem('fitcoach_token') || localStorage.getItem('token');
  if (local) return local;

  // 2. Check sessionStorage
  const session = sessionStorage.getItem('fitcoach_token') || sessionStorage.getItem('token');
  if (session) return session;

  // 3. Check document.cookie
  if (typeof document !== 'undefined') {
    const match = document.cookie.match(/(?:^|;\s*)(?:fitcoach_token|token)=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }

  return null;
};

export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('fitcoach_token', token);
    sessionStorage.setItem('fitcoach_token', token);
    if (typeof document !== 'undefined') {
      document.cookie = `fitcoach_token=${encodeURIComponent(token)}; path=/; max-age=86400; SameSite=Lax`;
    }
  }
};

export const clearToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('fitcoach_token');
    localStorage.removeItem('token');
    sessionStorage.removeItem('fitcoach_token');
    sessionStorage.removeItem('token');
    if (typeof document !== 'undefined') {
      document.cookie = 'fitcoach_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    }
  }
};

// ──────────────────────────────────────────────────────────────────────────────
// Authenticated fetch wrapper
// ──────────────────────────────────────────────────────────────────────────────
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // If running in browser and the url starts with /api, leave it relative (e.g. /api/activity)
  // so the Next.js rewrite proxy handles it smoothly without triggering browser CORS blocks.
  let fullUrl: string;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    fullUrl = path;
  } else if (typeof window !== 'undefined') {
    // Client-side in browser: keep relative
    fullUrl = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : '/' + path}`;
  } else {
    // Server-side (SSR): use base URL
    const base = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
    const cleanPath = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : '/' + path}`;
    fullUrl = `${base.replace(/\/$/, '')}${cleanPath}`;
  }

  const method = (options.method || 'GET').toUpperCase();
  console.log(`[API Request] ${method} ${fullUrl}`, {
    fullUrl,
    method,
    headers,
    hasToken: Boolean(token),
  });

  try {
    const res = await fetch(fullUrl, { ...options, headers });
    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: `Request failed (${res.status})` }));
      throw new Error(error.detail || `Request failed (${res.status})`);
    }
    return res.json();
  } catch (err: any) {
    // Log explicit uncollapsed fields so the browser console reveals the native reason
    console.error(`[API Network Rejection] ${method} ${fullUrl}:`, {
      name: err?.name,
      message: err?.message,
      stack: err?.stack,
    });
    throw err;
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// Auth
// ──────────────────────────────────────────────────────────────────────────────
export const login = async (email: string, password: string) => {
  const form = new URLSearchParams({ username: email, password });
  const loginUrl = typeof window !== 'undefined' ? '/api/auth/login' : 'http://127.0.0.1:8000/api/auth/login';

  console.log(`[API Request] POST ${loginUrl}`);
  const res = await fetch(loginUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form.toString(),
  });
  if (!res.ok) throw new Error('Login failed');
  return res.json();
};

export const signup = (data: { email: string; password: string; role: string }) =>
  apiFetch('/api/auth/signup', { method: 'POST', body: JSON.stringify(data) });

export const getMe = () => apiFetch<{ id: string; email: string; role: string }>('/api/auth/me');

// ──────────────────────────────────────────────────────────────────────────────
// Dashboard
// ──────────────────────────────────────────────────────────────────────────────
export const getTodayDashboard = () => apiFetch<any>('/api/dashboard/today');

// ──────────────────────────────────────────────────────────────────────────────
// Workout Logs
// ──────────────────────────────────────────────────────────────────────────────
export const logSet = (data: {
  exercise_name: string;
  set_number: number;
  weight_kg?: number;
  reps?: number;
  rpe?: number;
  workout_plan_id?: string;
}) => apiFetch('/api/logs/set', { method: 'POST', body: JSON.stringify(data) });

// ──────────────────────────────────────────────────────────────────────────────
// Food Logs
// ──────────────────────────────────────────────────────────────────────────────
export const logFood = (data: {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g?: number;
  fat_g?: number;
}) => apiFetch('/api/food/log', { method: 'POST', body: JSON.stringify(data) });

export const deleteFoodEntry = (entryId: string) =>
  apiFetch(`/api/food/log/${entryId}`, { method: 'DELETE' });

// Natural Language Food Parsing
export const parseFood = (text: string) =>
  apiFetch<any>('/api/food/parse', { method: 'POST', body: JSON.stringify({ text }) });

export const logFoodBulk = (items: {
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}[]) =>
  apiFetch<any[]>('/api/food/log-bulk', { method: 'POST', body: JSON.stringify({ items }) });

// ──────────────────────────────────────────────────────────────────────────────
// Activity Tracker (Steps + Water)
// ──────────────────────────────────────────────────────────────────────────────
export const updateActivity = (data: { steps?: number; water_liters?: number; water_ml?: number }) => {
  return apiFetch<{ steps: number; water_liters: number; updated_at?: string }>('/api/activity', {
    method: 'POST',
    body: JSON.stringify(data),
  });
};

export const getTodayActivity = () =>
  apiFetch<{ steps: number; water_liters: number; updated_at?: string }>('/api/activity/today');

// ──────────────────────────────────────────────────────────────────────────────
// Chat
// ──────────────────────────────────────────────────────────────────────────────
export const getChatHistory = (clientId: string) =>
  apiFetch<any[]>(`/api/chat/history/${clientId}`);

// ──────────────────────────────────────────────────────────────────────────────
// Trainer — Roster
// ──────────────────────────────────────────────────────────────────────────────
export const getMyClients = () => apiFetch<any[]>('/api/trainer/clients');

export const getUnassignedClients = () =>
  apiFetch<{ id: string; email: string }[]>('/api/trainer/clients/unassigned');

export const assignClient = (clientId: string) =>
  apiFetch(`/api/trainer/client/${clientId}/assign`, { method: 'POST' });

// ──────────────────────────────────────────────────────────────────────────────
// Trainer — Client Profile
// ──────────────────────────────────────────────────────────────────────────────
export const getClientProfile = (clientId: string) =>
  apiFetch<any>(`/api/trainer/client/${clientId}/profile`);

export const updateClientProfile = (
  clientId: string,
  data: {
    target_calories?: number;
    target_calories_min?: number;
    target_calories_max?: number;
    target_protein_g?: number;
    target_protein_min?: number;
    target_protein_max?: number;
    current_split_title?: string;
    active_injuries?: string;
    trainer_notes?: string;
  }
) =>
  apiFetch(`/api/trainer/client/${clientId}/profile`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });

// Workout Generator
export const generateWorkout = (clientId: string, muscleGroups: string) =>
  apiFetch<any>(`/api/trainer/client/${clientId}/generate-workout`, {
    method: 'POST',
    body: JSON.stringify({ muscle_groups: muscleGroups }),
  });

// ──────────────────────────────────────────────────────────────────────────────
// Trainer — Workout Plan
// ──────────────────────────────────────────────────────────────────────────────
export const getClientPlan = (clientId: string) =>
  apiFetch<any[]>(`/api/trainer/client/${clientId}/plan`);

export const createPlanEntry = (
  clientId: string,
  data: {
    day_of_week: number;
    exercise_name: string;
    sets: number;
    target_reps: string;
    target_weight_kg?: number;
    notes?: string;
  }
) =>
  apiFetch(`/api/trainer/client/${clientId}/plan`, {
    method: 'POST',
    body: JSON.stringify(data),
  });

export const deletePlanEntry = (planId: string) =>
  apiFetch(`/api/trainer/plan/${planId}`, { method: 'DELETE' });

export const getClientLogsToday = (clientId: string) =>
  apiFetch<any[]>(`/api/trainer/client/${clientId}/logs/today`);

// ──────────────────────────────────────────────────────────────────────────────
// WebSocket
// ──────────────────────────────────────────────────────────────────────────────
export const createChatSocket = (clientId: string): WebSocket => {
  const token = getToken();
  return new WebSocket(`ws://127.0.0.1:8000/chat/ws/${clientId}?token=${token}`);
};
