import {apiRequest} from './client';
import type {CatalogSyncResult, Shop, ShopQuota, ShopType} from '../types/api';

export function listShopTypesApi() {
  return apiRequest<{shop_types: ShopType[]}>('/shop-types', 'GET');
}

export function listShopsApi(token: string) {
  return apiRequest<{shops: Shop[]; shop_quota?: ShopQuota}>('/shops', 'GET', {
    token,
  });
}

export function createShopApi(
  token: string,
  input: {
    name: string;
    slug?: string;
    email?: string;
    phone?: string;
    city?: string;
    address?: string;
    shop_type_id?: number;
    import_starter_catalog?: boolean;
  },
) {
  return apiRequest<{shop: Shop; shop_quota?: ShopQuota; catalog_sync?: CatalogSyncResult}>('/shops', 'POST', {
    token,
    body: input,
  });
}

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

export function importGlobalCatalogApi(
  token: string,
  shopId: number,
  input: {shop_type_id?: number} = {},
) {
  return apiRequest<CatalogSyncResult>(`/shops/${shopId}/catalog/import-global`, 'POST', {
    token,
    body: input,
  });
}

export function copyShopCatalogApi(
  token: string,
  shopId: number,
  sourceShopId: number,
  input: {include_stock?: boolean} = {},
) {
  return apiRequest<CatalogSyncResult>(`/shops/${shopId}/catalog/copy-from/${sourceShopId}`, 'POST', {
    token,
    body: input,
  });
}
