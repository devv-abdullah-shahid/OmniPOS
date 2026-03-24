import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  History,
  Settings,
  BarChart2,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Truck,
  ShoppingBag,
  Paintbrush,
  Store,
  Hammer,
  Palmtree,
} from 'lucide-react';
import { useSettingsStore } from '@/store/settingsStore';

const iconMap = {
  ShoppingBag,
  Package,
  Paintbrush,
  Store,
  Hammer,
  Palmtree,
};

const adminNav = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'POS', href: '/pos', icon: ShoppingCart },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Sales History', href: '/history', icon: History },
  { name: 'Suppliers', href: '/suppliers', icon: Truck },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const salesNav = [
  { name: 'Dashboard', href: '/sales', icon: BarChart2 },
  { name: 'POS', href: '/pos', icon: ShoppingCart },
  { name: 'Sales History', href: '/history', icon: History },
];

const stockManagerNav = [
  { name: 'Dashboard', href: '/stock', icon: Boxes },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Suppliers', href: '/suppliers', icon: Truck },
];

import { useLayoutStore } from '@/store/layoutStore';

const Sidebar = () => {
  const { user } = useAuthStore();
  const { isSidebarOpen, setSidebarOpen } = useLayoutStore();
  const { settings } = useSettingsStore();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const LogoIcon = iconMap[settings?.logoIcon] || ShoppingBag;

  const getNavLinks = () => {
    switch (user?.role) {
      case 'Admin':
        return adminNav;
      case 'Sales':
        return salesNav;
      case 'Stock Manager':
        return stockManagerNav;
      default:
        return [];
    }
  };

  const navLinks = getNavLinks();

  return (
    <aside
      className={cn(
        "bg-card flex-shrink-0 border-r border-border flex flex-col transition-all duration-300 z-50",
        "fixed inset-y-0 left-0 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        isCollapsed ? "lg:w-20" : "w-64"
      )}
    >
      <div className="h-16 lg:h-20 flex items-center justify-between lg:justify-center px-4 border-b border-border relative">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="h-10 w-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
             <LogoIcon className="h-6 w-6 text-primary" />
          </div>
          <h1 className={cn("text-lg lg:text-xl font-bold text-foreground whitespace-nowrap transition-opacity duration-300", isCollapsed ? "lg:opacity-0 lg:w-0" : "opacity-100")}>
            {settings?.companyName || 'Smart POS'}
          </h1>
        </div>
        
        {/* Close Button Mobile */}
        <button 
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 rounded-md hover:bg-muted transition-colors text-muted-foreground"
        >
          <ChevronLeft size={20} />
        </button>
      </div>

      {/* Collapse Toggle Desktop */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="hidden lg:flex absolute -right-3 top-9 z-50 bg-card border border-border rounded-full p-1 shadow-md hover:bg-muted transition-colors text-muted-foreground"
      >
        {isCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>

      <nav className="flex-1 px-3 py-6 overflow-y-auto overflow-x-hidden">
        <ul onClick={() => { if (window.innerWidth < 1024) setSidebarOpen(false); }}>
          {navLinks.map((link) => (
            <li key={link.name}>
              <NavLink
                to={link.href}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-3 my-1 rounded-lg text-muted-foreground transition-all duration-200',
                    isActive
                      ? 'bg-primary/10 text-primary font-semibold'
                      : 'hover:bg-muted hover:text-foreground',
                    isCollapsed && 'lg:justify-center'
                  )
                }
                title={isCollapsed ? link.name : undefined}
              >
                <link.icon size={20} className="flex-shrink-0" />
                <span className={cn("whitespace-nowrap transition-all duration-300 overflow-hidden", isCollapsed ? "lg:w-0 lg:opacity-0" : "w-auto opacity-100")}>
                  {link.name}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
