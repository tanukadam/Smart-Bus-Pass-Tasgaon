import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
});

// Request interceptor to attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        // Decode payload to check client-side token expiration
        const base64Url = token.split('.')[1];
        if (base64Url) {
          const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
          const payload = JSON.parse(window.atob(base64));
          if (payload.exp && payload.exp * 1000 < Date.now()) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (!window.location.pathname.includes('/login')) {
              window.location.href = '/login?expired=true';
            }
            return config;
          }
        }
      } catch (e) {
        // Token malformed
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle expired tokens
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const isAuthError = error.response.status === 401 ||
        (error.response.status === 403 && (
          error.response.data?.message?.includes('Access Denied') ||
          error.response.data?.message?.includes('JWT expired') ||
          error.response.data?.error === 'Forbidden'
        ));

      if (isAuthError) {
        // Check if token exists but is rejected by server
        const hasToken = !!localStorage.getItem('token');
        if (hasToken && !window.location.pathname.includes('/login')) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.location.href = '/login?expired=true';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
