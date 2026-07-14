import config from './config';

export function getSDKOptions(additionalOptions?: Record<string, any>) {
  const apiUrl = config.apiUrl;
  
  return {
    baseURL: apiUrl,
    ...additionalOptions,
  };
}

export function extractResponseData<T>(response: any, statusCode?: number): T {
  if (statusCode) {
    return (response?.data?.[statusCode] || response?.data) as T;
  }
  return (response?.data?.[200] || response?.data?.[201] || response?.data) as T;
}

