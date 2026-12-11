import api from './client';

export const jobApi = {
  tailor: (payload) => api.post('/jobs/tailor', payload),
  getRecommendations: () => api.get('/jobs/recommendations'),
  getMatches: () => api.get('/jobs/matches'),
  getSkillGaps: () => api.get('/jobs/skill-gaps')
};
