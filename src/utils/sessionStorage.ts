import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Shop, User} from '../types/api';

const SESSION_KEY = '@retalors_session_v1';
const REMEMBERED_EMAIL_KEY = '@retalors_remembered_email_v1';

export type StoredSession = {
  token: string;
  user: User;
  shop?: Shop;
};

let memorySession: StoredSession | null = null;

export function saveSession(session: StoredSession | null, persist = true): void {
  memorySession = session;

  if (!session || !persist) {
    AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    return;
  }

  AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)).catch(() => {});
}

export function saveRememberedEmail(email: string | null): void {
  const cleaned = (email ?? '').trim().toLowerCase();
  if (!cleaned) {
    AsyncStorage.removeItem(REMEMBERED_EMAIL_KEY).catch(() => {});
    return;
  }

  AsyncStorage.setItem(REMEMBERED_EMAIL_KEY, cleaned).catch(() => {});
}

export async function loadRememberedEmail(): Promise<string> {
  try {
    const value = await AsyncStorage.getItem(REMEMBERED_EMAIL_KEY);
    return value ? value.trim() : '';
  } catch {
    return '';
  }
}

export function loadSession(): StoredSession | null {
  return memorySession;
}

export async function hydrateSession(): Promise<StoredSession | null> {
  try {
    const raw = await AsyncStorage.getItem(SESSION_KEY);
    if (!raw) {
      return memorySession;
    }

    const parsed = JSON.parse(raw) as StoredSession;
    if (parsed && typeof parsed.token === 'string' && parsed.user) {
      memorySession = parsed;
      return parsed;
    }
  } catch {
    // Ignore corrupt storage and start clean
  }

  return memorySession;
}

export function clearSession(): void {
  memorySession = null;
  AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
}
