import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'clouddesk_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 15000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      if (!isAuthEndpoint) {
        window.dispatchEvent(new CustomEvent('clouddesk:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = 'An unexpected error occurred.') => {
  if (!error?.response) {
    if (
      error?.message &&
      error.message !== 'Network Error' &&
      !/^AxiosError\b/i.test(error.message)
    ) {
      return error.message;
    }
    return 'Unable to reach the server. Check your connection and try again.';
  }

  const data = error?.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((e) => e.message).join('. ');
  }
  if (error.response.status >= 500) {
    return 'The server is temporarily unavailable. Please try again.';
  }
  return data?.message || fallback;
};

export default api;
