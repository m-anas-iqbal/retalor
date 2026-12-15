import type {Shop, User} from '../types/api';

export type StoredSession = {
  token: string;
  user: User;
  shop?: Shop;
};

let memorySession: StoredSession | null = null;

export function saveSession(session: StoredSession | null): void {
  memorySession = session;
}

export function loadSession(): StoredSession | null {
  return memorySession;
}

export function clearSession(): void {
  memorySession = null;
}
