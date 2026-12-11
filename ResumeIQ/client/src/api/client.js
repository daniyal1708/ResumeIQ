import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('resumeiq_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;
      if (status === 401) {
        localStorage.removeItem('resumeiq_token');
        localStorage.removeItem('resumeiq_user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
      const message = data?.error?.message || data?.message || error.message || 'An error occurred';
      const apiError = new Error(message);
      apiError.details = data?.error?.details;
      return Promise.reject(apiError);
    }
    return Promise.reject(new Error(error.message || 'Network error. Please check your connection.'));
  }
);

export default api;
