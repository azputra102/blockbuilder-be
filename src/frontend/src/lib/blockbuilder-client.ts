// src/lib/blockbuilder-client.ts
import type { InternalAxiosRequestConfig, AxiosResponse, AxiosError, AxiosInstance } from 'axios';
import axios, { AxiosStatic } from 'axios';
import config from './config';

// Store original axios.create
const originalCreate = axios.create.bind(axios);

let isInitialized = false;

function setupInterceptorForInstance(instance: AxiosInstance) {
  instance.interceptors.request.use(
    (requestConfig: InternalAxiosRequestConfig) => {
      if (requestConfig.method === 'patch' && requestConfig.url?.includes('/api/task_templates/')) {
        requestConfig.method = 'put';
      }

      const authEndpoints = ['/api/auth/login', '/api/auth/register'];
      const isAuthEndpoint = authEndpoints.some((endpoint) =>
        requestConfig.url?.includes(endpoint)
      );

      if (!isAuthEndpoint && typeof window !== 'undefined') {
        const token = localStorage.getItem('token');
        if (token && requestConfig.headers) {
          try {
            const tokenValue = JSON.parse(token);
            requestConfig.headers.Authorization = `Bearer ${tokenValue}`;
          } catch {
            requestConfig.headers.Authorization = `Bearer ${token}`;
          }
        }
      }

      return requestConfig;
    },
    (error: AxiosError) => {
      return Promise.reject(error);
    }
  );

  instance.interceptors.response.use(
    (response: AxiosResponse) => response,
    (error: AxiosError) => {
      if (error.response?.status === 401 && typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );
}

export function initializeBlockBuilderClient() {
  if (isInitialized) {
    return;
  }

  (axios as AxiosStatic).create = function (this: AxiosStatic, ...args: Parameters<typeof originalCreate>) {
    const instance = originalCreate(...args);
    setupInterceptorForInstance(instance);
    return instance;
  };

  setupInterceptorForInstance(axios);

  axios.defaults.baseURL = config.apiUrl;
  axios.defaults.timeout = 10000;
  axios.defaults.headers.common['Content-Type'] = 'application/json';

  isInitialized = true;
}

export function updateSDKAuthToken() {
  if (config.enableDebug) {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    console.log('[SDK] updateSDKAuthToken called, token:', token ? 'Found' : 'Not found');
    console.log('[SDK] Note: Interceptor will automatically use token from localStorage');
  }
}

