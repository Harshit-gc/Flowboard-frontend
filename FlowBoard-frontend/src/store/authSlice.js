import { createSlice } from '@reduxjs/toolkit';

const token = localStorage.getItem('token');
const userId = localStorage.getItem('userId');
const email = localStorage.getItem('email');
const role = localStorage.getItem('role');

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    token: token || null,
    userId: userId ? parseInt(userId) : null,
    email: email || null,
    role: role || null,
    isAuthenticated: !!token,
  },
  reducers: {
    setCredentials: (state, action) => {
      const { token, userId, email, role } = action.payload;
      state.token = token;
      state.userId = userId;
      state.email = email;
      state.role = role;
      state.isAuthenticated = true;
      localStorage.setItem('token', token);
      localStorage.setItem('userId', userId);
      localStorage.setItem('email', email);
      localStorage.setItem('role', role);
    },
    logout: (state) => {
      state.token = null;
      state.userId = null;
      state.email = null;
      state.role = null;
      state.isAuthenticated = false;
      localStorage.clear();
    },
  },
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;