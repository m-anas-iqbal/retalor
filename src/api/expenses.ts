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

export function listExpensesApi(token: string, shopId: number) {
  return apiRequest<{summary: ExpenseSummary; expenses: Paginated<Expense>}>(`/shops/${shopId}/expenses`, 'GET', {
    token,
  });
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
