import {apiRequest} from './client';
import type {InvestorDailyEarning, InvestorReportSummary, Paginated} from '../types/api';

export function listInvestorReportsApi(
  token: string,
  shopId: number,
  filters?: {date_from?: string; date_to?: string},
) {
  const query = new URLSearchParams();

  if (filters?.date_from) query.set('date_from', filters.date_from);
  if (filters?.date_to) query.set('date_to', filters.date_to);

  const path = query.toString()
    ? `/shops/${shopId}/investor-reports?${query.toString()}`
    : `/shops/${shopId}/investor-reports`;

  return apiRequest<{summary: InvestorReportSummary; reports: Paginated<InvestorDailyEarning>}>(path, 'GET', {
    token,
  });
}

export function generateInvestorReportApi(
  token: string,
  shopId: number,
  input: {report_date: string; notes?: string},
) {
  return apiRequest<{report_date: string; summary: InvestorReportSummary; reports: InvestorDailyEarning[]}>(
    `/shops/${shopId}/investor-reports/generate`,
    'POST',
    {
      token,
      body: input,
    },
  );
}
