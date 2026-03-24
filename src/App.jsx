import React, { useEffect, useState } from 'react'; // Added useEffect
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { useProductStore } from './store/productStore'; // Import the product store (ensure path is correct)
import { useSettingsStore } from './store/settingsStore';

import LoginPage from './pages/LoginPage';
import DashboardLayout from './components/layout/DashboardLayout';
import AdminDashboard from './pages/AdminDashboard';
import SalesDashboard from './pages/SalesDashboard';
import StockManagerDashboard from './pages/StockManagerDashboard';
import PosPage from './pages/PosPage';
import ProductsPage from './pages/ProductsPage';
import SalesHistoryPage from './pages/SalesHistoryPage';
import SettingsPage from './pages/SettingsPage';
import CustomersPage from './pages/CustomersPage';
import ExpensesPage from './pages/ExpensesPage';
import SuppliersPage from './pages/SuppliersPage';
import { AlertTriangle, X } from 'lucide-react';

const ProtectedRoute = ({ children, roles }) => {
  const { user } = useAuthStore();
  if (!user) {
    return <Navigate to="/login" />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" />;
  }
  return children;
};

const App = () => {
  const { user } = useAuthStore();
  const { initialize: initializeProducts, products, lowStockThreshold } = useProductStore();
  const { settings, initialize: initializeSettings } = useSettingsStore();
  const [showLowStockToast, setShowLowStockToast] = useState(false);
  const [lowStockCount, setLowStockCount] = useState(0);

  // Load products and settings when the app starts
  useEffect(() => {
    initializeProducts();
    initializeSettings();
  }, [initializeProducts, initializeSettings]);

  // Update dynamic document title
  useEffect(() => {
    if (settings?.companyName) {
      document.title = `${settings.companyName} | Smart Inventory`;
    } else {
      document.title = "Smart Inventory POS";
    }
  }, [settings?.companyName]);

  // Check for low stock on login or product load
  useEffect(() => {
    if (user && products.length > 0) {
      const count = products.filter(p => {
        const totalStock = (p.shop_stock || 0) + (p.inventory_stock || 0);
        const threshold = p.min_stock !== undefined ? p.min_stock : lowStockThreshold;
        return totalStock < threshold;
      }).length;

      if (count > 0) {
        setLowStockCount(count);
        setShowLowStockToast(true);
      }
    }
  }, [user, products, lowStockThreshold]);

  const getHomeRoute = () => {
    if (!user) return "/login";
    switch (user.role) {
      case 'Admin':
        return '/admin';
      case 'Sales':
        return '/sales';
      case 'Stock Manager':
        return '/stock';
      default:
        return '/login';
    }
  };

  return (
    <Router>
      {/* Global Low Stock Toast */}
      {showLowStockToast && (
        <div className="fixed top-24 right-4 z-50 bg-card/95 backdrop-blur-md border border-border shadow-2xl rounded-xl p-4 flex items-start gap-4 max-w-sm animate-in fade-in slide-in-from-right-4 duration-300">
          <div className="bg-yellow-500/10 p-2 rounded-full">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-foreground">Low Stock Alert</h3>
            <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
              {lowStockCount} items are running below their minimum stock threshold.
            </p>
          </div>
          <button 
            onClick={() => setShowLowStockToast(false)}
            className="text-muted-foreground hover:text-foreground p-1 hover:bg-muted rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to={getHomeRoute()} replace />} />
          <Route path="admin" element={<ProtectedRoute roles={['Admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="sales" element={<ProtectedRoute roles={['Sales']}><SalesDashboard /></ProtectedRoute>} />
          <Route path="stock" element={<ProtectedRoute roles={['Stock Manager']}><StockManagerDashboard /></ProtectedRoute>} />
          <Route path="pos" element={<ProtectedRoute roles={['Admin', 'Sales']}><PosPage /></ProtectedRoute>} />
          <Route path="products" element={<ProtectedRoute roles={['Admin', 'Stock Manager']}><ProductsPage /></ProtectedRoute>} />
          <Route path="history" element={<ProtectedRoute roles={['Admin', 'Sales']}><SalesHistoryPage /></ProtectedRoute>} />
          <Route path="settings" element={<ProtectedRoute roles={['Admin']}><SettingsPage /></ProtectedRoute>} />
          <Route path="customers" element={<ProtectedRoute roles={['Admin', 'Sales']}><CustomersPage /></ProtectedRoute>} />
          <Route path="expenses" element={<ProtectedRoute roles={['Admin']}><ExpensesPage /></ProtectedRoute>} />
          <Route path="suppliers" element={<ProtectedRoute roles={['Admin', 'Stock Manager']}><SuppliersPage /></ProtectedRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
};

export default App;