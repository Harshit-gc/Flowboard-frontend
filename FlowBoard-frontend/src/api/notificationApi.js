import api from './axiosConfig';

export const notificationApi = {
  getByRecipient: (userId) => api.get(`/api/v1/notifications/recipient/${userId}`),
  getUnreadCount: (userId) => api.get(`/api/v1/notifications/unread-count/${userId}`),
  markRead: (notificationId) => api.put(`/api/v1/notifications/${notificationId}/read`),
  markAllRead: (userId) => api.put(`/api/v1/notifications/recipient/${userId}/read-all`),
  delete: (notificationId) => api.delete(`/api/v1/notifications/${notificationId}`),
  deleteRead: (userId) => api.delete(`/api/v1/notifications/read/${userId}`),
  sendBulk: (data) => api.post('/api/v1/notifications/bulk', data),
  sendSingle: (data) => api.post('/api/v1/notifications', data),
  getAll: () => api.get('/api/v1/notifications'),
};