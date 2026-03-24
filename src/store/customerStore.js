import { create } from 'zustand';
import { normalizePhone } from '@/lib/utils';

export const useCustomerStore = create((set, get) => ({
  customers: [],

  initialize: async () => {
    try {
      const res = await fetch('/api/customers');
      const data = await res.json();
      // Sort by last visit (most recent first)
      const sorted = data.sort((a, b) => new Date(b.lastVisit || 0) - new Date(a.lastVisit || 0));
      set({ customers: sorted });
    } catch (err) {
      console.error("Failed to load customers", err);
    }
  },

  addCustomer: async (customer) => {
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, phone: normalizePhone(customer.phone) }),
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ customers: [data.customer, ...state.customers] }));
      }
    } catch (err) {
      console.error("Failed to add customer", err);
    }
  },

  updateCustomer: async (id, updates) => {
    try {
      const updatedFields = updates.phone ? { ...updates, phone: normalizePhone(updates.phone) } : updates;
      await fetch(`/api/customers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFields),
      });
      set((state) => ({
        customers: state.customers.map((c) => (c.id === id ? { ...c, ...updates } : c)),
      }));
    } catch (err) {
      console.error("Failed to update customer", err);
    }
  },

  deleteCustomer: async (id) => {
    try {
      const res = await fetch(`/api/customers/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ customers: state.customers.filter(c => c.id !== id) }));
      }
    } catch (err) {
      console.error("Failed to delete customer", err);
    }
  },
}));