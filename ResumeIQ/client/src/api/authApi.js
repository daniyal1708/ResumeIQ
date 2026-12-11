import api from './client';

export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (payload) => api.post('/auth/register', payload),
  getMe: () => api.get('/auth/me'),
  updateProfile: (profile) => api.put('/auth/profile', profile)
};
