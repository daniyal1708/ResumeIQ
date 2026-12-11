import api from './client';

export const adminApi = {
  getAiStatus: () => api.get('/health'),
  listJobs: () => api.get('/admin/jobs'),
  createJob: (job) => api.post('/admin/jobs', job),
  updateJob: (id, job) => api.put(`/admin/jobs/${id}`, job),
  deleteJob: (id) => api.delete(`/admin/jobs/${id}`),
  listSkills: () => api.get('/admin/skills'),
  listUsers: () => api.get('/admin/users'),
  setUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  unlockUser: (id) => api.post(`/admin/users/${id}/unlock`),
  getActivity: () => api.get('/admin/activity')
};
