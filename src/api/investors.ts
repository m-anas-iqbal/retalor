import {apiRequest} from './client';
import type {Investor, InvestorPortalDashboard, InvestorSummary} from '../types/api';

export function listInvestorsApi(token: string, shopId: number) {
  return apiRequest<{investors: Investor[]; summary?: InvestorSummary}>(`/shops/${shopId}/investors`, 'GET', {
    token,
  });
}

export function createInvestorApi(
  token: string,
  shopId: number,
  input: {
    name: string;
    email?: string;
    password?: string;
    user_id?: number | null;
    payout_type: 'percentage' | 'fixed_amount';
    payout_value: string;
    status?: 'active' | 'inactive';
    notes?: string;
  },
) {
  return apiRequest<{investor: Investor}>(`/shops/${shopId}/investors`, 'POST', {
    token,
    body: input,
  });
}

export function updateInvestorApi(
  token: string,
  shopId: number,
  investorId: number,
  input: Partial<{
    name: string;
    email: string | null;
    user_id: number | null;
    payout_type: 'percentage' | 'fixed_amount';
    payout_value: string;
    status: 'active' | 'inactive';
    notes: string | null;
  }>,
) {
  return apiRequest<{investor: Investor}>(`/shops/${shopId}/investors/${investorId}`, 'PUT', {
    token,
    body: input,
  });
}

export function deleteInvestorApi(token: string, shopId: number, investorId: number) {
  return apiRequest(`/shops/${shopId}/investors/${investorId}`, 'DELETE', {
    token,
  });
}

export function getInvestorPortalApi(token: string) {
  return apiRequest<InvestorPortalDashboard>('/investor/dashboard', 'GET', {
    token,
  });
}
