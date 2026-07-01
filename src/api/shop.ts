import {apiRequest} from './client';
import type {Shop} from '../types/api';

export function updateShopApi(
  token: string,
  shopId: number,
  input: {
    name?: string;
    slug?: string | null;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
  },
) {
  return apiRequest<{shop: Shop}>(`/shops/${shopId}`, 'PUT', {
    token,
    body: input,
  });
}
