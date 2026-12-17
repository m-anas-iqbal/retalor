import AsyncStorage from '@react-native-async-storage/async-storage';
import type {Shop, User} from '../types/api';

const SESSION_KEY = '@retalors_session_v1';

export type StoredSession = {
  token: string;
  user: User;
  shop?: Shop;
};

let memorySession: StoredSession | null = null;

export function saveSession(session: StoredSession | null): void {
  memorySession = session;

  if (!session) {
    AsyncStorage.removeItem(SESSION_KEY).catch(() => {});
    return;
  }

  AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session)).catch(() => {});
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
