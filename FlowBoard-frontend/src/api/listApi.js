import api from './axiosConfig';

export const listApi = {
  create:(data)=> api.post(`/api/v1/lists`, data),
  getById:(listId)=> api.get(`/api/v1/lists/${listId}`),
  getByBoard:(boardId)=> api.get(`/api/v1/lists/board/${boardId}`),
  update:(listId, data)=> api.put(`/api/v1/lists/${listId}`, data),
  reorder:(boardId, listIds)=> api.put(`/api/v1/lists/board/${boardId}/reorder`, { orderedIds: listIds }),
  archive:(listId)=> api.put(`/api/v1/lists/${listId}/archive`),
  unarchive:(listId)=> api.put(`/api/v1/lists/${listId}/unarchive`),
  getArchivedByBoard: (boardId)=> api.get(`/api/v1/lists/board/${boardId}/archived`),
  move:(listId, data)=> api.put(`/api/v1/lists/${listId}/move`, data),
  delete:(listId)=> api.delete(`/api/v1/lists/${listId}`),
};