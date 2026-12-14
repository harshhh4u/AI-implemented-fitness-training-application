import { getToken, getMe, clearToken } from './api';

export interface User {
  id: string;
  email: string;
  role: 'TRAINER' | 'CLIENT';
}

export async function getCurrentUser(): Promise<User | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const user = await getMe();
    return user as User;
  } catch {
    clearToken();
    return null;
  }
}

export function logout() {
  clearToken();
  if (typeof window !== 'undefined') {
    window.location.href = '/';
  }
}
