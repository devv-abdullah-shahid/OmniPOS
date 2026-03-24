import React, { useEffect, useState, useMemo } from 'react';
import { useCustomerStore } from '@/store/customerStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Search, User, Phone, Calendar, DollarSign, Edit, X } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';

const CustomersPage = () => {
  const { customers, initialize, updateCustomer } = useCustomerStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(c => 
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.phone.includes(searchTerm)
    );
  }, [customers, searchTerm]);

  const handleEdit = (customer) => {
    setEditingCustomer({ ...customer });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (editingCustomer) {
      await updateCustomer(editingCustomer.id, {
        name: editingCustomer.name,
        phone: editingCustomer.phone,
        tier: editingCustomer.tier || 'Retail',
        discount_rate: parseInt(editingCustomer.discount_rate) || 0
      });
      setIsModalOpen(false);
      setEditingCustomer(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Customer Management</h1>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            placeholder="Search by name or phone..."
            className="pl-10 pr-10"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{customers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Revenue (CRM)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(customers.reduce((acc, c) => acc + (c.totalSpent || 0), 0))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead className="text-right">Disc %</TableHead>
                <TableHead className="text-right">Total Spent</TableHead>
                <TableHead className="text-center">Visits</TableHead>
                <TableHead>Last Visit</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="font-medium flex items-center gap-2">
                    <User size={16} className="text-gray-400" /> {customer.name}
                  </TableCell>
                  <TableCell>{customer.phone}</TableCell>
                  <TableCell>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${customer.tier === 'Contractor' ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-600'}`}>
                      {customer.tier || 'Retail'}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{customer.discount_rate || 0}%</TableCell>
                  <TableCell className="text-right font-bold text-green-600">
                    {formatCurrency(customer.totalSpent || 0)}
                  </TableCell>
                  <TableCell className="text-center">{customer.visitCount || 0}</TableCell>
                  <TableCell className="text-sm text-gray-500">
                    {customer.lastVisit ? formatDate(customer.lastVisit) : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(customer)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Edit Customer">
        <div className="space-y-4 pt-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input value={editingCustomer?.name || ''} onChange={(e) => setEditingCustomer({...editingCustomer, name: e.target.value})} />
          </div>
          <div>
            <label className="text-sm font-medium">Phone</label>
            <Input value={editingCustomer?.phone || ''} onChange={(e) => setEditingCustomer({...editingCustomer, phone: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Tier</label>
              <select 
                className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm"
                value={editingCustomer?.tier || 'Retail'}
                onChange={(e) => setEditingCustomer({...editingCustomer, tier: e.target.value})}
              >
                <option value="Retail">Retail</option>
                <option value="Contractor">Contractor</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Default Discount %</label>
              <Input 
                type="number"
                value={editingCustomer?.discount_rate || 0} 
                onChange={(e) => setEditingCustomer({...editingCustomer, discount_rate: parseInt(e.target.value) || 0})} 
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CustomersPage;