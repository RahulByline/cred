import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Session expired, redirect to login
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// API service functions
export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getActivity: (limit = 10) => api.get(`/dashboard/activity?limit=${limit}`),
  getExpiring: (days = 30) => api.get(`/dashboard/expiring?days=${days}`),
  getFavorites: () => api.get('/dashboard/favorites'),
};

export const credentialsApi = {
  getAll: (params) => api.get('/credentials', { params }),
  getOne: (id) => api.get(`/credentials/${id}`),
  create: (data) => api.post('/credentials', data),
  update: (id, data) => api.put(`/credentials/${id}`, data),
  delete: (id) => api.delete(`/credentials/${id}`),
  toggleFavorite: (id) => api.patch(`/credentials/${id}/favorite`),
  // User management
  addUser: (credId, data) => api.post(`/credentials/${credId}/users`, data),
  updateUser: (credId, userId, data) => api.put(`/credentials/${credId}/users/${userId}`, data),
  deleteUser: (credId, userId) => api.delete(`/credentials/${credId}/users/${userId}`),
  getUserPassword: (credId, userId) => api.get(`/credentials/${credId}/users/${userId}/password`),
  // Icon management
  uploadIcon: (credId, file) => {
    const formData = new FormData();
    formData.append('icon', file);
    return api.post(`/credentials/${credId}/icon`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteIcon: (credId) => api.delete(`/credentials/${credId}/icon`),
  // Excel import/export
  importFromExcel: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/credentials/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  downloadTemplate: () => api.get('/credentials/template', { responseType: 'blob' }),
};

// Helper to get icon URL
export const getIconUrl = (iconPath) => {
  if (!iconPath) return null;
  return `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000'}/uploads/icons/${iconPath}`;
};

export const hostingApi = {
  getAll: (params) => api.get('/hosting', { params }),
  getOne: (id) => api.get(`/hosting/${id}`),
  create: (data) => api.post('/hosting', data),
  update: (id, data) => api.put(`/hosting/${id}`, data),
  delete: (id) => api.delete(`/hosting/${id}`),
  // Password management (types: login, ssh, ftp, database)
  getPassword: (id, type) => api.get(`/hosting/${id}/password/${type}`),
};

export const domainsApi = {
  getAll: (params) => api.get('/domains', { params }),
  getOne: (id) => api.get(`/domains/${id}`),
  create: (data) => api.post('/domains', data),
  update: (id, data) => api.put(`/domains/${id}`, data),
  delete: (id) => api.delete(`/domains/${id}`),
  getExpiring: (days = 30) => api.get(`/domains/expiring?days=${days}`),
  // Password management (types: registrar, dns)
  getPassword: (id, type) => api.get(`/domains/${id}/password/${type}`),
};

export const domainMappingsApi = {
  getAll: (params) => api.get('/domain-mappings', { params }),
  getOne: (id) => api.get(`/domain-mappings/${id}`),
  create: (data) => api.post('/domain-mappings', data),
  update: (id, data) => api.put(`/domain-mappings/${id}`, data),
  delete: (id) => api.delete(`/domain-mappings/${id}`),
};

