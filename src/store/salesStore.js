import { create } from "zustand";
import { useProductStore } from "./productStore";
import { normalizePhone } from "@/lib/utils";

export const useSalesStore = create((set, get) => ({
  sales: [],

  // Load sales from Server
  initialize: async () => {
    try {
      const response = await fetch("/api/sales"); // Fetches from server.js
      if (!response.ok) throw new Error("Server error");
      
      const jsonData = await response.json();
      
      // Sort by newest first for display
      const sortedSales = jsonData.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      set({ sales: sortedSales });
      console.log(`✅ Loaded ${jsonData.length} sales records`);
    } catch (err) {
      console.error("❌ Failed to load sales:", err.message);
    }
  },

  // Add new sale (Efficiently)
  addSale: async (sale) => {
    const productStore = useProductStore.getState();

    const newSale = {
      ...sale,
      id: Date.now(),
      date: new Date().toISOString(),
      items: sale.items || [],
      customerPhone: normalizePhone(sale.customerPhone),
    };

    // 1. Update Inventory
    const isReturn = newSale.type === 'return';
    for (const item of newSale.items) {
      if (isReturn) {
        // Return: Add back to shop stock
        await productStore.updateShopStock(item.id, item.quantity);
      } else {
        // Sale: Deduct from shop, then inventory
        const product = productStore.products.find((p) => p.id === item.id);
        if (product) {
          let qty = item.quantity;
          let shop = product.shop_stock || 0;
          let inv = product.inventory_stock || 0;

          if (shop >= qty) {
            shop -= qty;
          } else {
            qty -= shop;
            shop = 0;
            inv = Math.max(0, inv - qty);
          }
          
          await productStore.updateProduct({
            ...product,
            shop_stock: shop,
            inventory_stock: inv,
          });
        }
      }
    }

    // 2. Optimistic Update (Show immediately on screen)
    set((state) => ({
      sales: [newSale, ...state.sales],
    }));

    // 3. Send ONLY this new sale to the backend
    try {
      await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSale),
      });
      console.log("✅ API: Sale saved to file");
    } catch (err) {
      console.error("❌ API Error: Failed to save sale", err);
    }

    return newSale;
  },

  // Reset all sales
  resetSales: async () => {
    try {
      set({ sales: [] });
      
      // Call the DELETE API to clear the file
      await fetch("/api/sales", { method: "DELETE" });
      
      console.log("✅ API: Sales history cleared");
    } catch (err) {
      console.error("❌ Failed to reset sales:", err.message);
    }
  },
  
  // Delete a single sale
  deleteSale: async (id) => {
    try {
      const response = await fetch(`/api/sales/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Failed to delete sale");
      
      set((state) => ({
        sales: state.sales.filter((s) => s.id !== id),
      }));
      console.log(`✅ Sale ${id} deleted`);
    } catch (err) {
      console.error("❌ Failed to delete sale:", err.message);
      throw err;
    }
  },
}));