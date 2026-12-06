import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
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
  return `/uploads/students/${encodeURIComponent(avatar)}`;
}

export function getAuthorizedPdfUrl(path) {
  const token = localStorage.getItem('ums_token') || '';
  const sep = path.includes('?') ? '&' : '?';
  return `/api${path}${sep}token=${encodeURIComponent(token)}`;
}

export default api;
