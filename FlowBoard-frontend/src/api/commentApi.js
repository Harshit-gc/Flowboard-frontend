import api from './axiosConfig';

export const commentApi = {
  add: (data) => api.post('/api/v1/comments', data),
  getByCard: (cardId) => api.get(`/api/v1/cards/${cardId}/comments`),
  getCommentCount: (cardId) => api.get(`/api/v1/cards/${cardId}/comments/count`),
  getReplies: (commentId) => api.get(`/api/v1/comments/${commentId}/replies`),
  update: (commentId, data) => api.put(`/api/v1/comments/${commentId}`, data),
  delete: (commentId) => api.delete(`/api/v1/comments/${commentId}`),
  // Attachments
  addAttachment: (data) => api.post('/api/v1/attachments', data),
  getAttachmentById: (attachmentId) => api.get(`/api/v1/attachments/${attachmentId}`),
  getAttachments: (cardId) => api.get(`/api/v1/cards/${cardId}/attachments`),
  deleteAttachment: (attachmentId) => api.delete(`/api/v1/attachments/${attachmentId}`),
};