import api from './axiosConfig';

export const authApi = {
  register: (data) => api.post('/api/v1/auth/register', data),
  login: (data) => api.post('/api/v1/auth/login', data),
  getProfile: (userId) => api.get(`/api/v1/auth/profile/${userId}`),
  updateProfile: (userId, data) => api.put(`/api/v1/auth/profile/${userId}`, data),
  changePassword: (userId, data) => api.put(`/api/v1/auth/password/${userId}`, data),
  deactivateAccount: (userId, data) => api.put(`/api/v1/auth/deactivate/${userId}`, data), // ✅ Added
  searchUsers: (name) => api.get(`/api/v1/auth/search?name=${name}`),
  getUserByEmail: (email) => api.get(`/api/v1/auth/user/${email}`),
  getForgotPasswordQuestion: (email) => api.get(`/api/v1/auth/forgot-password/question?email=${encodeURIComponent(email)}`),
  resetPassword: (data) => api.post('/api/v1/auth/forgot-password/reset', data),
  // Admin
  getAllUsers: () => api.get('/api/v1/auth/admin/users'),
  reactivateUser: (userId) => api.put(`/api/v1/auth/admin/users/${userId}/reactivate`),
  suspendUser: (userId) => api.put(`/api/v1/auth/admin/users/${userId}/deactivate`),
  adminUpdateUser: (userId, data) => api.put(`/api/v1/auth/admin/users/${userId}`, data),
  deleteUser: (userId) => api.delete(`/api/v1/auth/admin/users/${userId}`),
};

export const googleLogin = () => {
  window.location.href = 'http://localhost:8081/oauth2/authorization/google';
};