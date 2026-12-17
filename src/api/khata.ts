import {apiRequest} from './client';
import type {
  Customer,
  CustomerSummary,
  CustomerTransaction,
  Paginated,
  Supplier,
  SupplierSummary,
  SupplierTransaction,
} from '../types/api';

export function listSuppliersApi(token: string, shopId: number) {
  return apiRequest<{summary: SupplierSummary; suppliers: Supplier[]}>(`/shops/${shopId}/suppliers`, 'GET', {
    token,
  });
}

export function createSupplierApi(
  token: string,
  shopId: number,
  input: {
    name: string;
    company?: string;
    phone?: string;
    address?: string;
    opening_balance?: number;
  },
) {
  return apiRequest<{supplier: Supplier}>(`/shops/${shopId}/suppliers`, 'POST', {
    token,
    body: input,
  });
}

export function updateSupplierApi(
  token: string,
  shopId: number,
  supplierId: number,
  input: {
    name?: string;
    company?: string | null;
    phone?: string | null;
    address?: string | null;
  },
) {
  return apiRequest<{supplier: Supplier}>(`/shops/${shopId}/suppliers/${supplierId}`, 'PUT', {
    token,
    body: input,
  });
}

export function deleteSupplierApi(token: string, shopId: number, supplierId: number) {
  return apiRequest<null>(`/shops/${shopId}/suppliers/${supplierId}`, 'DELETE', {
    token,
  });
}

export function listSupplierTransactionsApi(token: string, shopId: number, supplierId: number) {
  return apiRequest<{supplier: Supplier; transactions: Paginated<SupplierTransaction> | SupplierTransaction[]}>(
    `/shops/${shopId}/suppliers/${supplierId}/transactions`,
    'GET',
    {token},
  );
}

export function createSupplierTransactionApi(
  token: string,
  shopId: number,
  supplierId: number,
  input: {
    type: 'purchase' | 'payment';
    amount: number;
    transaction_date?: string;
    note?: string;
  },
) {
  return apiRequest<{transaction: SupplierTransaction; supplier: Supplier}>(
    `/shops/${shopId}/suppliers/${supplierId}/transactions`,
    'POST',
    {token, body: input},
  );
}

export function listCustomersApi(token: string, shopId: number) {
  return apiRequest<{summary: CustomerSummary; customers: Customer[]}>(`/shops/${shopId}/customers`, 'GET', {
    token,
  });
}

export function createCustomerApi(
  token: string,
  shopId: number,
  input: {
    name: string;
    phone?: string;
    address?: string;
    opening_balance?: number;
  },
) {
  return apiRequest<{customer: Customer}>(`/shops/${shopId}/customers`, 'POST', {
    token,
    body: input,
  });
}

export function updateCustomerApi(
  token: string,
  shopId: number,
  customerId: number,
  input: {
    name?: string;
    phone?: string | null;
    address?: string | null;
  },
) {
  return apiRequest<{customer: Customer}>(`/shops/${shopId}/customers/${customerId}`, 'PUT', {
    token,
    body: input,
  });
}

export function deleteCustomerApi(token: string, shopId: number, customerId: number) {
  return apiRequest<null>(`/shops/${shopId}/customers/${customerId}`, 'DELETE', {
    token,
  });
}

export function listCustomerTransactionsApi(token: string, shopId: number, customerId: number) {
  return apiRequest<{customer: Customer; transactions: Paginated<CustomerTransaction> | CustomerTransaction[]}>(
    `/shops/${shopId}/customers/${customerId}/transactions`,
    'GET',
    {token},
  );
}

export function createCustomerTransactionApi(
  token: string,
  shopId: number,
  customerId: number,
  input: {
    type: 'debit' | 'credit';
    amount: number;
    transaction_date?: string;
    note?: string;
  },
) {
  return apiRequest<{transaction: CustomerTransaction; customer: Customer}>(
    `/shops/${shopId}/customers/${customerId}/transactions`,
    'POST',
    {token, body: input},
  );
}
