import api from './axiosConfig';

export const cardApi = {
  create: (data) => api.post('/api/v1/cards', data),
  getById: (cardId) => api.get(`/api/v1/cards/${cardId}`),
  getByList: (listId) => api.get(`/api/v1/cards/list/${listId}`),
  getByBoard: (boardId) => api.get(`/api/v1/cards/board/${boardId}`),
  update: (cardId, data) => api.put(`/api/v1/cards/${cardId}`, data),
  move: (cardId, data) => api.put(`/api/v1/cards/${cardId}/move`, data),
  reorder: (listId, data) => api.put(`/api/v1/cards/list/${listId}/reorder`, data),
  archive: (cardId) => api.put(`/api/v1/cards/${cardId}/archive`),
  delete: (cardId) => api.delete(`/api/v1/cards/${cardId}`),
  setAssignee: (cardId, data) => api.put(`/api/v1/cards/${cardId}/assignee`, data),
  setPriority: (cardId, data) => api.put(`/api/v1/cards/${cardId}/priority`, data),
  setStatus: (cardId, data) => api.put(`/api/v1/cards/${cardId}/status`, data),
  getAll: () => api.get('/api/v1/cards/all'),
  getOverdue: () => api.get('/api/v1/cards/overdue'),
  getOverdueByBoard: (boardId) => api.get(`/api/v1/cards/board/${boardId}/overdue`),
  search: (boardId, keyword) => api.get(`/api/v1/cards/board/${boardId}/search?keyword=${keyword}`),
  getActivity: (cardId) => api.get(`/api/v1/cards/${cardId}/activity`),
  getByAssignee: (assigneeId) => api.get(`/api/v1/cards/assignee/${assigneeId}`),
  getArchivedByBoard: (boardId) => api.get(`/api/v1/cards/board/${boardId}/archived`),
  unarchive: (cardId) => api.put(`/api/v1/cards/${cardId}/unarchive`),
};