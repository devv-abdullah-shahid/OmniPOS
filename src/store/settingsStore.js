import { create } from 'zustand';

export const useSettingsStore = create((set, get) => ({
  settings: {
    companyName: "PAINT SHOP",
    tagline: "PAINT THE BEST",
    address: "KOTLI BEHRAM NEAR TOTAL PUMP KASHMIR ROAD SIALKOT",
    phone: "03016323207, 03316323207",
    footerText: "Thank you for shopping with us!",
    accentColor: [212, 175, 55],
    showLogo: true,
    logoIcon: "ShoppingBag",
    pdfSize: "a4", // a4, a5, thermal, custom
    pdfWidth: 210,
    pdfHeight: 297
  },
  
  initialize: async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        set({ settings: data });
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    }
  },
  
  updateSettings: async (newSettings) => {
    const updatedSettings = { ...get().settings, ...newSettings };
    
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings),
      });
      
      if (res.ok) {
        set({ settings: updatedSettings });
        return true;
      }
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
    return false;
  }
}));
