import {apiRequest} from './client';
import type {Paginated, Purchase, PurchaseSummary, UploadAsset} from '../types/api';

export function listPurchasesApi(
  token: string,
  shopId: number,
  filters?: {date_from?: string; date_to?: string; supplier_id?: number; payment_status?: string; page?: number},
) {
  const query = new URLSearchParams();

  if (filters?.date_from) query.append('date_from', filters.date_from);
  if (filters?.date_to) query.append('date_to', filters.date_to);
  if (filters?.supplier_id) query.append('supplier_id', String(filters.supplier_id));
  if (filters?.payment_status) query.append('payment_status', filters.payment_status);
  if (filters?.page) query.append('page', String(filters.page));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return apiRequest<{summary: PurchaseSummary; purchases: Paginated<Purchase>}>(
    `/shops/${shopId}/purchases${suffix}`,
    'GET',
    {token},
  );
}

export function createPurchaseApi(
  token: string,
  shopId: number,
  input: {
    amount: number;
    supplier_id?: number;
    payment_status: 'cash' | 'credit' | 'partial';
    paid_amount?: number;
    start_date?: string;
    end_date?: string;
    start_time?: string;
    end_time?: string;
    description?: string;
    slip_image?: UploadAsset;
  },
) {
  const form = new FormData();

  form.append('amount', String(input.amount));
  form.append('payment_status', input.payment_status);
  if (input.supplier_id) form.append('supplier_id', String(input.supplier_id));
  if (typeof input.paid_amount === 'number') form.append('paid_amount', String(input.paid_amount));
  if (input.start_date) form.append('start_date', input.start_date);
  if (input.end_date) form.append('end_date', input.end_date);
  if (input.start_time) form.append('start_time', input.start_time);
  if (input.end_time) form.append('end_time', input.end_time);
  if (input.description) form.append('description', input.description);

  if (input.slip_image) {
    form.append('slip_image', {
      uri: input.slip_image.uri,
      type: input.slip_image.type,
      name: input.slip_image.fileName,
    } as never);
  }

  return apiRequest<{purchase: Purchase}>(`/shops/${shopId}/purchases`, 'POST', {
    token,
    body: form,
  });
}

export function deletePurchaseApi(token: string, shopId: number, purchaseId: number) {
  return apiRequest<null>(`/shops/${shopId}/purchases/${purchaseId}`, 'DELETE', {
    token,
  });
}
