// lib/api/client.ts
import axios from 'axios';
import { toast } from '@/hooks/use-toast';
import { BillingAccessBlockedEvent, PermissionErrorEvent } from '@/types/errors';
import { extractApiErrorMessage } from '@/lib/api/error-utils';
import { inferActionFromMethod, inferResourceFromUrl } from '@/lib/api/permission-utils';
import { getAuthToken, refreshAuthSession } from '@/lib/api/auth-session';

// Lista de rotas que nunca devem exibir o modal de "Sessão Expirada"
const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/subscription',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/invite/confirm',
  '/legal',
  '/pricing'
];

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuth?: boolean;
    skipErrorToast?: boolean;
    skipPermissionErrorModal?: boolean;
    resource?: string;
    action?: string;
    _retry?: boolean; // Adicionado para consistência na tipagem
  }
}

const getApiBaseUrl = () => {
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    if (window.location.port === '5173' || window.location.port === '') {
      return 'https://localhost:7064/api';
    }
  }
  return '/api';
};

const API_BASE_PATH = getApiBaseUrl();
const REQUEST_TIMEOUT_MS = 30000;

const api = axios.create({
  baseURL: API_BASE_PATH,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

let lastBillingSignalKey: string | null = null;

const emitPermissionError = (errorData: {
  status: number;
  message: string;
  resource?: string;
  action?: string;
  url?: string;
  method?: string;
}) => {
  const event = new CustomEvent<PermissionErrorEvent>('permissionError', {
    detail: {
      ...errorData,
      timestamp: new Date().toISOString()
    }
  });
  window.dispatchEvent(event);
};

const emitBillingAccessBlocked = (errorData: {
  status: number;
  code?: string;
  message: string;
  severity?: 'warning' | 'blocking';
  subscriptionStatus?: string;
  gracePeriodEndsUtc?: string;
  allowed?: string[];
}) => {
  const signalKey = [
    errorData.severity ?? 'blocking',
    errorData.code ?? '',
    errorData.subscriptionStatus ?? '',
    errorData.gracePeriodEndsUtc ?? '',
  ].join('|');

  if (lastBillingSignalKey === signalKey) {
    return;
  }

  lastBillingSignalKey = signalKey;

  const event = new CustomEvent<BillingAccessBlockedEvent>('billingAccessBlocked', {
    detail: {
      ...errorData,
      timestamp: new Date().toISOString(),
    },
  });
  window.dispatchEvent(event);
};

api.interceptors.request.use(
  (config) => {
    if (config.skipAuth) return config;
    const authToken = getAuthToken();
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    const severity = response.headers['x-billing-gate-severity'];
    if (severity === 'warning') {
      emitBillingAccessBlocked({
        status: response.status,
        code: response.headers['x-billing-gate-code'],
        message: response.headers['x-billing-gate-message'] || 'Billing action is required soon.',
        severity: 'warning',
        subscriptionStatus: response.headers['x-billing-subscription-status'],
        gracePeriodEndsUtc: response.headers['x-billing-grace-ends-utc'],
      });
    }

    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';
    const method = originalRequest?.method?.toUpperCase() || '';
    const skipPermissionModal = originalRequest?.skipPermissionErrorModal;
    
    // Verifica se a rota atual do navegador é pública
    const isPublicPath = PUBLIC_PATHS.some(path => window.location.pathname.startsWith(path));

    // Requisição não chegou a receber resposta (rede fora do ar, timeout, DNS, CORS)
    if (!error.response) {
      console.error('[Axios] Network error:', error);
      if (!originalRequest?.skipErrorToast) {
        toast({
          title: 'Network Error',
          description: 'Unable to reach the server. Please check your connection and try again.',
          variant: 'destructive',
        });
      }
      return Promise.reject(error);
    }

    // Condição compartilhada entre o toast de sessão expirada e o disparo do refresh:
    // só tratamos como falha de auth "retryável" se não for retry, não for rota sem auth,
    // e o usuário não estiver numa página pública.
    const isRetryableAuthFailure =
      status === 401 && !originalRequest?._retry && !originalRequest?.skipAuth && !isPublicPath;

    // Tratamento específico para 403 (Permissão)
    if (status === 403 && !skipPermissionModal) {
      emitPermissionError({
        status: 403,
        message: error.response?.data?.message || 'Access denied',
        resource: originalRequest?.resource || inferResourceFromUrl(url),
        action: originalRequest?.action || inferActionFromMethod(method),
        url,
        method
      });
      return Promise.reject(error);
    }

    // Tratamento para 402 (Billing)
    if (status === 402) {
      const errorMessage = extractApiErrorMessage(error, { fallbackMessage: 'Billing access is required.' });
      emitBillingAccessBlocked({
        status: 402,
        code: error.response?.data?.code,
        message: errorMessage,
        severity: 'blocking',
        subscriptionStatus: error.response?.data?.subscriptionStatus,
        gracePeriodEndsUtc: error.response?.data?.gracePeriodEndsUtc,
        allowed: error.response?.data?.allowed,
      });
      return Promise.reject(error);
    }

    // Gerenciamento de Toasts de Erro
    if (!originalRequest?.skipErrorToast && error.response) {
      switch (status) {
        case 401:
          // SÓ mostra o toast se:
          // 1. Não for uma tentativa de retry
          // 2. A requisição não for marcada para pular auth
          // 3. O usuário NÃO estiver em uma página pública (Subscription, Login, etc)
          if (isRetryableAuthFailure) {
            toast({
              title: 'Session Expired',
              description: 'Please login again',
              variant: 'destructive',
            });
          }
          break;
          
        case 400:
        case 409:
        case 422:
          toast({
            title: 'Validation Error',
            description: extractApiErrorMessage(error, { fallbackMessage: 'Validation error' }),
            variant: 'destructive',
          });
          break;
          
        case 404:
          // Opcional: não mostrar 404 em rotas públicas para evitar ruído
          if (!isPublicPath) {
            toast({
              title: 'Not Found',
              description: 'The requested resource was not found',
              variant: 'destructive',
            });
          }
          break;
          
        case 500:
        case 502:
        case 503:
          toast({
            title: 'Server Error',
            description: 'Please try again later',
            variant: 'destructive',
          });
          break;
      }
    }

    // Lógica de Refresh Token (apenas se não for rota pública)
    if (isRetryableAuthFailure) {
      originalRequest._retry = true;
      try {
        const success = await refreshAuthSession();
        
        if (success) {
          const authToken = getAuthToken();
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${authToken}`;
          }
          return api(originalRequest);
        }
      } catch (refreshError) {
        console.error('[Axios] Refresh error:', refreshError);
      }
    }
    
    return Promise.reject(error);
  }
);

export default api;
