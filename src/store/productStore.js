import { create } from "zustand";

export const useProductStore = create((set, get) => ({
  products: [],
  lowStockThreshold: 10,

  // INITIALIZE: Fetch all data once on load
  initialize: async () => {
    try {
      const response = await fetch("/api/products");
      if (!response.ok) throw new Error("Server error");
      const jsonData = await response.json();
      
      // Format data ensures numbers are numbers
      const formatted = jsonData.map(p => ({
        ...p,
        id: isNaN(parseInt(p.id)) ? Math.floor(Math.random() * 1000000) : parseInt(p.id, 10),
        inventory_stock: parseInt(p.inventory_stock, 10) || 0,
        shop_stock: parseInt(p.shop_stock, 10) || 0,
        sales_price: parseFloat(p.sales_price) || 0,
        actual_price: parseFloat(p.actual_price) || 0,
        min_stock: parseInt(p.min_stock, 10) || 5,
        supplier_id: p.supplier_id || null,
      }));

      const savedThreshold = localStorage.getItem('lowStockThreshold');
      set({ 
        products: formatted, 
        lowStockThreshold: savedThreshold ? parseInt(savedThreshold, 10) : 10 
      });
      console.log(`✅ Loaded ${formatted.length} products`);
    } catch (err) {
      console.error("Failed to load products:", err);
    }
  },

  setLowStockThreshold: (value) => {
    localStorage.setItem('lowStockThreshold', value);
    set({ lowStockThreshold: parseInt(value, 10) });
  },

  // ADD: Send only the new product
  addProduct: async (newProduct) => {
    try {
      const productToAdd = {
        ...newProduct,
        id: Math.floor(Math.random() * 10000000),
        created_at: new Date().toISOString(),
        inventory_stock: parseInt(newProduct.inventory_stock || 0, 10),
        shop_stock: parseInt(newProduct.shop_stock || 0, 10),
      };

      // 1. Update UI immediately (Optimistic UI)
      set((state) => ({ products: [...state.products, productToAdd] }));

      // 2. Send API Request
      await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productToAdd),
      });
      console.log("✅ API: Product added");
    } catch (err) {
      console.error("❌ Add failed:", err);
    }
  },

  // UPDATE: Send only the changes for one ID
  updateProduct: async (updatedProduct) => {
    const updated = { ...updatedProduct, id: parseInt(updatedProduct.id, 10) };

    // 1. Update UI
    set((state) => ({
      products: state.products.map((p) => (p.id === updated.id ? updated : p)),
    }));

    // 2. Send API Request
    try {
      await fetch(`/api/products/${updated.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      console.log(`✅ API: Product ${updated.id} updated`);
    } catch (err) {
      console.error("❌ Update failed:", err);
    }
  },

  // DELETE: Send only the ID
  deleteProduct: async (productId) => {
    // 1. Update UI
    set((state) => ({
      products: state.products.filter((p) => p.id !== productId),
    }));

    // 2. Send API Request
    try {
      await fetch(`/api/products/${productId}`, {
        method: "DELETE",
      });
      console.log(`✅ API: Product ${productId} deleted`);
    } catch (err) {
      console.error("❌ Delete failed:", err);
    }
  },

  // BULK UPDATE: Update multiple products at once
  bulkUpdate: async (updates) => {
    // 1. Update UI
    set((state) => ({
      products: state.products.map((p) => {
        const update = updates.find((u) => u.id === p.id);
        return update ? { ...p, ...update } : p;
      }),
    }));

    // 2. Send API Request
    try {
      await fetch("/api/products/bulk", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      console.log(`✅ API: Bulk updated ${updates.length} products`);
    } catch (err) {
      console.error("❌ Bulk update failed:", err);
    }
  },

  // HELPER: Update Shop Stock (Used by Sales Store)
  updateShopStock: async (productId, change) => {
    const product = get().products.find((p) => p.id === productId);
    if (!product) return;
    
    const updated = { ...product, shop_stock: (product.shop_stock || 0) + change };
    await get().updateProduct(updated);
  },

  // STOCK TRANSFER (Reuses updateProduct logic)
  transferStock: async (productId, quantity, direction) => {
    const product = get().products.find((p) => p.id === productId);
    if (!product) return;

    const updated = {
      ...product,
      inventory_stock: direction === "inventoryToShop"
          ? product.inventory_stock - quantity
          : product.inventory_stock + quantity,
      shop_stock: direction === "inventoryToShop"
          ? product.shop_stock + quantity
          : product.shop_stock - quantity,
    };

    // This calls updateProduct, which handles the efficient API call
    await get().updateProduct(updated);
  },
}));