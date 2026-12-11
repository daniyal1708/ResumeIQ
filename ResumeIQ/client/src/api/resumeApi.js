import api from './client';

export const resumeApi = {
  convertDocument: (formData) => api.post('/resumes/convert-document', formData),
  upload: (formData, onUploadProgress) =>
    api.post('/resumes/upload', formData, {
      onUploadProgress
    }),
  exportConvertedDocument: (payload) => api.post('/resumes/format-convert', payload, { responseType: 'blob' }),
  list: () => api.get('/resumes'),
  get: (id) => api.get(`/resumes/${id}`),
  delete: (id) => api.delete(`/resumes/${id}`),
  compare: (id1, id2) => api.get(`/resumes/compare/${id1}/${id2}`),
  getAnalysis: (analysisId) => api.get(`/analyses/${analysisId}`),
  getLatestAnalysis: () => api.get('/analyses/latest'),
  regenerateAi: (analysisId) => api.post(`/analyses/${analysisId}/ai-suggest`),
  downloadPdf: (analysisId) => api.get(`/analyses/${analysisId}/report.pdf`, { responseType: 'blob' }),
  rebuildAts: (analysisId) => api.post(`/analyses/${analysisId}/ats-rebuild`),
  exportAts: (analysisId, format, atsResume) =>
    api.post(`/analyses/${analysisId}/ats-export`, { format, atsResume }, { responseType: 'blob' })
};
