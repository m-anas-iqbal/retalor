import {apiRequest} from './client';
import type {Expense, ExpenseSummary, ExpenseType, Paginated} from '../types/api';

export function listExpenseTypesApi(token: string, shopId: number) {
  return apiRequest<{expense_types: Paginated<ExpenseType>}>(`/shops/${shopId}/expense-types`, 'GET', {
    token,
  });
}

export function createExpenseTypeApi(token: string, shopId: number, input: {name: string}) {
  return apiRequest<{expense_type: ExpenseType}>(`/shops/${shopId}/expense-types`, 'POST', {
    token,
    body: input,
  });
}

export function listExpensesApi(
  token: string,
  shopId: number,
  filters?: {date_from?: string; date_to?: string; expense_type_id?: number; page?: number},
) {
  const query = new URLSearchParams();

  if (filters?.date_from) query.append('date_from', filters.date_from);
  if (filters?.date_to) query.append('date_to', filters.date_to);
  if (filters?.expense_type_id) query.append('expense_type_id', String(filters.expense_type_id));
  if (filters?.page) query.append('page', String(filters.page));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return apiRequest<{summary: ExpenseSummary; expenses: Paginated<Expense>}>(
    `/shops/${shopId}/expenses${suffix}`,
    'GET',
    {token},
  );
}

export function createExpenseApi(
  token: string,
  shopId: number,
  input: {
    expense_type_id?: number;
    amount: number;
    expense_date: string;
    description?: string;
  },
) {
  return apiRequest<{expense: Expense}>(`/shops/${shopId}/expenses`, 'POST', {
    token,
    body: input,
  });
}

export function updateExpenseApi(
  token: string,
  shopId: number,
  expenseId: number,
  input: {
    expense_type_id?: number | null;
    amount?: number;
    expense_date?: string;
    description?: string | null;
  },
) {
  return apiRequest<{expense: Expense}>(`/shops/${shopId}/expenses/${expenseId}`, 'PUT', {
    token,
    body: input,
  });
}

export function deleteExpenseApi(token: string, shopId: number, expenseId: number) {
  return apiRequest<null>(`/shops/${shopId}/expenses/${expenseId}`, 'DELETE', {
    token,
  });
}
