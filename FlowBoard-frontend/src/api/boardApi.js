import api from './axiosConfig';

export const boardApi = {
  getPublic: () => api.get('/api/v1/boards/public'),
  create: (data) => api.post('/api/v1/boards', data),
  getById: (boardId) => api.get(`/api/v1/boards/${boardId}`),
  getByWorkspace: (workspaceId) => api.get(`/api/v1/boards/workspace/${workspaceId}`),
  getClosedByWorkspace: (workspaceId) => api.get(`/api/v1/boards/workspace/${workspaceId}/closed`),
  getByMember: (userId) => api.get(`/api/v1/boards/member/${userId}`),
  getAllBoards: () => api.get('/api/v1/boards'),
  update: (boardId, data) => api.put(`/api/v1/boards/${boardId}`, data),
  closeBoard: (boardId) => api.put(`/api/v1/boards/${boardId}/close`),
  reopenBoard: (boardId) => api.put(`/api/v1/boards/${boardId}/reopen`),
  deleteBoard: (boardId) => api.delete(`/api/v1/boards/${boardId}`),
  getAnalytics: (boardId) => api.get(`/api/v1/boards/${boardId}/analytics`),
  getMembers: (boardId) => api.get(`/api/v1/boards/${boardId}/members`),
  addMember: (boardId, data) => api.post(`/api/v1/boards/${boardId}/members`, data),
  removeMember: (boardId, userId) => api.delete(`/api/v1/boards/${boardId}/members/${userId}`),
  updateMemberRole: (boardId, userId, data) => api.put(`/api/v1/boards/${boardId}/members/${userId}/role`, data),
};