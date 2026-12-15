import Config from 'react-native-config';
import type {ApiResponse} from '../types/api';

const fallbackAppUrl = 'http://10.0.2.2:8000';
const REQUEST_TIMEOUT_MS = 8000;

export const APP_BASE_URL = normalizeBaseUrl(Config.APP_BASE_URL || fallbackAppUrl);
export const API_BASE_URL = `${APP_BASE_URL}/api`;
export const ASSET_BASE_URL = `${APP_BASE_URL}/storage`;

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

type RequestOptions = {
  token?: string | null;
  body?: unknown;
  headers?: Record<string, string>;
  timeoutMs?: number;
  signal?: AbortSignal;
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

function parseJsonSafely<T>(rawText: string): ApiResponse<T> | null {
  if (!rawText || !rawText.trim()) {
    return null;
  }

  try {
    return JSON.parse(rawText) as ApiResponse<T>;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const isFormData = options.body instanceof FormData;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      options.signal.addEventListener('abort', onExternalAbort);
    }
  }

  let response: Response;

  try {
    response = await fetch(joinUrl(API_BASE_URL, path), {
      method,
      signal: controller.signal,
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
  } catch (error) {
    if (timedOut) {
      throw new Error('No internet connection or server timed out. Please try again.');
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request was cancelled.');
    }

    throw new Error('No internet connection or server timed out. Please try again.');
  } finally {
    clearTimeout(timer);
    if (options.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }

  if (response.status === 204) {
    return {
      success: true,
      message: 'Success',
    };
  }

  const rawText = await response.text();
  const payload = parseJsonSafely<T>(rawText);

  if (response.status === 401 && options.token) {
    unauthorizedHandler?.();
  }

  if (!payload) {
    if (!response.ok) {
      throw new Error(
        response.status >= 500
          ? 'Server error. Please try again shortly.'
          : `Request failed (${response.status}).`,
      );
    }

    return {
      success: true,
      message: 'Success',
    };
  }

  if (!response.ok || payload.success === false) {
    throw new Error(
      firstValidationError(payload.errors) || payload.message || `Request failed (${response.status}).`,
    );
  }

  return payload;
}
