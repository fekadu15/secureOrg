
import type { User, WebAuthnCredential } from '../types/index.js';

import type {
  startAuthentication,
  startRegistration,
  AuthenticationResponseJSON,
  RegistrationResponseJSON
} from '@simplewebauthn/browser';

const API_BASE = '/api/v1';

export class ApiError extends Error {
  code?: string;
  details?: any;
  status: number;

  constructor(message: string, status: number, code?: string, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface AuthSessionResponse {
  user?: User;
  accessToken?: string;
  mfaRequired?: boolean;
  email?: string;
  tempToken?: string;
  message?: string;
}

interface WebAuthnCredentialsResponse {
  credentials: WebAuthnCredential[];
}

interface WebAuthnCredentialDeleteResponse {
  message: string;
}

interface RegisterPayload {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
   turnstileToken: string;
}

interface RegisterResponse {
  message: string;
}

interface VerifyEmailPayload {
  email: string;
  token: string;
}

interface ResendVerificationResponse {
  message: string;
}

interface MfaEnrollmentResponse {
  secret: string;
  qrCodeDataUrl: string;
  tempSetupToken: string;
}

interface MfaConfirmationResponse {
  recoveryCodes: string[];
}

let refreshPromise: Promise<boolean> | null = null;

const endpointsWithoutRefresh = [
  '/auth/login',
  '/auth/verify-mfa',
  '/auth/refresh-token',
  '/auth/logout',
  '/auth/register',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/webauthn/authenticate/options',
  '/auth/webauthn/authenticate/verify'
];

const shouldAttemptRefresh = (endpoint: string): boolean => {
  return !endpointsWithoutRefresh.some(path => endpoint.startsWith(path));
};

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE}/auth/refresh-token`, {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          }
        });

        return response.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  allowRefresh = true
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include'
  });

  if (
    response.status === 401 &&
    allowRefresh &&
    shouldAttemptRefresh(endpoint)
  ) {
    const refreshed = await refreshSession();

    if (refreshed) {
      return request<T>(endpoint, options, false);
    }
  }

  const contentType = response.headers.get('content-type');
  let data: any = {};

  if (contentType?.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  }

  if (!response.ok) {
    const errorMsg =
      data?.error?.message ||
      response.statusText ||
      'Request failed';

    throw new ApiError(
      errorMsg,
      response.status,
      data?.error?.code,
      data?.error?.details
    );
  }

  return data.data as T;
}

export const api = {
  get: <T>(endpoint: string, headers?: HeadersInit) =>
    request<T>(endpoint, {
      method: 'GET',
      headers
    }),

  post: <T>(endpoint: string, body?: any, headers?: HeadersInit) =>
    request<T>(endpoint, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      headers
    }),

  put: <T>(endpoint: string, body?: any, headers?: HeadersInit) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      headers
    }),

  delete: <T>(endpoint: string, headers?: HeadersInit) =>
    request<T>(endpoint, {
      method: 'DELETE',
      headers
    }),

  deleteWithBody: <T>(
    endpoint: string,
    body: unknown,
    headers?: HeadersInit
  ) =>
    request<T>(endpoint, {
      method: 'DELETE',
      body: JSON.stringify(body),
      headers
    })
};

export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post<AuthSessionResponse>('/auth/login', credentials),

  register: (payload: RegisterPayload) =>
    api.post<RegisterResponse>('/auth/register', payload),

  verifyEmail: (payload: VerifyEmailPayload) =>
    api.post<AuthSessionResponse>('/auth/verify-email', payload),

  resendVerification: (email: string) =>
    api.post<ResendVerificationResponse>(
      '/auth/resend-verification',
      { email }
    ),

  verifyMfa: (payload: {
    email: string;
    tempToken: string;
    code: string;
    isRecoveryCode?: boolean;
  }) =>
    api.post<AuthSessionResponse>('/auth/verify-mfa', payload),

  initiateMfaEnrollment: () =>
    api.post<MfaEnrollmentResponse>('/auth/mfa/enroll'),

  confirmMfaEnrollment: (payload: {
    tempSetupToken: string;
    verificationCode: string;
  }) =>
    api.post<MfaConfirmationResponse>('/auth/mfa/confirm', payload),

  disableMfa: () =>
    api.delete<{ message: string }>('/auth/mfa'),

  forgotPassword: (email: string) =>
    api.post<any>('/auth/forgot-password', { email }),

  resetPassword: (payload: {
    token: string;
    newPassword: string;
  }) =>
    api.post<any>('/auth/reset-password', payload),

  logout: () =>
    api.post<any>('/auth/logout'),

  getMe: () =>
    api.get<{ user: User }>('/auth/me'),

  refreshToken: () =>
    api.post<any>('/auth/refresh-token'),

  // WebAuthn authentication
  getWebAuthnAuthenticationOptions: (email: string) =>
    api.post<Parameters<typeof startAuthentication>[0]['optionsJSON']>(
      '/auth/webauthn/authenticate/options',
      { email }
    ),

  verifyWebAuthnAuthentication: (payload: {
    email: string;
    response: AuthenticationResponseJSON;
  }) =>
    api.post<AuthSessionResponse>(
      '/auth/webauthn/authenticate/verify',
      payload
    ),

  // WebAuthn registration
  getWebAuthnRegistrationOptions: (password: string) =>
    api.post<Parameters<typeof startRegistration>[0]['optionsJSON']>(
      '/auth/webauthn/register/options',
      { password }
    ),

  verifyWebAuthnRegistration: (payload: {
    response: RegistrationResponseJSON;
    credentialName?: string;
  }) =>
    api.post<unknown>(
      '/auth/webauthn/register/verify',
      payload
    ),

  // WebAuthn credential management
  getWebAuthnCredentials: () =>
    api.get<WebAuthnCredentialsResponse>(
      '/auth/webauthn/credentials'
    ),

  deleteWebAuthnCredential: (
    credentialId: string,
    password: string
  ) =>
    api.deleteWithBody<WebAuthnCredentialDeleteResponse>(
      `/auth/webauthn/credentials/${encodeURIComponent(credentialId)}`,
      { password }
    )
};

export const usersApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    unitId?: string;
  }) => {
    const query = new URLSearchParams();

    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);
    if (params?.unitId) query.append('unitId', params.unitId);

    return api.get<{ users: any[]; pagination: any }>(
      `/users?${query.toString()}`
    );
  },

  getById: (id: string) =>
    api.get<{ user: any }>(`/users/${id}`),

  create: (data: any) =>
    api.post<any>('/users', data),

  updateStatus: (
    id: string,
    payload: { status: string; reason: string }
  ) =>
    api.put<any>(`/users/${id}/status`, payload),

  updateProfile: (data: any) =>
    api.put<any>('/users/profile', data)
};

export const rolesApi = {
  list: () =>
    api.get<{ roles: any[] }>('/roles'),

  listPermissions: () =>
    api.get<{ permissions: any[] }>('/roles/permissions'),

  listRequests: (status?: string) =>
    api.get<{ requests: any[] }>(
      `/roles/requests${status ? `?status=${encodeURIComponent(status)}` : ''}`
    ),

  createRequest: (data: {
    targetUserId: string;
    roleId: string;
    justification: string;
    durationDays?: number;
  }) =>
    api.post<any>('/roles/requests', data),

  reviewRequest: (
    id: string,
    payload: {
      status: 'APPROVED' | 'REJECTED';
      decisionReason: string;
    }
  ) =>
    api.post<any>(`/roles/requests/${id}/review`, payload)
};

export const auditApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    action?: string;
    search?: string;
    status?: string;
  }) => {
    const query = new URLSearchParams();

    if (params?.page) query.append('page', params.page.toString());
    if (params?.limit) query.append('limit', params.limit.toString());
    if (params?.action) query.append('action', params.action);
    if (params?.search) query.append('search', params.search);
    if (params?.status) query.append('status', params.status);

    return api.get<{ events: any[]; pagination: any }>(
      `/audit?${query.toString()}`
    );
  },

  verifyIntegrity: () =>
    api.post<any>('/audit/verify-integrity')
};

export const alertsApi = {
  list: (params?: {
    status?: string;
    severity?: string;
  }) => {
    const query = new URLSearchParams();

    if (params?.status) query.append('status', params.status);
    if (params?.severity) query.append('severity', params.severity);

    return api.get<{ alerts: any[] }>(
      `/alerts?${query.toString()}`
    );
  },

  update: (
    id: string,
    payload: {
      status: string;
      resolutionNotes?: string;
      assigneeId?: string;
    }
  ) =>
    api.put<any>(`/alerts/${id}`, payload)
};

export const backupsApi = {
  list: () =>
    api.get<{ backups: any[] }>('/backups'),

  trigger: (payload: {
    backupType: 'FULL' | 'INCREMENTAL';
    notes?: string;
  }) =>
    api.post<any>('/backups/trigger', payload),

  restoreDrill: (backupId: string) =>
    api.post<any>('/backups/restore-drill', { backupId })
};

export const incidentsApi = {
  list: (params?: {
    status?: string;
    severity?: string;
  }) => {
    const query = new URLSearchParams();

    if (params?.status) query.append('status', params.status);
    if (params?.severity) query.append('severity', params.severity);

    return api.get<{ incidents: any[] }>(
      `/incidents?${query.toString()}`
    );
  },

  create: (data: {
    title: string;
    category: string;
    severity: string;
    description: string;
  }) =>
    api.post<any>('/incidents', data),

  update: (id: string, payload: any) =>
    api.put<any>(`/incidents/${id}`, payload)
};

export const risksApi = {
  list: () =>
    api.get<{ risks: any[] }>('/risks'),

  create: (data: any) =>
    api.post<any>('/risks', data),

  update: (id: string, data: any) =>
    api.put<any>(`/risks/${id}`, data)
};

export const policiesApi = {
  list: () =>
    api.get<{ policies: any[] }>('/policies'),

  create: (data: any) =>
    api.post<any>('/policies', data),

  acknowledge: (id: string) =>
    api.post<any>(`/policies/${id}/acknowledge`)
};

export const systemApi = {
  getDashboardStats: () =>
    api.get<any>('/system/dashboard-stats'),

  listUnits: () =>
    api.get<{ units: any[] }>('/system/units'),

  listSettings: () =>
    api.get<{ settings: any[] }>('/system'),

  updateSetting: (key: string, value: string) =>
    api.put<any>('/system', { key, value })
};
