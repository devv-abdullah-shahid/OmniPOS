import { useEffect, useState } from "react";
import { useSalesStore } from "@/store/salesStore";
import { useProductStore } from "@/store/productStore";
import { useAuthStore } from "@/store/authStore";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card"; // ✅ lowercase
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table"; // ✅ lowercase
import { Button } from "@/components/ui/Button"; // ✅ lowercase
import { Input } from "@/components/ui/Input";
import { useSettingsStore } from "@/store/settingsStore";
import { User, Shield, AlertTriangle, Settings, Edit, Plus, Trash2, Download, Upload, FileText, Palmtree, Maximize } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";

const SettingsPage = () => {
  const { settings, initialize: initializeSettings, updateSettings } = useSettingsStore();
  const [form, setForm] = useState(settings || {
    companyName: "",
    tagline: "",
    address: "",
    phone: "",
    footerText: "",
    accentColor: [212, 175, 55],
    showLogo: true,
    logoIcon: "ShoppingBag",
    pdfSize: "a4",
    pdfWidth: 210,
    pdfHeight: 297
  });
  const resetSales = useSalesStore((state) => state.resetSales);
  const { products, initialize, bulkUpdate, lowStockThreshold, setLowStockThreshold } = useProductStore(); // ✅ Supabase hooks
  const [loading, setLoading] = useState(false);
  const [localThreshold, setLocalThreshold] = useState(lowStockThreshold);
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const { user: currentUser } = useAuthStore();

  // ✅ Load all products and settings on page mount
  useEffect(() => {
    initialize();
    initializeSettings();
    setLocalThreshold(lowStockThreshold);
    fetchUsers();
  }, [initialize, initializeSettings, lowStockThreshold]);

  useEffect(() => {
    if (settings && Object.keys(settings).length > 0) {
      setForm(prev => ({ ...prev, ...settings }));
    }
  }, [settings]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      setUsers(data);
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  const handleSaveThreshold = () => {
    setLowStockThreshold(localThreshold);
    alert("✅ Low stock threshold updated!");
  };

  const handleSaveSettings = async () => {
    setLoading(true);
    const success = await updateSettings(form);
    if (success) {
      alert("✅ Settings updated successfully!");
    } else {
      alert("❌ Failed to update settings.");
    }
    setLoading(false);
  };

  const resetSettings = async () => {
    if (!window.confirm("Are you sure you want to reset all settings to default?")) return;
    const defaults = {
      companyName: "PAINT SHOP",
      tagline: "PAINT THE BEST",
      address: "KOTLI BEHRAM NEAR TOTAL PUMP KASHMIR ROAD SIALKOT",
      phone: "03016323207, 03316323207",
      footerText: "Thank you for shopping with us!",
      accentColor: [212, 175, 55],
      showLogo: true,
      logoIcon: "ShoppingBag",
      pdfSize: "a4",
      pdfWidth: 210,
      pdfHeight: 297
    };
    setForm(defaults);
    await updateSettings(defaults);
    alert("✅ Settings reset to default.");
  };

  // 🧹 Reset Sales Data
  const handleResetSales = async () => {
    const confirmReset = window.confirm(
      "⚠️ Are you sure you want to reset ALL sales data?\n\nThis will permanently delete all sales records but will NOT affect product stocks."
    );
    if (!confirmReset) return;

    setLoading(true);
    try {
      await resetSales();
      alert("✅ All sales data has been successfully reset.");
    } catch (error) {
      console.error("❌ Failed to reset sales:", error);
      alert("❌ Failed to reset sales. Please try again.");
    } finally {
      setLoading(false);
    }
  };


  const handleAddUser = () => {
    setEditingUser({ name: '', email: '', password: '', role: 'Sales' });
    setIsUserModalOpen(true);
  };

  const handleEditUser = (user) => {
    // Clear password field so we don't send back undefined or empty strings unless intended
    setEditingUser({ ...user, password: '' });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async () => {
    try {
      const isNew = !editingUser.id;
      const url = isNew ? '/api/users' : `/api/users/${editingUser.id}`;
      const method = isNew ? 'POST' : 'PUT';

      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingUser),
      });
      alert(isNew ? "User created successfully" : "User updated successfully");
      setIsUserModalOpen(false);
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Failed to save user");
    }
  };

  const handleDeleteUser = async (id) => {
    if (currentUser?.id === id) {
      alert("You cannot delete your own account.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete this user?")) return;
    try {
      await fetch(`/api/users/${id}`, {
        method: 'DELETE',
      });
      alert("User deleted successfully");
      fetchUsers();
    } catch (err) {
      console.error(err);
      alert("Failed to delete user");
    }
  };

  const handleBackup = async () => {
    try {
      const res = await fetch('/api/backup');
      if (!res.ok) throw new Error("Backup failed");
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      console.error(err);
      alert("Failed to download backup.");
    }
  };

  const handleRestore = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!window.confirm("⚠️ This will OVERWRITE all current data with the backup. Are you sure?")) {
      e.target.value = null;
      return;
    }

    const formData = new FormData();
    formData.append('backup', file);

    try {
      const res = await fetch('/api/restore', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        alert("✅ Data restored successfully! The page will now reload.");
        window.location.reload();
      } else {
        alert("❌ Restore failed: " + data.message);
      }
    } catch (err) {
      console.error(err);
      alert("❌ Restore failed.");
    }
    e.target.value = null;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      {/* 🧑‍💼 User Management */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>User Management</CardTitle>
            <p className="text-sm text-text-secondary">
              Manage system access and credentials.
            </p>
          </div>
          <Button onClick={handleAddUser} size="sm">
            <Plus className="h-4 w-4 mr-2" /> Add User
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Last Login</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium flex items-center gap-2">
                    <User size={16} /> {user.name}
                  </TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell className="flex items-center gap-2">
                    <Shield size={16} /> {user.role}
                  </TableCell>
                  <TableCell className="text-sm text-text-secondary">
                    {user.lastLogin ? new Date(user.lastLogin).toLocaleString() : 'Never'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleEditUser(user)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => handleDeleteUser(user.id)}
                      disabled={currentUser?.id === user.id}
                    >
                      <Trash2 className={`h-4 w-4 ${currentUser?.id === user.id ? 'text-gray-400' : 'text-error'}`} />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* 📄 Application & Invoice Customization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" /> Application & Invoice Customization
          </CardTitle>
          <p className="text-sm text-text-secondary">
            Customize your business identity across the dashboard and generated invoices.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Company Name (Dashboard & Invoice)</label>
                <Input 
                  value={form?.companyName || ''} 
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })} 
                  placeholder="e.g. ALIBHAI INVENTORY"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Tagline / Business Type</label>
                <Input 
                  value={form?.tagline || ''} 
                  onChange={(e) => setForm({ ...form, tagline: e.target.value })} 
                  placeholder="e.g. PAINT THE BEST"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone Numbers</label>
                <Input 
                  value={form?.phone || ''} 
                  onChange={(e) => setForm({ ...form, phone: e.target.value })} 
                  placeholder="e.g. 0300-1234567"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Dashboard Logo Icon</label>
                <Select
                  value={form?.logoIcon || 'ShoppingBag'}
                  onChange={(e) => setForm({ ...form, logoIcon: e.target.value })}
                  options={[
                    { value: 'ShoppingBag', label: 'Shopping Bag' },
                    { value: 'Package', label: 'Package' },
                    { value: 'Paintbrush', label: 'Paintbrush' },
                    { value: 'Store', label: 'Store' },
                    { value: 'Hammer', label: 'Hammer' },
                    { value: 'Palmtree', label: 'Palmtree' },
                  ]}
                />
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Business Address</label>
                <textarea 
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  value={form?.address || ''} 
                  onChange={(e) => setForm({ ...form, address: e.target.value })} 
                  placeholder="Enter full business address"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Footer Note</label>
                <Input 
                  value={form?.footerText || ''} 
                  onChange={(e) => setForm({ ...form, footerText: e.target.value })} 
                  placeholder="e.g. Thank you for your business!"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Accent Color (RGB)</label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="e.g. 212, 175, 55"
                      value={Array.isArray(form?.accentColor) ? form.accentColor.join(', ') : (form?.accentColor || '')}
                      onChange={(e) => {
                        const val = e.target.value.split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
                        if (val.length === 3) setForm({ ...form, accentColor: val });
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 pt-2">
                 <div className="flex items-center space-x-2">
                    <input 
                      type="checkbox" 
                      id="showLogo"
                      checked={form?.showLogo}
                      onChange={(e) => setForm({ ...form, showLogo: e.target.checked })}
                      className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <label htmlFor="showLogo" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                      Show Logo in Invoice
                    </label>
                 </div>
              </div>
            </div>
          </div>
          
          <div className="pt-4 border-t border-border flex justify-between items-center">
            <div className="flex gap-4 items-center">
              <Button variant="ghost" className="text-error hover:bg-error/10" onClick={resetSettings} disabled={loading}>
                Reset to Default
              </Button>
              <p className="text-xs text-text-secondary italic">
                Changes will apply globally across the dashboard and future invoices.
              </p>
            </div>
            <Button onClick={handleSaveSettings} disabled={loading}>
              {loading ? "Saving..." : "Save All Customization"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 📏 PDF Invoice Dimensions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Maximize className="h-5 w-5 text-primary" /> PDF Invoice Dimensions
          </CardTitle>
          <p className="text-sm text-text-secondary">
            Set the paper size for your generated invoices (A4, A5, Thermal, or Custom).
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Page Size Preset</label>
                <Select
                  value={form?.pdfSize || 'a4'}
                  onChange={(e) => {
                    const size = e.target.value;
                    let width = 210, height = 297;
                    if (size === 'a5') { width = 148; height = 210; }
                    else if (size === 'thermal') { width = 80; height = 200; }
                    else if (size === 'custom') { width = form.pdfWidth; height = form.pdfHeight; }
                    
                    setForm({ ...form, pdfSize: size, pdfWidth: width, pdfHeight: height });
                  }}
                  options={[
                    { value: 'a4', label: 'A4 (210 x 297 mm) - Standard' },
                    { value: 'a5', label: 'A5 (148 x 210 mm) - Small' },
                    { value: 'thermal', label: 'Thermal (80mm x Variable)' },
                    { value: 'custom', label: 'Custom Dimensions' },
                  ]}
                />
              </div>
            </div>
            
            {form?.pdfSize === 'custom' && (
              <div className="grid grid-cols-2 gap-4 border-l pl-6 border-border">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Width (mm)</label>
                  <Input 
                    type="number"
                    value={form?.pdfWidth || ''} 
                    onChange={(e) => setForm({ ...form, pdfWidth: parseInt(e.target.value) || 0 })} 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Height (mm)</label>
                  <Input 
                    type="number"
                    value={form?.pdfHeight || ''} 
                    onChange={(e) => setForm({ ...form, pdfHeight: parseInt(e.target.value) || 0 })} 
                  />
                </div>
              </div>
            )}

            {form?.pdfSize === 'thermal' && (
               <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-md border border-blue-100 dark:border-blue-800">
                 <p className="text-xs text-blue-700 dark:text-blue-300">
                   <strong>Note:</strong> Thermal mode fits the content to 80mm width. Height will expand based on the items.
                 </p>
               </div>
            )}
          </div>
          
          <div className="pt-4 border-t border-border flex justify-end">
            <Button onClick={handleSaveSettings} disabled={loading}>
              {loading ? "Saving..." : "Save PDF Dimensions"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ⚙️ System Settings */}
      <Card>
        <CardHeader>
          <CardTitle>System Settings</CardTitle>
          <p className="text-sm text-text-secondary">
            Configure global application settings.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <h3 className="font-semibold flex items-center gap-2"><Settings size={16} /> Low Stock Alert Threshold</h3>
              <p className="text-sm text-text-secondary">
                Products with total stock below this value will be flagged in dashboards.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input 
                type="number" 
                value={localThreshold} 
                onChange={(e) => setLocalThreshold(e.target.value)} 
                className="w-24"
              />
              <Button onClick={handleSaveThreshold}>Save</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 🗑️ Reset Sales Section */}
      <Card>
        <CardHeader>
          <CardTitle>Data Management</CardTitle>
          <p className="text-sm text-text-secondary">
            Perform irreversible actions on your store's data.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-error/50 bg-error/10 rounded-lg">
            <div>
              <h3 className="font-semibold text-error">Reset All Sales Data</h3>
              <p className="text-sm text-text-secondary">
                This will permanently delete all sales records, history, and
                totals. This action does not affect stock levels and cannot be
                undone.
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={handleResetSales}
              disabled={loading}
            >
              <AlertTriangle className="mr-2 h-4 w-4" />
              {loading ? "Resetting..." : "Reset Sales"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 💾 Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle>Backup & Restore</CardTitle>
          <p className="text-sm text-text-secondary">
            Download a backup of your data to keep it safe.
          </p>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between p-4 border border-border rounded-lg">
            <div>
              <h3 className="font-semibold flex items-center gap-2">
                <Download size={16} /> Backup Data
              </h3>
              <p className="text-sm text-text-secondary">
                Download all data files (products, sales, users, etc.) as a ZIP archive.
              </p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleBackup} variant="outline">
                <Download className="mr-2 h-4 w-4" /> Backup
              </Button>
              <div className="relative">
                <input
                  type="file"
                  accept=".zip"
                  onChange={handleRestore}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  title="Upload Backup ZIP"
                />
                <Button>
                  <Upload className="mr-2 h-4 w-4" /> Restore
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>


      {/* Edit User Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        title={editingUser?.id ? "Edit User" : "Add User"}
      >
        <div className="space-y-4 pt-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input
              value={editingUser?.name || ''}
              onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Email (Username)</label>
            <Input
              value={editingUser?.email || ''}
              onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Password</label>
            <Input
              value={editingUser?.password || ''}
              onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Role</label>
            <Select
              value={editingUser?.role || 'Sales'}
              onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
            >
              <option value="Admin">Admin</option>
              <option value="Sales">Sales</option>
              <option value="Stock Manager">Stock Manager</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setIsUserModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSaveUser}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SettingsPage;
