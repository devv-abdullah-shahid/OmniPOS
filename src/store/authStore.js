import { create } from 'zustand';

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('user')) || JSON.parse(sessionStorage.getItem('user')) || null,
  isAuthenticated: !!localStorage.getItem('user') || !!sessionStorage.getItem('user'),

  login: async (email, password, remember = false) => {
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await res.json();
      
      if (data.success) {
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem('user', JSON.stringify(data.user));
        set({ user: data.user, isAuthenticated: true });
        return { success: true };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Server connection failed' };
    }
  },

  logout: () => {
    localStorage.removeItem('user');
    sessionStorage.removeItem('user');
    set({ user: null, isAuthenticated: false });
  },

  // Helper to check if current user has specific role
  hasRole: (allowedRoles) => {
    const user = get().user;
    return user && allowedRoles.includes(user.role);
  },
}));