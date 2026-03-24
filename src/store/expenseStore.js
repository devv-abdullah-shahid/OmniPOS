import { create } from 'zustand';

export const useExpenseStore = create((set) => ({
  expenses: [],

  initialize: async () => {
    try {
      const res = await fetch('/api/expenses');
      const data = await res.json();
      // Sort by date descending
      const sorted = data.sort((a, b) => new Date(b.date) - new Date(a.date));
      set({ expenses: sorted });
    } catch (err) {
      console.error("Failed to load expenses", err);
    }
  },

  addExpense: async (expense) => {
    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expense),
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ expenses: [data.expense, ...state.expenses] }));
      }
    } catch (err) {
      console.error("Failed to add expense", err);
    }
  },

  deleteExpense: async (id) => {
    await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
    set((state) => ({ expenses: state.expenses.filter((e) => e.id !== id) }));
  },
}));