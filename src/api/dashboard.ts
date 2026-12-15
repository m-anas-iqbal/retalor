import {apiRequest} from './client';
import type {DashboardSummary} from '../types/api';

export function getDashboardApi(token: string, shopId: number) {
  return apiRequest<DashboardSummary>(`/shops/${shopId}/dashboard`, 'GET', {
    token,
  });
}
