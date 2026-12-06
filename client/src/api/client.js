import axios from 'axios';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const BACKEND_ORIGIN = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ums_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('ums_token');
      localStorage.removeItem('ums_user');
      window.dispatchEvent(new Event('ums:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function getStudentAvatarUrl(avatar) {
  if (!avatar) return '/assets/default.png';
  return `${BACKEND_ORIGIN}/uploads/students/${encodeURIComponent(avatar)}`;
}

export function getAuthorizedPdfUrl(path) {
  const token = localStorage.getItem('ums_token') || '';
  const sep = path.includes('?') ? '&' : '?';
  return `${API_BASE_URL}${path}${sep}token=${encodeURIComponent(token)}`;
}

export default api;
