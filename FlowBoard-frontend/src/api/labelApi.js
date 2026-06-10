import api from './axiosConfig';

export const labelApi = {
  create: (data) => api.post('/api/v1/labels', data),
  getByBoard: (boardId) => api.get(`/api/v1/boards/${boardId}/labels`),
  update: (labelId, data) => api.put(`/api/v1/labels/${labelId}`, data),
  delete: (labelId) => api.delete(`/api/v1/labels/${labelId}`),
  addToCard: (cardId, labelId) => api.post(`/api/v1/cards/${cardId}/labels/${labelId}`),
  removeFromCard: (cardId, labelId) => api.delete(`/api/v1/cards/${cardId}/labels/${labelId}`),
  getCardLabels: (cardId) => api.get(`/api/v1/cards/${cardId}/labels`),
  // Checklists
  createChecklist: (data) => api.post('/api/v1/checklists', data),
  getChecklists: (cardId) => api.get(`/api/v1/cards/${cardId}/checklists`),
  deleteChecklist: (checklistId) => api.delete(`/api/v1/checklists/${checklistId}`),
  addChecklistItem: (data) => api.post('/api/v1/checklist-items', data),
  getChecklistItems: (checklistId) => api.get(`/api/v1/checklists/${checklistId}/items`),
  toggleChecklistItem: (itemId) => api.put(`/api/v1/checklist-items/${itemId}/toggle`),
  deleteChecklistItem: (itemId) => api.delete(`/api/v1/checklist-items/${itemId}`),
};