import { createSlice } from '@reduxjs/toolkit';

const boardSlice = createSlice({
  name: 'board',
  initialState: {
    currentBoard: null,
    lists: [],
    labels: [],
    loading: false,
    error: null,
  },
  reducers: {
    setCurrentBoard: (state, action) => {
      state.currentBoard = action.payload;
    },
    setLists: (state, action) => {
      state.lists = action.payload;
    },
    setLabels: (state, action) => {
      state.labels = action.payload;
    },
    addLabel: (state, action) => {
      state.labels.push(action.payload);
    },
    updateLabel: (state, action) => {
      const idx = state.labels.findIndex((l) => l.labelId === action.payload.labelId);
      if (idx !== -1) state.labels[idx] = { ...state.labels[idx], ...action.payload };
    },
    removeLabel: (state, action) => {
      state.labels = state.labels.filter((l) => l.labelId !== action.payload);
    },
    addList: (state, action) => {
      state.lists.push({ ...action.payload, cards: [] });
    },
    updateList: (state, action) => {
      const idx = state.lists.findIndex((l) => l.listId === action.payload.listId);
      if (idx !== -1) {
        state.lists[idx] = { ...state.lists[idx], ...action.payload };
      }
    },
    removeList: (state, action) => {
      state.lists = state.lists.filter((l) => l.listId !== action.payload);
    },
    addCard: (state, action) => {
      const list = state.lists.find((l) => l.listId === action.payload.listId);
      if (list) list.cards.push(action.payload);
    },
    updateCard: (state, action) => {
      for (const list of state.lists) {
        const idx = list.cards?.findIndex((c) => c.cardId === action.payload.cardId);
        if (idx !== -1 && idx !== undefined) {
          list.cards[idx] = { ...list.cards[idx], ...action.payload };
          break;
        }
      }
    },
    removeCard: (state, action) => {
      for (const list of state.lists) {
        list.cards = list.cards?.filter((c) => c.cardId !== action.payload) || [];
      }
    },
    moveCard: (state, action) => {
      const { cardId, sourceListId, destListId, newPosition } = action.payload;
      const sourceList = state.lists.find((l) => l.listId === sourceListId);
      const destList = state.lists.find((l) => l.listId === destListId);
      if (!sourceList || !destList) return;
      const cardIdx = sourceList.cards.findIndex((c) => c.cardId === cardId);
      if (cardIdx === -1) return;
      const [card] = sourceList.cards.splice(cardIdx, 1);
      card.listId = destListId;
      destList.cards.splice(newPosition, 0, card);
    },
    setCardsForList: (state, action) => {
      const { listId, cards } = action.payload;
      const list = state.lists.find((l) => l.listId === listId);
      if (list) list.cards = cards.sort((a, b) => a.position - b.position);
    },
    setLoading: (state, action) => { state.loading = action.payload; },
    setError: (state, action) => { state.error = action.payload; },
  },
});

export const {
  setCurrentBoard, setLists, setLabels, addLabel, updateLabel, removeLabel,
  addList, updateList, removeList,
  addCard, updateCard, removeCard, moveCard, setCardsForList, setLoading, setError,
} = boardSlice.actions;

export default boardSlice.reducer;