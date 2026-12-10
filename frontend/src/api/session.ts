import type { User } from './types';

const SESSION_KEY = 'box-office-session';

export interface Session {
  accessToken: string;
  user: User;
}

export function loadSession(): Session | null {
  const saved = localStorage.getItem(SESSION_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved) as Session;
  } catch {
    // A corrupted entry is treated as logged out rather than crashing the app.
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function saveSession(session: Session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
