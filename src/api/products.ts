import {apiRequest} from './client';
import type {
  Category,
  CsvPreviewPayload,
  Paginated,
  Product,
  ProductImportResult,
  ProductReportSummary,
  ProductStockLog,
  UploadAsset,
} from '../types/api';

export function listCategoriesApi(token: string, shopId: number) {
  return apiRequest<{categories: Paginated<Category>}>(`/shops/${shopId}/categories`, 'GET', {
    token,
  });
}

export function createCategoryApi(token: string, shopId: number, input: {name: string; slug?: string; status?: string}) {
  return apiRequest<{category: Category}>(`/shops/${shopId}/categories`, 'POST', {
    token,
    body: input,
  });
}

export function updateCategoryApi(
  token: string,
  shopId: number,
  categoryId: number,
  input: {name: string; slug?: string; status?: string},
) {
  return apiRequest<{category: Category}>(`/shops/${shopId}/categories/${categoryId}`, 'PATCH', {
    token,
    body: input,
  });
}

export function listProductsApi(
  token: string,
  shopId: number,
  filters?: {search?: string; category_id?: number; page?: number},
) {
  const query = new URLSearchParams();

  if (filters?.search) query.append('search', filters.search);
  if (filters?.category_id) query.append('category_id', String(filters.category_id));
  if (filters?.page) query.append('page', String(filters.page));

  const suffix = query.toString() ? `?${query.toString()}` : '';

  return apiRequest<{products: Paginated<Product>}>(`/shops/${shopId}/products${suffix}`, 'GET', {
    token,
  });
}

export function getProductDetailsApi(token: string, shopId: number, productId: number) {
  return apiRequest<{product: Product; stock_logs: Paginated<ProductStockLog>}>(
    `/shops/${shopId}/products/${productId}`,
    'GET',
    {token},
  );
}

export function createProductApi(
  token: string,
  shopId: number,
  input: {
    category_id?: number | null;
    name: string;
    sku?: string;
    description?: string;
    purchase_price: number;
    sale_price: number;
    stock_quantity: number;
    status?: string;
    note?: string;
  },
) {
  return apiRequest<{product: Product}>(`/shops/${shopId}/products`, 'POST', {
    token,
    body: input,
  });
}

export function updateProductApi(
  token: string,
  shopId: number,
  productId: number,
  input: {
    category_id?: number | null;
    name: string;
    sku?: string;
    description?: string;
    purchase_price: number;
    sale_price: number;
    status?: string;
  },
) {
  return apiRequest<{product: Product}>(`/shops/${shopId}/products/${productId}`, 'PATCH', {
    token,
    body: input,
  });
}

export function updateProductStockApi(
  token: string,
  shopId: number,
  productId: number,
  input: {
    purchase_price: number;
    sale_price: number;
    stock_quantity: number;
    note?: string;
  },
) {
  return apiRequest<{product: Product; latest_log: ProductStockLog}>(
    `/shops/${shopId}/products/${productId}/stock`,
    'POST',
    {token, body: input},
  );
}

export function productReportApi(token: string, shopId: number) {
  return apiRequest<{
    summary: ProductReportSummary;
    products: Paginated<Product>;
  }>(`/shops/${shopId}/products/report`, 'GET', {token});
}

export function exportProductsApi(token: string, shopId: number) {
  return apiRequest<CsvPreviewPayload>(`/shops/${shopId}/products/export`, 'GET', {token});
}

export function exampleProductsCsvApi(token: string, shopId: number) {
  return apiRequest<CsvPreviewPayload>(`/shops/${shopId}/products/example-csv`, 'GET', {token});
}

export function importProductsApi(token: string, shopId: number, file: UploadAsset) {
  const formData = new FormData();
  formData.append(
    'csv_file',
    {
      uri: file.uri,
      name: file.fileName,
      type: file.type || 'text/csv',
    } as never,
  );

  return apiRequest<ProductImportResult>(`/shops/${shopId}/products/import`, 'POST', {
    token,
    body: formData,
  });
}