import { create } from 'zustand';

export const useQuoteStore = create((set, get) => ({
  quotes: [],
  loading: false,

  initialize: async () => {
    set({ loading: true });
    try {
      const res = await fetch('/api/quotes');
      const quotes = await res.json();
      set({ quotes });
    } catch (err) {
      console.error("Failed to load quotes", err);
    } finally {
      set({ loading: false });
    }
  },

  addQuote: async (quote) => {
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quote)
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ quotes: [...state.quotes, data.quote] }));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to add quote", err);
      return false;
    }
  },

  deleteQuote: async (id) => {
    try {
      const res = await fetch(`/api/quotes/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ quotes: state.quotes.filter(q => q.id !== id) }));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to delete quote", err);
      return false;
    }
  }
}));
