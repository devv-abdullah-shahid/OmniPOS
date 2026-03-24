import { useSalesStore } from '@/store/salesStore';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { DollarSign, ShoppingCart } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';

const SalesDashboard = () => {
  const allSales = useSalesStore((state) => state.sales);
  const currentUser = useAuthStore((state) => state.user);

  const mySales = allSales.filter(sale => sale.salesperson === currentUser.name);

  const myTotalRevenue = mySales.reduce((acc, sale) => acc + sale.total, 0);
  const myTotalProfit = mySales.reduce((acc, sale) => acc + sale.profit, 0);
  const myTotalSales = mySales.length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">My Sales Dashboard</h1>
      
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(myTotalRevenue)}</div>
            <p className="text-xs text-text-secondary">From my {myTotalSales} sales</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Total Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(myTotalProfit)}</div>
            <p className="text-xs text-text-secondary">Total profit I generated</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">My Total Sales</CardTitle>
            <ShoppingCart className="h-4 w-4 text-text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+{myTotalSales}</div>
            <p className="text-xs text-text-secondary">Transactions I've made</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>My Recent Sales</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Items</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mySales.slice(0, 10).map(sale => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">{sale.id}</TableCell>
                  <TableCell>{formatDate(sale.date)}</TableCell>
                  <TableCell>{sale.items.length}</TableCell>
                  <TableCell className="text-right">{formatCurrency(sale.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default SalesDashboard;
