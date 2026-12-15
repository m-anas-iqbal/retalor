import {apiRequest} from './client';
import type {Plan, Subscription, SubscriptionPayment, UploadAsset} from '../types/api';

export function listPlansApi() {
  return apiRequest<{plans: Plan[]}>('/plans', 'GET');
}

export function shopSubscriptionApi(token: string, shopId: number) {
  return apiRequest<{
    subscription: Subscription | null;
    used_one_time_plan_ids?: number[];
    available_plans?: Plan[];
  }>(`/shops/${shopId}/subscription`, 'GET', {
    token,
  });
}

export function submitSubscriptionPaymentApi(
  token: string,
  shopId: number,
  input: {
    plan_id?: number;
    payment_method?: 'cash' | 'ibft';
    reference_no?: string;
    notes?: string;
    payment_screenshot?: UploadAsset;
  },
) {
  const form = new FormData();

  if (input.plan_id) form.append('plan_id', String(input.plan_id));
  if (input.payment_method) form.append('payment_method', input.payment_method);
  if (input.reference_no) form.append('reference_no', input.reference_no);
  if (input.notes) form.append('notes', input.notes);

  if (input.payment_screenshot) {
    form.append('payment_screenshot', {
      uri: input.payment_screenshot.uri,
      type: input.payment_screenshot.type,
      name: input.payment_screenshot.fileName,
    } as never);
  }

  return apiRequest<{payment: SubscriptionPayment | null; subscription: Subscription}>(
    `/shops/${shopId}/subscription/payments`,
    'POST',
    {token, body: form},
  );
}
