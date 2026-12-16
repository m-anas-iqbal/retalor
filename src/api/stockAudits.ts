import {apiRequest} from './client';
import type {Paginated, StockAudit, StockAuditFrequency, StockAuditSummary} from '../types/api';

export function listStockAuditsApi(
  token: string,
  shopId: number,
  filters?: {frequency?: StockAuditFrequency; status?: 'draft' | 'completed'; page?: number},
) {
  const query = new URLSearchParams();

  if (filters?.frequency) query.append('frequency', filters.frequency);
  if (filters?.status) query.append('status', filters.status);
  if (filters?.page) query.append('page', String(filters.page));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return apiRequest<{summary: StockAuditSummary; audits: Paginated<StockAudit>}>(
    `/shops/${shopId}/stock-audits${suffix}`,
    'GET',
    {token},
  );
}

export function getStockAuditApi(token: string, shopId: number, auditId: number) {
  return apiRequest<{audit: StockAudit}>(`/shops/${shopId}/stock-audits/${auditId}`, 'GET', {
    token,
  });
}

export function createStockAuditApi(
  token: string,
  shopId: number,
  input: {
    frequency: StockAuditFrequency;
    audit_date?: string;
    category_id?: number | null;
    notes?: string;
    items: Array<{
      product_id: number;
      counted_quantity: number;
      note?: string;
    }>;
  },
) {
  return apiRequest<{audit: StockAudit}>(`/shops/${shopId}/stock-audits`, 'POST', {
    token,
    body: input,
  });
}

export function finalizeStockAuditApi(token: string, shopId: number, auditId: number) {
  return apiRequest<{audit: StockAudit}>(`/shops/${shopId}/stock-audits/${auditId}/finalize`, 'POST', {
    token,
  });
}

export function deleteStockAuditApi(token: string, shopId: number, auditId: number) {
  return apiRequest<null>(`/shops/${shopId}/stock-audits/${auditId}`, 'DELETE', {
    token,
  });
}
