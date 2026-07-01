import {apiRequest} from './client';
import type {Employee, EmployeeSummary} from '../types/api';

export function listEmployeesApi(token: string, shopId: number) {
  return apiRequest<{employees: Employee[]; summary: EmployeeSummary}>(`/shops/${shopId}/employees`, 'GET', {
    token,
  });
}

export function createEmployeeApi(
  token: string,
  shopId: number,
  input: {
    name: string;
    email: string;
    password?: string;
    password_confirmation?: string;
    role: 'manager' | 'staff';
    status?: 'active' | 'inactive';
  },
) {
  return apiRequest<{employee: Employee}>(`/shops/${shopId}/employees`, 'POST', {
    token,
    body: input,
  });
}

export function updateEmployeeApi(
  token: string,
  shopId: number,
  employeeId: number,
  input: {
    role?: 'manager' | 'staff';
    status?: 'active' | 'inactive';
  },
) {
  return apiRequest<{employee: Employee}>(`/shops/${shopId}/employees/${employeeId}`, 'PATCH', {
    token,
    body: input,
  });
}

export function deleteEmployeeApi(token: string, shopId: number, employeeId: number) {
  return apiRequest(`/shops/${shopId}/employees/${employeeId}`, 'DELETE', {
    token,
  });
}
