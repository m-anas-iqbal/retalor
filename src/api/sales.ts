import {apiRequest} from './client';
import type {Paginated, Sale, SaleSummary} from '../types/api';

export function listSalesApi(
  token: string,
  shopId: number,
  filters?: {date_from?: string; date_to?: string; page?: number},
) {
  const query = new URLSearchParams();

  if (filters?.date_from) query.append('date_from', filters.date_from);
  if (filters?.date_to) query.append('date_to', filters.date_to);
  if (filters?.page) query.append('page', String(filters.page));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return apiRequest<{
    summary: SaleSummary;
    sales: Paginated<Sale>;
    filters?: {date_from?: string | null; date_to?: string | null};
  }>(`/shops/${shopId}/sales${suffix}`, 'GET', {
    token,
  });
}

export function createSaleApi(
  token: string,
  shopId: number,
  input: {
    sale_date: string;
    start_date?: string;
    end_date?: string;
    start_time?: string;
    end_time?: string;
    sales: number;
  },
) {
  return apiRequest<{sale: Sale}>(`/shops/${shopId}/sales`, 'POST', {
    token,
    body: input,
  });
}

export function updateSaleApi(
  token: string,
  shopId: number,
  saleId: number,
  input: {
    sale_date?: string;
    start_date?: string;
    end_date?: string;
    start_time?: string;
    end_time?: string;
    sales?: number;
  },
) {
  return apiRequest<{sale: Sale}>(`/shops/${shopId}/sales/${saleId}`, 'PUT', {
    token,
    body: input,
  });
}

export function deleteSaleApi(token: string, shopId: number, saleId: number) {
  return apiRequest<null>(`/shops/${shopId}/sales/${saleId}`, 'DELETE', {
    token,
  });
}
