import { create } from 'zustand';

export const useSupplierStore = create((set, get) => ({
  suppliers: [],
  purchaseOrders: [],
  loading: false,

  initialize: async () => {
    set({ loading: true });
    try {
      const [suppRes, poRes] = await Promise.all([
        fetch('/api/suppliers'),
        fetch('/api/purchase-orders')
      ]);
      const suppliers = await suppRes.json();
      const purchaseOrders = await poRes.json();
      set({ suppliers, purchaseOrders });
    } catch (err) {
      console.error("Failed to initialize supplier store", err);
    } finally {
      set({ loading: false });
    }
  },

  addSupplier: async (supplier) => {
    try {
      const res = await fetch('/api/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(supplier)
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ suppliers: [...state.suppliers, data.supplier] }));
      }
    } catch (err) {
      console.error("Failed to add supplier", err);
    }
  },

  updateSupplier: async (id, updates) => {
    try {
      const res = await fetch(`/api/suppliers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({
          suppliers: state.suppliers.map(s => s.id === id ? { ...s, ...updates } : s)
        }));
      }
    } catch (err) {
      console.error("Failed to update supplier", err);
    }
  },

  deleteSupplier: async (id) => {
    try {
      const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ suppliers: state.suppliers.filter(s => s.id !== id) }));
      }
    } catch (err) {
      console.error("Failed to delete supplier", err);
    }
  },

  createPO: async (po) => {
    try {
      const res = await fetch('/api/purchase-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(po)
      });
      const data = await res.json();
      if (data.success) {
        set((state) => ({ purchaseOrders: [...state.purchaseOrders, data.po] }));
      }
    } catch (err) {
      console.error("Failed to create purchase order", err);
    }
  },

  receivePO: async (id) => {
    try {
      const res = await fetch(`/api/purchase-orders/${id}/receive`, { method: 'PUT' });
      const data = await res.json();
      if (data.success) {
        set((state) => ({
          purchaseOrders: state.purchaseOrders.map(po => 
            po.id === id ? { ...po, status: 'Received', receivedAt: new Date().toISOString() } : po
          )
        }));
        return true;
      }
      return false;
    } catch (err) {
      console.error("Failed to receive purchase order", err);
      return false;
    }
  }
}));
