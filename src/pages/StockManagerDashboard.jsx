import { useProductStore } from '@/store/productStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Package, AlertTriangle, Boxes } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

const StockManagerDashboard = () => {
  const { products, lowStockThreshold } = useProductStore();

  const totalProducts = products.length;
  const totalStock = products.reduce((acc, p) => acc + (p.shop_stock || 0) + (p.inventory_stock || 0), 0);
  
  const lowStockProducts = products.filter(p => 
    ((p.shop_stock || 0) + (p.inventory_stock || 0)) < lowStockThreshold
  );

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Stock Dashboard</h1>
      
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Boxes className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
            <p className="text-xs text-text-secondary">Different product SKUs</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock Units</CardTitle>
            <Package className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalStock.toLocaleString()}</div>
            <p className="text-xs text-text-secondary">Across all products</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Alerts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockProducts.length} items</div>
            <p className="text-xs text-text-secondary">Items with less than {lowStockThreshold} units</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <div>
            <CardTitle>Low Stock Items</CardTitle>
            <p className="text-sm text-text-secondary mt-1">These items need to be restocked soon.</p>
          </div>
          <Button asChild>
            <Link to="/products">Manage Products</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Paint No.</TableHead>
                <TableHead className="text-right">Stock Left</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lowStockProducts.map(p => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.product_name}</TableCell>
                  <TableCell>{p.category}</TableCell>
                  <TableCell>{p.paint_number}</TableCell>
                  <TableCell className="text-right text-error font-bold">
                    {(p.shop_stock || 0) + (p.inventory_stock || 0)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default StockManagerDashboard;
