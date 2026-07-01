import Config from 'react-native-config';
import type {ApiResponse} from '../types/api';

const fallbackAppUrl = 'http://10.0.2.2:8000';

export const APP_BASE_URL = normalizeBaseUrl(Config.APP_BASE_URL || fallbackAppUrl);
export const API_BASE_URL = `${APP_BASE_URL}/api`;
export const ASSET_BASE_URL = `${APP_BASE_URL}/storage`;

type RequestOptions = {
  token?: string | null;
  body?: unknown;
  headers?: Record<string, string>;
};

function firstValidationError(errors?: Record<string, unknown>) {
  if (!errors) {
    return null;
  }

  const first = Object.values(errors)[0];

  if (Array.isArray(first)) {
    return String(first[0]);
  }

  return typeof first === 'string' ? first : null;
}

function normalizeBaseUrl(value: string) {
  return value.replace(/\/+$/, '');
}

function joinUrl(base: string, path: string) {
  return `${normalizeBaseUrl(base)}/${path.replace(/^\/+/, '')}`;
}

export function assetUrl(path?: string | null) {
  if (!path) {
    return null;
  }

  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return joinUrl(ASSET_BASE_URL, path);
}

export async function apiRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const isFormData = options.body instanceof FormData;

  const response = await fetch(joinUrl(API_BASE_URL, path), {
    method,
    headers: {
      Accept: 'application/json',
      ...(isFormData ? {} : {'Content-Type': 'application/json'}),
      ...(options.token ? {Authorization: `Bearer ${options.token}`} : {}),
      ...(options.headers || {}),
    },
    body: options.body
      ? isFormData
        ? (options.body as FormData)
        : JSON.stringify(options.body)
      : undefined,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || payload.success === false) {
    throw new Error(firstValidationError(payload.errors) || payload.message || 'Request failed.');
  }

  return payload;
}
