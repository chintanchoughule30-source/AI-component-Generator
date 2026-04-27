import axios, { AxiosResponse } from 'axios';
import { ApiResponse } from '@/types';

// Configure base API instance
const baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5005';
const api = axios.create({
  baseURL,
  timeout: 180000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('auth_token');
        window.location.href = '/auth/login';
      }
    }
    return Promise.reject(error);
  }
);

// Generic API call wrapper
export async function apiCall<T = unknown>(
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  endpoint: string,
  data?: unknown
): Promise<ApiResponse<T>> {
  try {
    const response = await api.request({
      method,
      url: endpoint,
      data,
    });
    return response.data;
  } catch (error: unknown) {
    let message = 'An unexpected error occurred';
    let responseData: ApiResponse<T> | null = null;
    
    if (error && typeof error === 'object') {
      const err = error as Record<string, unknown>;
      if ('response' in err && err.response && typeof err.response === 'object') {
        const response = err.response as Record<string, unknown>;
        if ('data' in response) {
          responseData = response.data as ApiResponse<T>;
        }
      }
      if ('message' in err && typeof err.message === 'string') {
        message = err.message;
      }
    } else if (error instanceof Error) {
      message = error.message;
    }
    
    console.error(`API Error (${method} ${endpoint}):`, error);
    
    if (responseData?.success === false) {
      return responseData;
    }
    
    return {
      success: false,
      message,
    } as ApiResponse<T>;
  }
}

// Health check
export const healthCheck = () => apiCall('GET', '/health');

export default api;

