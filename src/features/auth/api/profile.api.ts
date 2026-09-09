import axios from 'axios';
import api from '@/lib/api/client';

export interface UserProfile {
  id: string;
  email: string;
  phone?: string;
  firstName: string;
  lastName: string;
  photoPath?: string;
  active: boolean;
  emailConfirmed: boolean;
  phoneConfirmed: boolean;
  emailConfirmedDate?: string;
  phoneConfirmedDate?: string;
  createdAt: string;
  updatedAt?: string;
  roles?: string[];
  lastLogin?: string;
  language?: string;
  theme?: string;
  timezone?: string;
}

interface UserRoleResponse {
  role?: {
    id?: string;
    name?: string;
  };
}

interface UserProfileApiResponse extends Omit<UserProfile, 'roles'> {
  userRoles?: UserRoleResponse[];
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdatePreferencesRequest {
  timezone?: string;
}

export interface UserPreferences {
  timezone?: string;
}

export interface SetDefaultCompanyRequest {
  tenantId: string;
}

export interface UserSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  ipAddress: string;
  lastActivity: string;
  current: boolean;
}

interface UserSessionsResponse {
  sessions?: UserSession[];
}

function logApiError(context: string, error: unknown): void {
  const message = axios.isAxiosError(error) ? error.message : String(error);
  console.error(`[Profile API] ${context}:`, message);
}

export const getUserProfile = async (): Promise<UserProfile> => {
  try {
    const response = await api.get<UserProfileApiResponse>('/users/me/profile');
    return {
      ...response.data,
      roles: (response.data.userRoles ?? [])
        .map((item) => item.role?.name)
        .filter((value): value is string => Boolean(value)),
    };
  } catch (error) {
    logApiError('Get profile error', error);
    throw error;
  }
};

export const getUserPreferences = async (): Promise<UserPreferences> => {
  try {
    const response = await api.get<UserPreferences>('/users/me/preferences');
    return response.data;
  } catch (error) {
    logApiError('Get preferences error', error);
    return {
      timezone: 'America/Sao_Paulo',
    };
  }
};

export const updateProfile = async (data: UpdateProfileRequest): Promise<UserProfile> => {
  try {
    const response = await api.patch<UserProfile>('/users/me', data);
    return response.data;
  } catch (error) {
    logApiError('Update profile error', error);
    throw error;
  }
};

export const changePassword = async (data: ChangePasswordRequest): Promise<{ success: boolean; message: string }> => {
  try {
    const response = await api.post('/users/me/change-password', data);
    return response.data;
  } catch (error) {
    logApiError('Change password error', error);
    throw error;
  }
};

export const updatePreferences = async (data: UpdatePreferencesRequest): Promise<UserPreferences> => {
  try {
    const response = await api.patch<UserPreferences>('/users/me/preferences', data);
    return response.data;
  } catch (error) {
    logApiError('Update preferences error', error);
    throw error;
  }
};

export const uploadProfilePhoto = async (file: File): Promise<{ photoPath: string }> => {
  try {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/users/me/profile/photo', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    logApiError('Upload photo error', error);
    throw error;
  }
};

export const getUserSessions = async (): Promise<UserSession[]> => {
  try {
    const response = await api.get<UserSession[] | UserSessionsResponse | UserSession>('/auth/sessions');

    if (!response.data) {
      return [];
    }

    if (Array.isArray(response.data)) {
      return response.data;
    }

    if ('sessions' in response.data && Array.isArray(response.data.sessions)) {
      return response.data.sessions;
    }

    if ('id' in response.data || 'device' in response.data) {
      return [response.data as UserSession];
    }

    return [];
  } catch (error) {
    logApiError('Get sessions error', error);

    // The sessions endpoint may not exist on all backends - degrade to empty list.
    return [];
  }
};

export const revokeSession = async (sessionId: string): Promise<void> => {
  try {
    await api.delete(`/auth/sessions/${sessionId}`);
  } catch (error) {
    logApiError('Revoke session error', error);
  }
};

export const revokeAllSessions = async (): Promise<void> => {
  try {
    await api.delete('/auth/sessions');
  } catch (error) {
    logApiError('Revoke all sessions error', error);
  }
};

export const setDefaultCompany = async (data: SetDefaultCompanyRequest): Promise<{ success: boolean }> => {
  try {
    const response = await api.post<{ success: boolean }>('/users/me/default-company', data);
    return response.data;
  } catch (error) {
    logApiError('Set default company error', error);
    throw error;
  }
};
