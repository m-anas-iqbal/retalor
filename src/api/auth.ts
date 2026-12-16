import {apiRequest} from './client';
import type {AuthPayload, ShopRegistrationPayload, UploadAsset, User} from '../types/api';

const deviceName = 'retalors-mobile';

export function loginApi(email: string, password: string) {
  return apiRequest<AuthPayload>('/login', 'POST', {
    body: {email, password, device_name: deviceName},
  });
}

export function signupApi(input: {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}) {
  return apiRequest<AuthPayload>('/register', 'POST', {
    body: {...input, device_name: deviceName},
  });
}

export function registerShopApi(input: {
  shop: {
    name: string;
    slug?: string;
    phone?: string;
    city?: string;
    address?: string;
  };
  owner: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
  };
  plan_id: number;
  shop_type_id?: number;
  import_starter_catalog?: boolean;
  payment_method?: 'cash' | 'ibft';
  payment_reference?: string;
  payment_notes?: string;
  payment_screenshot?: UploadAsset;
}) {
  const form = new FormData();

  form.append('shop[name]', input.shop.name);
  if (input.shop.slug) form.append('shop[slug]', input.shop.slug);
  if (input.shop.phone) form.append('shop[phone]', input.shop.phone);
  if (input.shop.city) form.append('shop[city]', input.shop.city);
  if (input.shop.address) form.append('shop[address]', input.shop.address);

  form.append('owner[name]', input.owner.name);
  form.append('owner[email]', input.owner.email);
  form.append('owner[password]', input.owner.password);
  form.append('owner[password_confirmation]', input.owner.password_confirmation);
  form.append('plan_id', String(input.plan_id));
  if (input.shop_type_id) form.append('shop_type_id', String(input.shop_type_id));
  if (typeof input.import_starter_catalog === 'boolean') {
    form.append('import_starter_catalog', input.import_starter_catalog ? '1' : '0');
  }
  if (input.payment_method) form.append('payment_method', input.payment_method);
  if (input.payment_reference) form.append('payment_reference', input.payment_reference);
  if (input.payment_notes) form.append('payment_notes', input.payment_notes);
  form.append('device_name', deviceName);

  if (input.payment_screenshot) {
    form.append('payment_screenshot', {
      uri: input.payment_screenshot.uri,
      type: input.payment_screenshot.type,
      name: input.payment_screenshot.fileName,
    } as never);
  }

  return apiRequest<ShopRegistrationPayload>('/shops/register', 'POST', {
    body: form,
  });
}

export function forgotPasswordApi(email: string) {
  return apiRequest<{expires_in_minutes: number; otp?: string}>('/forgot-password', 'POST', {
    body: {email},
  });
}

export function resetPasswordApi(input: {
  email: string;
  otp: string;
  password: string;
  password_confirmation: string;
}) {
  return apiRequest('/reset-password', 'POST', {
    body: input,
  });
}

export function logoutApi(token: string) {
  return apiRequest('/logout', 'POST', {token});
}

export function updateProfileApi(token: string, input: {name?: string; email?: string; password?: string}) {
  return apiRequest<{user: User}>('/me', 'PUT', {
    token,
    body: input,
  });
}
