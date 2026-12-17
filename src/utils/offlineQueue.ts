import AsyncStorage from '@react-native-async-storage/async-storage';
import {createExpenseApi} from '../api/expenses';
import {createSaleApi} from '../api/sales';

const OFFLINE_QUEUE_KEY = '@retalors_offline_queue_v1';

export type OfflineSalePayload = {
  sale_date: string;
  start_date?: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
  sales: number;
};

export type OfflineExpensePayload = {
  expense_type_id?: number;
  amount: number;
  expense_date: string;
  description?: string;
};

export type OfflineAction =
  | {
      id: string;
      kind: 'sale';
      shopId: number;
      payload: OfflineSalePayload;
      createdAt: string;
    }
  | {
      id: string;
      kind: 'expense';
      shopId: number;
      payload: OfflineExpensePayload;
      createdAt: string;
    };

export type NewOfflineAction =
  | {kind: 'sale'; shopId: number; payload: OfflineSalePayload}
  | {kind: 'expense'; shopId: number; payload: OfflineExpensePayload};

export function isOfflineNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error || '');
  return /no internet|timed out|network request failed/i.test(message);
}

async function readQueue(): Promise<OfflineAction[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineAction[]) : [];
  } catch {
    return [];
  }
}

async function writeQueue(items: OfflineAction[]): Promise<void> {
  try {
    if (items.length === 0) {
      await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
      return;
    }
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(items));
  } catch {
    // Best-effort local persistence
  }
}

export async function getOfflineQueueCount(): Promise<number> {
  const queue = await readQueue();
  return queue.length;
}

export async function enqueueOfflineAction(action: NewOfflineAction): Promise<number> {
  const queue = await readQueue();
  const entry: OfflineAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  } as OfflineAction;

  const next = [...queue, entry];
  await writeQueue(next);
  return next.length;
}

export async function flushOfflineQueue(token: string): Promise<{synced: number; remaining: number}> {
  const queue = await readQueue();
  if (queue.length === 0) {
    return {synced: 0, remaining: 0};
  }

  let synced = 0;
  const remaining: OfflineAction[] = [];

  for (const item of queue) {
    try {
      if (item.kind === 'sale') {
        await createSaleApi(token, item.shopId, item.payload);
      } else {
        await createExpenseApi(token, item.shopId, item.payload);
      }
      synced += 1;
    } catch (error) {
      if (isOfflineNetworkError(error)) {
        remaining.push(item);
      }
      // Non-network validation errors (e.g. deleted shop) are dropped so queue never jams permanently
    }
  }

  await writeQueue(remaining);
  return {synced, remaining: remaining.length};
}
