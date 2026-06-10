import api from './axiosConfig';

export const workspaceApi = {
  create: (data) => api.post('/api/v1/workspaces', data),
  getById: (id) => api.get(`/api/v1/workspaces/${id}`),
  getMyWorkspaces: () => api.get('/api/v1/workspaces/my'),
  getAll: () => api.get('/api/v1/workspaces/all'),
  getByOwner: (ownerId) => api.get(`/api/v1/workspaces/owner/${ownerId}`),         
  getByMember: (userId) => api.get(`/api/v1/workspaces/member/${userId}`),         
  getPublic: () => api.get('/api/v1/workspaces/public'),
  update: (id, data) => api.put(`/api/v1/workspaces/${id}`, data),
  delete: (id) => api.delete(`/api/v1/workspaces/${id}`),
  getMembers: (id) => api.get(`/api/v1/workspaces/${id}/members`),
  addMember: (id, data) => api.post(`/api/v1/workspaces/${id}/members`, data),
  removeMember: (id, userId) => api.delete(`/api/v1/workspaces/${id}/members/${userId}`),
  updateMemberRole: (id, userId, data) => api.put(`/api/v1/workspaces/${id}/members/${userId}/role`, data),
  checkMembership: (id, userId) => api.get(`/api/v1/workspaces/${id}/members/${userId}/check`), // ✅ Added
};