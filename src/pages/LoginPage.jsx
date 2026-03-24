import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { User, Lock, ShoppingBag, Package, Paintbrush, Store, Hammer, Palmtree } from 'lucide-react';
import { useSettingsStore } from '@/store/settingsStore';

const iconMap = {
  ShoppingBag,
  Package,
  Paintbrush,
  Store,
  Hammer,
  Palmtree,
};

const LoginPage = () => {
  const { settings, initialize: initializeSettings } = useSettingsStore();
  const [users, setUsers] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  useEffect(() => {
    const loadData = async () => {
      try {
        await initializeSettings();
        const res = await fetch('/api/users');
        const data = await res.json();
        setUsers(data);
        if (data.length > 0) {
          setSelectedEmail(data[0].email);
        }
      } catch (error) {
        console.error("Failed to fetch data", error);
      }
    };
    loadData();
  }, [initializeSettings]);

  const LogoIcon = iconMap[settings?.logoIcon] || ShoppingBag;

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!selectedEmail) return alert("Please select a user");
    
    setLoading(true);
    const result = await login(selectedEmail, password, rememberMe);
    setLoading(false);
    
    if (result.success) {
      navigate('/');
    } else {
      alert(result.message);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-100 to-blue-100 dark:from-slate-950 dark:to-slate-900 p-4">
      <Card className="w-full max-w-md shadow-2xl border-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm">
        <CardHeader className="space-y-4 text-center pb-8 pt-6">
          <div className="mx-auto h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center shadow-inner">
             <LogoIcon className="h-10 w-10 text-primary" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {settings?.companyName || 'Smart POS'}
            </CardTitle>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {settings?.tagline || 'Select your account to continue'}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">
                User Account
              </label>
              <div className="relative">
                <Select
                  value={selectedEmail}
                  onChange={(e) => setSelectedEmail(e.target.value)}
                  className="pl-10 w-full"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.email}>
                      {u.name} — {u.role}
                    </option>
                  ))}
                </Select>
                <User className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">
                Password
              </label>
              <div className="relative">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  placeholder="Enter your password"
                />
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <label
                  htmlFor="remember"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                >
                  Remember me
                </label>
              </div>
              <a
                href="#"
                className="text-sm text-blue-600 hover:underline"
                onClick={(e) => { e.preventDefault(); alert("Please contact your administrator to reset your password."); }}
              >
                Forgot Password?
              </a>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginPage;