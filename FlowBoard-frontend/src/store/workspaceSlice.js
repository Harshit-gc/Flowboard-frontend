import { createSlice } from '@reduxjs/toolkit';

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState: {
    workspaces: [],
    currentWorkspace: null,
    loading: false,
    error: null,
  },
  reducers: {
    setWorkspaces: (state, action) => {
      state.workspaces = action.payload;
    },
    setCurrentWorkspace: (state, action) => {
      state.currentWorkspace = action.payload;
    },
    addWorkspace: (state, action) => {
      state.workspaces.push(action.payload);
    },
    updateWorkspace: (state, action) => {
      const idx = state.workspaces.findIndex(
        (w) => w.workspaceId === action.payload.workspaceId
      );
      if (idx !== -1) state.workspaces[idx] = action.payload;
    },
    removeWorkspace: (state, action) => {
      state.workspaces = state.workspaces.filter(
        (w) => w.workspaceId !== action.payload
      );
    },
    setLoading: (state, action) => { state.loading = action.payload; },
    setError: (state, action) => { state.error = action.payload; },
  },
});

export const {
  setWorkspaces, setCurrentWorkspace, addWorkspace,
  updateWorkspace, removeWorkspace, setLoading, setError,
} = workspaceSlice.actions;
export default workspaceSlice.reducer;