import { useState, useEffect, useMemo } from 'react';
import { useSalesStore } from '@/store/salesStore';
import { Card } from '@/components/ui/Card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Download, Search, FileX, Printer, X, Trash2 } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import { useSettingsStore } from '@/store/settingsStore';

const SalesHistoryPage = () => {
  const { sales: rawSales, initialize, deleteSale } = useSalesStore();
  const { settings, initialize: initializeSettings } = useSettingsStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);

  // Normalize sales data (ensure items is an array)
  const sales = useMemo(() => {
    return rawSales.map((sale) => {
      let items = [];
      try {
        items = typeof sale.items === 'string'
          ? JSON.parse(sale.items || '[]')
          : Array.isArray(sale.items)
          ? sale.items
          : [];
      } catch (e) {
        console.error("Failed to parse sale items:", e);
      }
      return { ...sale, items };
    });
  }, [rawSales]);

  // Fetch sales on mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([initialize(), initializeSettings()]);
      setLoading(false);
    };
    loadData();
  }, [initialize, initializeSettings]);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this sale record? This action cannot be undone.")) return;
    try {
      await deleteSale(id);
      alert("✅ Sale deleted successfully.");
    } catch (err) {
      alert("❌ Failed to delete sale.");
    }
  };

  // Filter sales
  const filteredSales = useMemo(
    () =>
      sales.filter(
        (sale) => {
          const matchesSearch =
            String(sale.id).toLowerCase().includes(searchTerm.toLowerCase()) ||
            sale.salesperson?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            formatDate(sale.date).toLowerCase().includes(searchTerm.toLowerCase());

          if (!matchesSearch) return false;

          const saleDate = new Date(sale.date);
          if (startDate && saleDate < new Date(startDate)) return false;
          if (endDate) {
            const end = new Date(endDate);
            end.setDate(end.getDate() + 1); // Include the end date
            if (saleDate >= end) return false;
          }

          return true;
        }
      ),
    [sales, searchTerm, startDate, endDate]
  );

  // Calculate total amount for filtered sales
  const totalFilteredAmount = useMemo(() => {
    return filteredSales.reduce((sum, sale) => sum + (Number(sale.total) || 0), 0);
  }, [filteredSales]);

  // Prepare chart data
  const chartData = useMemo(() => {
    const dataMap = {};
    
    // Sort filtered sales by date ascending
    const sorted = [...filteredSales].sort((a, b) => new Date(a.date) - new Date(b.date));

    sorted.forEach((sale) => {
      const dateKey = new Date(sale.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (!dataMap[dateKey]) {
        dataMap[dateKey] = { name: dateKey, revenue: 0, profit: 0 };
      }
      dataMap[dateKey].revenue += Number(sale.total) || 0;
      dataMap[dateKey].profit += Number(sale.profit) || 0;
    });

    return Object.values(dataMap);
  }, [filteredSales]);

  // Export CSV
  const exportToCSV = () => {
    if (!filteredSales.length) return alert('No sales to export!');
    const headers = ['Sale ID', 'Date', 'Salesperson', 'Product Name', 'Quantity', 'Price', 'Total Sale'];
    const rows = filteredSales.flatMap((sale) =>
      (sale.items || []).map((item) =>
        [
          sale.id,
          new Date(sale.date).toLocaleString(),
          sale.salesperson,
          item.product_name,
          item.quantity,
          item.sales_price,
          sale.total,
        ].join(',')
      )
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.href = encodedUri;
    link.download = 'sales_history.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Generate PDF invoice (Reprint)
  const generateInvoice = (sale) => {
    try {
      const invoice = settings;
      const isReturn = sale.type === 'return';
      const accentColor = invoice?.accentColor || [212, 175, 55];
      
      // Calculate dynamic dimensions
      let pdfWidth = invoice.pdfWidth || 210;
      let pdfHeight = invoice.pdfHeight || 297;
      
      if (invoice.pdfSize === 'thermal') {
        pdfWidth = 80;
        pdfHeight = 110 + (sale.items?.length || 0) * 8;
      }

      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: [pdfWidth, pdfHeight]
      });

      const width = doc.internal.pageSize.getWidth();
      const height = doc.internal.pageSize.getHeight();
      const isSmall = width < 100;
      const margin = isSmall ? 5 : 15;
      const drawSeparator = (y) => {
        doc.setLineWidth(0.1);
        doc.setDrawColor(150, 150, 150);
        doc.setLineDashPattern([1, 1], 0);
        doc.line(margin, y, width - margin, y);
        doc.setLineDashPattern([], 0); // Reset
      };

      // 🎨 1. Header (Accent Bar for A4, Centered Text for Thermal)
      if (!isSmall) {
        doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.rect(0, 0, width, 15, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(18);
        doc.text(invoice?.companyName || 'PAINT SHOP', margin, 10);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.text(isReturn ? 'REPRINT | RETURN SLIP' : 'TAX INVOICE', width - margin, 10, { align: 'right' });
      } else {
        // Thermal Specific Header
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(14);
        doc.text(invoice?.companyName || 'PAINT SHOP', width / 2, 10, { align: 'center' });
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        drawSeparator(14);
        doc.text(isReturn ? '*** RETURN SLIP ***' : '*** SALE RECEIPT ***', width / 2, 18, { align: 'center' });
      }

      // 🏢 2. Sub-Header (Tagline, Address, Phone)
      doc.setTextColor(0, 0, 0);
      let currentY = isSmall ? 25 : 30;
      
      if (!isSmall) {
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(invoice?.companyName || 'PAINT SHOP', margin, currentY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        currentY += 6;
        doc.text(invoice?.tagline || 'PAINT THE BEST', margin, currentY);
        currentY += 5;
        doc.text(invoice?.address || '', margin, currentY);
        currentY += 5;
        doc.text(`Phone: ${invoice?.phone || ''}`, margin, currentY);
      } else {
        // Thermal Sub-Header (Centered)
        doc.setFontSize(8);
        doc.setTextColor(80, 80, 80);
        doc.text(invoice?.tagline || 'PAINT THE BEST', width / 2, currentY, { align: 'center' });
        currentY += 4;
        doc.setFontSize(7);
        const splitAddress = doc.splitTextToSize(invoice?.address || '', width - 10);
        doc.text(splitAddress, width / 2, currentY, { align: 'center' });
        currentY += (splitAddress.length * 4);
        doc.text(`Tel: ${invoice?.phone || ''}`, width / 2, currentY, { align: 'center' });
        currentY += 4;
        drawSeparator(currentY);
      }

      // 📝 3. Customer & Metadata
      currentY += isSmall ? 5 : 12;
      if (!isSmall) {
        doc.setDrawColor(230, 230, 230);
        doc.line(margin, currentY, width - margin, currentY);
        currentY += 8;
        
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.text('BILL TO:', margin, currentY);
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(10);
        currentY += 6;
        doc.text(sale.customerName || 'Walk-in Customer', margin, currentY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 100, 100);
        currentY += 5;
        doc.text(`Contact: ${sale.customerPhone || 'N/A'}`, margin, currentY);

        let infoY = currentY - 11;
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.text('INVOICE INFO:', width - margin, infoY, { align: 'right' });
        doc.setTextColor(0, 0, 0);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        infoY += 6;
        doc.text(`Invoice #: ${sale.id}`, width - margin, infoY, { align: 'right' });
        infoY += 5;
        doc.text(`Date: ${new Date(sale.date).toLocaleDateString()}`, width - margin, infoY, { align: 'right' });
      } else {
        // Thermal Metadata (Stack)
        doc.setFontSize(7);
        doc.setTextColor(0, 0, 0);
        doc.setFont('helvetica', 'bold');
        doc.text(`INV #: ${sale.id}`, margin, currentY);
        doc.text(`DATE: ${new Date(sale.date).toLocaleDateString()}`, width - margin, currentY, { align: 'right' });
        currentY += 4;
        doc.setFont('helvetica', 'normal');
        doc.text(`CUST: ${sale.customerName || 'Walk-in'}`, margin, currentY);
        doc.text(`TIME: ${new Date(sale.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`, width - margin, currentY, { align: 'right' });
        currentY += 4;
        drawSeparator(currentY);
      }

      // 🛒 4. Items Table
      autoTable(doc, {
        startY: currentY + (isSmall ? 2 : 8),
        head: [['#', 'Item', 'Qty', 'Rate', 'Total']],
        body: (sale.items || []).map((i, idx) => [
          idx + 1,
          `${i.product_name} ${i.paint_number ? `\n(${i.paint_number})` : ''}`,
          i.quantity || 0,
          Number(i.sales_price || 0).toFixed(0),
          ((Number(i.sales_price) || 0) * (i.quantity || 0)).toFixed(0),
        ]),
        theme: isSmall ? 'plain' : 'striped',
        headStyles: { 
          fillColor: isSmall ? [255,255,255] : accentColor, 
          textColor: [0,0,0],
          fontStyle: 'bold', 
          fontSize: isSmall ? 7 : 9,
          halign: 'center',
          cellPadding: isSmall ? 1 : 3
        },
        styles: { 
          fontSize: isSmall ? 7 : 8, 
          cellPadding: isSmall ? 1 : 3, 
          valign: 'middle',
          halign: 'center',
          textColor: [0,0,0]
        },
        columnStyles: {
          0: { cellWidth: isSmall ? 6 : 10 },
          1: { halign: 'left', cellWidth: 'auto' },
          4: { halign: 'right', fontStyle: 'bold' }
        },
        margin: { left: margin, right: margin },
        didDrawPage: (data) => {
          if (isSmall) drawSeparator(data.cursor.y);
        }
      });

      // 💰 5. Summary
      let finalY = doc.lastAutoTable.finalY + (isSmall ? 6 : 10);
      const rightX = width - margin;
      const summaryLeftX = isSmall ? margin : width - margin - 60; 

      doc.setFontSize(isSmall ? 7 : 10);
      doc.setFont('helvetica', 'normal');
      doc.text('Subtotal:', summaryLeftX, finalY);
      doc.text(`Rs ${Math.abs(Number(sale.subtotal || 0)).toLocaleString()}`, rightX, finalY, { align: 'right' });

      if (Number(sale.discount || 0) > 0) {
        finalY += isSmall ? 5 : 7;
        doc.text(`Discount (${sale.discount}%):`, summaryLeftX, finalY);
        doc.setTextColor(isSmall ? 0 : 220, isSmall ? 0 : 50, isSmall ? 0 : 50);
        doc.text(`-Rs ${Number(sale.discountAmount || 0).toLocaleString()}`, rightX, finalY, { align: 'right' });
        doc.setTextColor(0, 0, 0);
      }

      // Final Total
      finalY += 5;
      if (!isSmall) {
        doc.setFillColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.rect(summaryLeftX - 2, finalY, 62, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text('TOTAL:', summaryLeftX + 2, finalY + 8.5);
        doc.text(`Rs ${Math.abs(Number(sale.total || 0)).toLocaleString()}`, rightX - 2, finalY + 8.5, { align: 'right' });
      } else {
        // Thermal Bold Total
        drawSeparator(finalY);
        finalY += 7;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text('GRAND TOTAL:', margin, finalY);
        doc.text(`Rs ${Math.abs(Number(sale.total || 0)).toLocaleString()}`, rightX, finalY, { align: 'right' });
        finalY += 5;
        drawSeparator(finalY);
      }

      // 🏁 6. Footer
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(isSmall ? 7 : 9);
      doc.setTextColor(150, 150, 150);
      const footerY = isSmall ? finalY + 8 : height - 10;
      doc.text(invoice?.footerText || 'Thank you for your business!', width / 2, footerY, { align: 'center' });
      
      if (isSmall) {
        doc.setFont('helvetica', 'normal');
        doc.text('*** Powering Your Business ***', width / 2, footerY + 4, { align: 'center' });
      }

      if (!isSmall) {
        doc.setDrawColor(accentColor[0], accentColor[1], accentColor[2]);
        doc.setLineWidth(0.5);
        doc.rect(5, 5, width - 10, height - 10);
      }

      doc.save(`invoice-${sale.id}.pdf`);
    } catch (err) {
      console.error('Failed to generate invoice:', err);
      alert('Failed to generate invoice. See console for details.');
    }
  };

  // Empty state
  const NoSalesFound = () => (
    <div className="flex flex-col items-center justify-center py-16 text-center text-gray-500">
      <FileX className="h-12 w-12 mb-3 text-gray-400" />
      <h3 className="text-lg font-semibold">No Sales Found</h3>
      <p className="text-sm text-gray-400 mt-1">There are no sales records to display yet.</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header + Export */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Sales History</h1>
        <Button onClick={exportToCSV}>
          <Download className="mr-2 h-4 w-4" /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-end md:items-center justify-between">
        <div className="flex flex-col md:flex-row gap-4 items-end md:items-center">
          {/* Search */}
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
            <Input
              placeholder="Search by ID, salesperson, or date..."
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

          {/* Date Range */}
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-auto"
            />
            <span className="text-gray-500">to</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-auto"
            />
            {(startDate || endDate) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>

        {/* Total Summary */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 min-w-[200px] text-right shadow-sm">
          <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Total Amount</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalFilteredAmount)}</p>
        </div>
      </div>

      {/* Chart Section */}
      {chartData.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Sales Trend</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `Rs ${value}`} />
                <Tooltip formatter={(value) => formatCurrency(value)} cursor={{ fill: 'transparent' }} />
                <Legend />
                <Bar dataKey="revenue" name="Revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      {/* Table */}
      <Card>
        {loading ? (
          <div className="p-6 text-center text-gray-500">Loading sales...</div>
        ) : filteredSales.length === 0 ? (
          <NoSalesFound />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sale ID</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Salesperson</TableHead>
                <TableHead>Products</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">{sale.id}</TableCell>
                  <TableCell>{formatDate(sale.date)}</TableCell>
                  <TableCell>{sale.salesperson}</TableCell>
                  <TableCell>
                    {(sale.items || []).map((item, idx) => (
                      <div key={idx} className="mb-1">
                        <span className="font-semibold">{item.product_name}</span> — Qty: {item.quantity} — Price: {formatCurrency(item.sales_price)}
                      </div>
                    ))}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(sale.total)}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button variant="ghost" size="sm" onClick={() => generateInvoice(sale)}>
                        <Printer className="h-4 w-4 mr-1" /> Reprint
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-error hover:text-error hover:bg-error/10"
                        onClick={() => handleDelete(sale.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
};

export default SalesHistoryPage;
