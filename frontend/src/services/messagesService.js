import api from './api.js'

export const messagesService = {
  getAll: (params) => api.get('/messages', { params }),
  getById: (id) => api.get(`/messages/${id}`),
  getPendingApproval: () => api.get('/messages?status=pending_approval'),
  approve: (id) => api.post(`/messages/${id}/approve`),
  reject: (id, reason) => api.post(`/messages/${id}/reject`, { reason }),
  update: (id, data) => api.patch(`/messages/${id}`, data),
}
