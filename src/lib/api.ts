import type {
  AiModeInfo,
  AnalyticsResponse,
  AppSettings,
  ExtractionResult,
  NotificationsResponse,
  Product,
  ProductPayload,
  ProductStatus,
  RecommendationsResponse,
  SettingsResponse,
  ShoppingItem,
} from '../types';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body && typeof body.error === 'string') {
        message = body.error;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<{ ok: boolean; aiMode: AiModeInfo }>('/api/health'),

  // Products
  listProducts: (params?: { status?: string; category?: string; search?: string; sort?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.category) qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.sort) qs.set('sort', params.sort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ products: Product[] }>(`/api/products${suffix}`);
  },

  createProduct: (payload: ProductPayload) =>
    request<{ product: Product }>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: Partial<ProductPayload> & { status?: ProductStatus }) =>
    request<{ product: Product }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateProductStatus: (id: string, status: ProductStatus) =>
    request<{ product: Product }>(`/api/products/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteProduct: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  resetDemoData: () =>
    request<{ products: Product[] }>('/api/products/reset-demo', {
      method: 'POST',
    }),

  // AI & OCR Extraction
  extractLabel: (payload: { ocrText: string; imageBase64?: string | null; imageMimeType?: string }) =>
    request<{ extraction: ExtractionResult; aiMode: AiModeInfo }>('/api/ai/extract-label', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getRecommendations: () => request<RecommendationsResponse>('/api/ai/recommendations'),

  // Analytics
  getAnalytics: () => request<AnalyticsResponse>('/api/analytics/summary'),

  // Notifications
  getNotifications: () => request<NotificationsResponse>('/api/notifications'),

  markNotificationRead: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    }),

  dismissNotification: (id: string) =>
    request<{ ok: boolean }>(`/api/notifications/${encodeURIComponent(id)}/dismiss`, {
      method: 'PATCH',
    }),

  markAllNotificationsRead: () =>
    request<{ ok: boolean; count: number }>('/api/notifications/mark-all-read', {
      method: 'POST',
    }),

  // Settings
  getSettings: () => request<SettingsResponse>('/api/settings'),

  updateSettings: (payload: Partial<Pick<AppSettings, 'currency' | 'reminderDays' | 'browserNotifications' | 'householdName'>>) =>
    request<SettingsResponse>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Smart Restock / Shopping List
  listShopping: () => request<{ items: ShoppingItem[] }>('/api/shopping'),

  addShoppingItem: (payload: {
    name: string;
    category?: string;
    quantity?: number;
    unit?: string;
    sourceProductId?: string | null;
    reason?: string;
  }) =>
    request<{ item: ShoppingItem }>('/api/shopping', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  toggleShoppingItem: (id: string) =>
    request<{ item: ShoppingItem }>(`/api/shopping/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
    }),

  deleteShoppingItem: (id: string) =>
    request<{ ok: boolean; id: string }>(`/api/shopping/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  clearCheckedShopping: () =>
    request<{ ok: boolean; removed: number }>('/api/shopping/clear-checked', {
      method: 'DELETE',
    }),
};
