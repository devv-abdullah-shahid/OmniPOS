import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

import { useLayoutStore } from '@/store/layoutStore';
import { cn } from '@/lib/utils';

const DashboardLayout = () => {
  const { isSidebarOpen, setSidebarOpen } = useLayoutStore();

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-background p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
