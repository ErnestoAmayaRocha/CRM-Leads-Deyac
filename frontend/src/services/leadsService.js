import api from './api.js'

export const leadsService = {
  getAll: (params) => api.get('/leads', { params }),
  getById: (id) => api.get(`/leads/${id}`),
  create: (data) => api.post('/leads', data),
  importBulk: (leads, triggerResearch = false) =>
    api.post('/leads/import', { leads, triggerResearch }),
  update: (id, data) => api.patch(`/leads/${id}`, data),
  delete: (id) => api.delete(`/leads/${id}`),
  triggerResearch: (id) => api.post(`/leads/${id}/research`),
  getResearch: (id) => api.get(`/leads/${id}/research`),
}
