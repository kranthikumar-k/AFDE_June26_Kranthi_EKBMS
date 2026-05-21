import axios from 'axios';
import toast from 'react-hot-toast';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://127.0.0.1:9000/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach JWT ───────────────────────────
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response interceptor: handle token refresh + errors ───────
let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error, token = null) => {
  pendingQueue.forEach(({ resolve, reject }) => error ? reject(error) : resolve(token));
  pendingQueue = [];
};

API.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return API(original);
        });
      }
      original._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post('/api/auth/refresh', { refreshToken });
        const newToken = data.data.accessToken;
        localStorage.setItem('accessToken',  newToken);
        localStorage.setItem('refreshToken', data.data.refreshToken);
        API.defaults.headers.Authorization = `Bearer ${newToken}`;
        processQueue(null, newToken);
        original.headers.Authorization = `Bearer ${newToken}`;
        return API(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status !== 401) {
      const msg = error.response?.data?.message || 'Something went wrong.';
      if (error.response?.status >= 500) toast.error(`Server error: ${msg}`);
    }

    return Promise.reject(error);
  }
);

// ── Auth ────────────────────────────────────────────────────
export const authAPI = {
  login:          (data) => API.post('/auth/login', data),
  register:       (data) => API.post('/auth/register', data),
  logout:         ()     => API.post('/auth/logout'),
  forgotPassword: (data) => API.post('/auth/forgot-password', data),
  resetPassword:  (data) => API.post('/auth/reset-password', data),
  changePassword: (data) => API.post('/auth/change-password', data),
  getMe:          ()     => API.get('/auth/me'),
};

// ── Articles ─────────────────────────────────────────────────
export const articleAPI = {
  getAll:       (params)   => API.get('/articles', { params }),
  getOne:       (id)       => API.get(`/articles/${id}`),
  create:       (data)     => API.post('/articles', data),
  update:       (id, data) => API.put(`/articles/${id}`, data),
  delete:       (id)       => API.delete(`/articles/${id}`),
  submit:       (id)       => API.patch(`/articles/${id}/submit`),
  getVersions:  (id)       => API.get(`/articles/${id}/versions`),
};

// ── Search ────────────────────────────────────────────────────
export const searchAPI = {
  search:      (params) => API.get('/search', { params }),
  suggestions: (q)      => API.get('/search/suggestions', { params: { q } }),
};

// ── Categories ────────────────────────────────────────────────
export const categoryAPI = {
  getAll:  ()           => API.get('/categories'),
  create:  (data)       => API.post('/categories', data),
  update:  (id, data)   => API.put(`/categories/${id}`, data),
  delete:  (id)         => API.delete(`/categories/${id}`),
};

// ── Tags ──────────────────────────────────────────────────────
export const tagAPI = {
  getAll: ()   => API.get('/tags'),
  delete: (id) => API.delete(`/tags/${id}`),
};

// ── Users ─────────────────────────────────────────────────────
export const userAPI = {
  getAll:       (params)        => API.get('/users', { params }),
  getOne:       (id)            => API.get(`/users/${id}`),
  update:       (id, data)      => API.put(`/users/${id}`, data),
  updateRole:   (id, role_id)   => API.patch(`/users/${id}/role`, { role_id }),
  toggleStatus: (id, is_active) => API.patch(`/users/${id}/status`, { is_active }),
  uploadAvatar: (id, form)      => API.post(`/users/${id}/avatar`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

// ── Approvals ─────────────────────────────────────────────────
export const approvalAPI = {
  getPending: (params)               => API.get('/approvals', { params }),
  review:     (id, action, comments) => API.post(`/approvals/${id}/review`, { action, comments }),
};

// ── Files ─────────────────────────────────────────────────────
export const fileAPI = {
  upload:   (form) => API.post('/files', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  download: (id)   => API.get(`/files/${id}/download`, { responseType: 'blob' }),
  delete:   (id)   => API.delete(`/files/${id}`),
};

// ── Analytics (Phase 1 + Phase 2) ────────────────────────────
export const analyticsAPI = {
  topArticles:     (params) => API.get('/analytics/top-articles', { params }),
  searchTrends:    ()       => API.get('/analytics/search-trends'),
  mostViewed:      (params) => API.get('/analytics/most-viewed', { params }),
  categoryTrends:  ()       => API.get('/analytics/category-trends'),
  searchKeywords:  ()       => API.get('/analytics/search-keywords'),
  authorActivity:  ()       => API.get('/analytics/author-activity'),
  monthlyTrend:    (params) => API.get('/analytics/monthly-trend', { params }),
  tagAnalytics:    ()       => API.get('/analytics/tag-analytics'),
  engagement:      (params) => API.get('/analytics/engagement-report', { params }),
  departmentUsage: ()       => API.get('/analytics/department-usage'),
  dashboard:       ()       => API.get('/analytics/dashboard'),
  etlStatus:       ()       => API.get('/analytics/etl-status'),
};

// ── Dashboard ─────────────────────────────────────────────────
export const dashboardAPI = {
  getData: () => API.get('/dashboard'),
};

// ── Comments ──────────────────────────────────────────────────
export const commentAPI = {
  create: (data)        => API.post('/comments', data),
  update: (id, content) => API.put(`/comments/${id}`, { content }),
  delete: (id)          => API.delete(`/comments/${id}`),
};

export default API;
