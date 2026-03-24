import { useEffect, useState } from 'react';
import { useSupplierStore } from '@/store/supplierStore';
import { useProductStore } from '@/store/productStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Plus, Edit, Trash2, Truck, FileText, CheckCircle, Package, Search } from 'lucide-react';
import { formatDate, formatCurrency } from '@/lib/utils';

const SuppliersPage = () => {
  const { suppliers, purchaseOrders, initialize, addSupplier, updateSupplier, deleteSupplier, createPO, receivePO } = useSupplierStore();
  const { products, updateProduct } = useProductStore();
  
  const [activeTab, setActiveTab] = useState('suppliers');
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [isPOModalOpen, setIsPOModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [poForm, setPoForm] = useState({ supplierId: '', items: [] });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    initialize();
  }, [initialize]);

  const handleSaveSupplier = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const supplierData = Object.fromEntries(formData);
    
    if (editingSupplier) {
      await updateSupplier(editingSupplier.id, supplierData);
    } else {
      await addSupplier(supplierData);
    }
    setIsSupplierModalOpen(false);
    setEditingSupplier(null);
  };

  const handleCreatePO = async () => {
    if (!poForm.supplierId || poForm.items.length === 0) {
      alert("Please select a supplier and add at least one item.");
      return;
    }
    
    const supplier = suppliers.find(s => s.id === parseInt(poForm.supplierId));
    const total = poForm.items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    
    await createPO({
      ...poForm,
      supplierName: supplier?.name,
      total,
    });
    
    setIsPOModalOpen(false);
    setPoForm({ supplierId: '', items: [] });
  };

  const addItemToPO = (productId) => {
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) return;
    
    if (poForm.items.find(item => item.id === product.id)) return;
    
    setPoForm({
      ...poForm,
      items: [...poForm.items, { id: product.id, name: product.product_name, quantity: 1, price: product.actual_price || 0 }]
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Procurement & Suppliers</h1>
        <div className="flex gap-2">
          {activeTab === 'suppliers' ? (
            <Button onClick={() => { setEditingSupplier(null); setIsSupplierModalOpen(true); }}>
              <Plus className="h-4 w-4 mr-2" /> Add Supplier
            </Button>
          ) : (
            <Button onClick={() => setIsPOModalOpen(true)}>
              <FileText className="h-4 w-4 mr-2" /> Create Purchase Order
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab('suppliers')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'suppliers' ? 'border-b-2 border-primary text-primary' : 'text-text-secondary hover:text-foreground'}`}
        >
          Suppliers
        </button>
        <button
          onClick={() => setActiveTab('purchase-orders')}
          className={`px-4 py-2 font-medium transition-colors ${activeTab === 'purchase-orders' ? 'border-b-2 border-primary text-primary' : 'text-text-secondary hover:text-foreground'}`}
        >
          Purchase Orders
        </button>
      </div>

      {activeTab === 'suppliers' ? (
        <Card>
          <CardHeader>
            <CardTitle>All Suppliers</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact Person</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Main Brand</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-text-secondary">
                      No suppliers found. Add your first supplier to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  suppliers.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{s.contactPerson}</TableCell>
                      <TableCell>{s.phone}</TableCell>
                      <TableCell>{s.email}</TableCell>
                      <TableCell>{s.brand}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => { setEditingSupplier(s); setIsSupplierModalOpen(true); }}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => { if (window.confirm("Delete this supplier?")) deleteSupplier(s.id); }}>
                          <Trash2 className="h-4 w-4 text-error" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Purchase Order History</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Total Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-text-secondary">
                      No purchase orders yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  [...purchaseOrders].reverse().map((po) => (
                    <TableRow key={po.id}>
                      <TableCell>{formatDate(po.createdAt)}</TableCell>
                      <TableCell>{po.supplierName}</TableCell>
                      <TableCell>{po.items.length} items</TableCell>
                      <TableCell>{formatCurrency(po.total)}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${po.status === 'Received' ? 'bg-success/10 text-success' : 'bg-yellow-500/10 text-yellow-600'}`}>
                          {po.status}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        {po.status === 'Pending' && (
                          <Button size="sm" onClick={() => { if (window.confirm("Receive this order? This will update your inventory stocks.")) receivePO(po.id); }}>
                            <CheckCircle className="h-4 w-4 mr-1" /> Receive Stock
                          </Button>
                        )}
                        {po.status === 'Received' && (
                          <span className="text-xs text-text-secondary">Received {formatDate(po.receivedAt)}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Supplier Modal */}
      <Modal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        title={editingSupplier ? "Edit Supplier" : "Add New Supplier"}
      >
        <form onSubmit={handleSaveSupplier} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Company Name</label>
              <Input name="name" defaultValue={editingSupplier?.name} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Main Brand</label>
              <Input name="brand" defaultValue={editingSupplier?.brand} required />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Contact Person</label>
              <Input name="contactPerson" defaultValue={editingSupplier?.contactPerson} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Phone Number</label>
              <Input name="phone" defaultValue={editingSupplier?.phone} />
            </div>
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Email Address</label>
              <Input name="email" type="email" defaultValue={editingSupplier?.email} />
            </div>
            <div className="col-span-2 space-y-2">
              <label className="text-sm font-medium">Address</label>
              <Input name="address" defaultValue={editingSupplier?.address} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="ghost" onClick={() => setIsSupplierModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

      {/* Purchase Order Modal */}
      <Modal
        isOpen={isPOModalOpen}
        onClose={() => setIsPOModalOpen(false)}
        title="Create Purchase Order"
      >
        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Select Supplier</label>
            <Select 
              value={poForm.supplierId} 
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
            >
              <option value="">Choose a supplier...</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name} ({s.brand})</option>)}
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">Add Products</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-text-secondary" />
                <Input 
                  placeholder="Search products..." 
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <div className="absolute z-10 w-full mt-1 bg-card border border-border rounded-md shadow-lg max-h-48 overflow-y-auto">
                    {products
                      .filter(p => p.product_name.toLowerCase().includes(searchTerm.toLowerCase()) || p.paint_number.toLowerCase().includes(searchTerm.toLowerCase()))
                      .slice(0, 10)
                      .map(p => (
                        <button
                          key={p.id}
                          className="w-full text-left px-4 py-2 hover:bg-muted text-sm"
                          onClick={() => { addItemToPO(p.id); setSearchTerm(''); }}
                        >
                          {p.paint_number} - {p.product_name}
                        </button>
                      ))
                    }
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="border border-border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Product</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {poForm.items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-4 text-xs text-text-secondary">No items added</TableCell>
                  </TableRow>
                ) : (
                  poForm.items.map((item, idx) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-sm">{item.name}</TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          className="w-20 h-8"
                          value={item.quantity}
                          onChange={(e) => {
                            const newItems = [...poForm.items];
                            newItems[idx].quantity = parseInt(e.target.value) || 0;
                            setPoForm({ ...poForm, items: newItems });
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Input 
                          type="number" 
                          className="w-24 h-8"
                          value={item.price}
                          onChange={(e) => {
                            const newItems = [...poForm.items];
                            newItems[idx].price = parseFloat(e.target.value) || 0;
                            setPoForm({ ...poForm, items: newItems });
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <button onClick={() => setPoForm({ ...poForm, items: poForm.items.filter(i => i.id !== item.id) })}>
                          <Trash2 className="h-4 w-4 text-error" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between items-center bg-muted/30 p-4 rounded-lg">
            <span className="font-semibold">Estimated Total Cost:</span>
            <span className="text-xl font-bold text-primary">
              {formatCurrency(poForm.items.reduce((sum, item) => sum + (item.quantity * item.price), 0))}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setIsPOModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreatePO} disabled={poForm.items.length === 0}>Generate Order</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SuppliersPage;
