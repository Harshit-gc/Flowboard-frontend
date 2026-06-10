import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import boardReducer from './boardSlice';
import notificationReducer from './notificationSlice';
import workspaceReducer from './workspaceSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    board: boardReducer,
    notifications: notificationReducer,
    workspace: workspaceReducer,
  },
});

export default store;