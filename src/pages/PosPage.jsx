import { useState, useMemo, useEffect } from 'react';
import { useProductStore } from '@/store/productStore';
import { useSalesStore } from '@/store/salesStore';
import { useAuthStore } from '@/store/authStore';
import { useCustomerStore } from '@/store/customerStore';
import { useQuoteStore } from '@/store/quoteStore';
import { useSettingsStore } from '@/store/settingsStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import { Search, X, Plus, Minus, Printer, RefreshCcw, ShoppingCart, History, Package, ArrowRight, PauseCircle, ClipboardList, Trash2, Play, FileText } from 'lucide-react';
import { formatCurrency, formatDate, normalizePhone } from '@/lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PosPage = () => {
  const products = useProductStore((s) => s.products);
  const setProductsState = useProductStore.setState;
  const saveProducts = useProductStore((s) => s.saveProducts);

  const { addSale, initialize: initializeSales, sales } = useSalesStore();
  const { customers, initialize: initializeCustomers } = useCustomerStore();
  const { quotes, initialize: initializeQuotes, addQuote, deleteQuote } = useQuoteStore();
  const { user } = useAuthStore();
  const { settings, initialize: initializeSettings } = useSettingsStore();

  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState([]);
  const [selectedProductGroup, setSelectedProductGroup] = useState(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [mode, setMode] = useState('sale'); // 'sale' | 'return'
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isQuickAddModalOpen, setIsQuickAddModalOpen] = useState(false);
  const [quickAddItem, setQuickAddItem] = useState({ name: '', price: '', quantity: 1 });
  const [heldCarts, setHeldCarts] = useState(() => {
    const saved = localStorage.getItem('heldCarts');
    return saved ? JSON.parse(saved) : [];
  });
  const [isHeldCartsModalOpen, setIsHeldCartsModalOpen] = useState(false);
  const [isQuotesModalOpen, setIsQuotesModalOpen] = useState(false);

  // ✅ Load products, sales, customers, and quotes on mount
  useEffect(() => {
    useProductStore.getState().initialize();
    initializeSales();
    initializeCustomers();
    initializeQuotes();
    initializeSettings();
  }, []);

  // ✅ Persist held carts
  useEffect(() => {
    localStorage.setItem('heldCarts', JSON.stringify(heldCarts));
  }, [heldCarts]);

  // ✅ Group products
  const groupedProducts = useMemo(() => {
    if (!products) return [];
    const groups = products.reduce((acc, product) => {
      const key = product.paint_number ?? product.product_name;
      if (!acc[key]) {
        acc[key] = {
          paint_number: product.paint_number,
          product_name: product.product_name,
          category: product.category,
          min_price: product.sales_price,
          total_stock: 0,
          variants: [],
        };
      }
      acc[key].variants.push(product);
      acc[key].total_stock += product.shop_stock || 0;
      if (product.sales_price < acc[key].min_price) acc[key].min_price = product.sales_price;
      return acc;
    }, {});
    return Object.values(groups);
  }, [products]);

  // ✅ Filter products by search
  const filteredProducts = useMemo(() => {
    if (!searchTerm) return groupedProducts;
    const term = searchTerm.toLowerCase();
    return groupedProducts.filter(
      (g) =>
        (g.product_name || '').toLowerCase().includes(term) ||
        (g.paint_number || '').toLowerCase().includes(term)
    );
  }, [groupedProducts, searchTerm]);

  // ✅ Customer History
  const customerHistory = useMemo(() => {
    const normalized = normalizePhone(customerPhone);
    if (!normalized) return [];
    return sales.filter((s) => normalizePhone(s.customerPhone) === normalized);
  }, [sales, customerPhone]);

  // ✅ Add product to cart
  const addToCart = (product) => {
    const existingItem = cart.find((i) => i.id === product.id);
    const currentQty = existingItem ? existingItem.quantity : 0;
    const nextQty = currentQty + 1;
    const shopStock = product.shop_stock || 0;
    const invStock = product.inventory_stock || 0;

    if (mode === 'sale') {
      if (nextQty > shopStock) {
        const neededFromInv = nextQty - shopStock;
        if (neededFromInv > invStock) {
          alert('Out of stock (Shop + Inventory).');
          return;
        }
        // Ask if shop stock is 0 or we are crossing the threshold
        if (shopStock === 0 || nextQty === shopStock + 1) {
          if (!window.confirm('Shop stock insufficient. Sell from Inventory?')) {
            return;
          }
        }
      }
    }

    setCart((prev) => {
      const ex = prev.find((i) => i.id === product.id);
      if (ex) {
        return prev.map((i) => (i.id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [
        ...prev,
        {
          id: product.id,
          paint_number: product.paint_number,
          product_name: product.product_name,
          sub_category: product.sub_category,
          sales_price: product.sales_price,
          actual_price: product.actual_price,
          quantity: 1,
        },
      ];
    });
  };

  const handleVariantSelect = (variant) => {
    addToCart(variant);
    setSelectedProductGroup(null);
  };

  const handleQuickAdd = () => {
    if (!quickAddItem.price) return alert("Price is required");
    
    const newItem = {
      id: `custom-${Date.now()}`,
      product_name: quickAddItem.name || 'Custom Item',
      sales_price: parseFloat(quickAddItem.price),
      actual_price: 0,
      quantity: parseInt(quickAddItem.quantity) || 1,
      sub_category: 'Custom',
      paint_number: '-',
      shop_stock: 9999, 
    };

    setCart(prev => [...prev, newItem]);
    setIsQuickAddModalOpen(false);
    setQuickAddItem({ name: '', price: '', quantity: 1 });
  };

  // ✅ Hold Cart Logic
  const handleHoldCart = () => {
    if (cart.length === 0) return alert("Cart is empty");
    
    const cartToHold = {
      id: Date.now(),
      items: cart,
      customerName,
      customerPhone,
      discount,
      date: new Date().toISOString()
    };

    setHeldCarts(prev => [...prev, cartToHold]);
    
    // Clear current cart
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscount(0);
    
    alert("Cart placed on hold.");
  };

  const handleRestoreCart = (heldCart) => {
    if (cart.length > 0) {
      if (!window.confirm("Current cart is not empty. Overwrite?")) return;
    }
    setCart(heldCart.items);
    setCustomerName(heldCart.customerName || '');
    setCustomerPhone(heldCart.customerPhone || '');
    setDiscount(heldCart.discount || 0);
    setHeldCarts(prev => prev.filter(c => c.id !== heldCart.id));
    setIsHeldCartsModalOpen(false);
  };

  const handleSaveQuote = async () => {
    if (cart.length === 0) return alert("Cart is empty");
    
    const quote = {
      items: cart,
      customerName,
      customerPhone,
      discount,
      subtotal,
      total: totalAfterDiscount,
    };

    const success = await addQuote(quote);
    if (success) {
      alert("Quotation saved successfully.");
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
    }
  };

  const updateQuantity = (productId, qty) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    const prod = products.find((p) => p.id === productId);
    
    // Only check stock if it's a tracked product
    if (prod) {
      const totalStock = (prod.shop_stock || 0) + (prod.inventory_stock || 0);
      if (mode === 'sale' && qty > totalStock) {
        alert('Not enough stock (Shop + Inventory)!');
        return;
      }
    }
    
    setCart((prev) => prev.map((it) => (it.id === productId ? { ...it, quantity: qty } : it)));
  };

  const removeFromCart = (id) => setCart((prev) => prev.filter((i) => i.id !== id));

  // ✅ Handle Phone Change (Auto-fill Name)
  const handlePhoneChange = (e) => {
    const phone = e.target.value;
    setCustomerPhone(phone);
    const normalized = normalizePhone(phone);
    if (!normalized) return;
    const existingCustomer = customers.find(c => normalizePhone(c.phone) === normalized);
    if (existingCustomer) {
      setCustomerName(existingCustomer.name);
      setDiscount(existingCustomer.discount_rate || 0);
    }
  };

  // ✅ Handle Name Change (Auto-fill Phone)
  const handleNameChange = (e) => {
    const value = e.target.value;
    setCustomerName(value);
    console.log("🔍 Name Change Event:", value);
    if (!value) return;

    // Robust separator matching (supports |, -, or ())
    const match = value.match(/^(.*?)\s*[|(-]\s*(.*?)\s*[)]?\s*$/);
    let existingCustomer;
    
    if (match) {
      const namePart = match[1].trim();
      const phonePart = normalizePhone(match[2]);
      console.log("🎯 Combined Match Found -> Name:", namePart, "Phone:", phonePart);
      existingCustomer = customers.find(c => 
        c.name.toLowerCase() === namePart.toLowerCase() && 
        normalizePhone(c.phone) === phonePart
      );
    } else {
      console.log("❓ Simple Name Search ->", value);
      const matches = customers.filter(c => c.name.toLowerCase() === value.trim().toLowerCase());
      if (matches.length === 1) {
        existingCustomer = matches[0];
      } else if (matches.length > 1) {
        console.log("⚠️ Multiple matches found, waiting for unique selection...");
      }
    }

    if (existingCustomer) {
      console.log("✅ Unique Customer Found:", existingCustomer.name, existingCustomer.phone);
      setCustomerName(existingCustomer.name);
      setCustomerPhone(existingCustomer.phone);
      setDiscount(existingCustomer.discount_rate || 0);
    }
  };

  // ✅ Totals
  const subtotal = cart.reduce((acc, i) => acc + (Number(i.sales_price) || 0) * (i.quantity || 0), 0);
  const discountAmount = Math.max(0, (subtotal * (Number(discount) || 0)) / 100);
  const totalAfterDiscount = Math.max(0, subtotal - discountAmount);

  // ✅ Generate PDF invoice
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
      const contentWidth = width - (margin * 2);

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
        doc.text(`Inv #: ${sale.id}`, width - margin, infoY, { align: 'right' });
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
          textColor: [0,0,0], // Black text for thermal header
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

  // ✅ Complete sale & save to Supabase
  const handleCompleteSale = async () => {
    try {
      if (cart.length === 0) return alert('Cart is empty!');
      if (discount < 0 || discount > 100) return alert('Discount must be 0-100.');

      const isReturn = mode === 'return';
      const multiplier = isReturn ? -1 : 1;

      const totalProfit = cart.reduce(
        (acc, i) => acc + ((Number(i.sales_price) || 0) - (Number(i.actual_price) || 0)) * i.quantity,
        0
      ) * multiplier;

      const sale = {
        date: new Date().toISOString(),
        salesperson: user?.name || 'Unknown',
        type: mode,
        items: cart,
        subtotal,
        discount: Number(discount) || 0,
        discountAmount: discountAmount,
        total: totalAfterDiscount * multiplier, // Negative total for returns
        profit: totalProfit,
        customerName,
        customerPhone,
      };

      // ✅ Save sale in Supabase
      const savedSale = await addSale(sale);

      // ✅ Update local product stock
      const productStore = useProductStore.getState();
      const updatedProducts = productStore.products.map((p) => {
        const cartItem = cart.find((c) => c.id === p.id);
        if (!cartItem) return p;
        
        if (isReturn) {
          return { ...p, shop_stock: (p.shop_stock || 0) + cartItem.quantity };
        } else {
          let qty = cartItem.quantity;
          let shop = p.shop_stock || 0;
          let inv = p.inventory_stock || 0;
          if (shop >= qty) {
            shop -= qty;
          } else {
            qty -= shop;
            shop = 0;
            inv = Math.max(0, inv - qty);
          }
          return { ...p, shop_stock: shop, inventory_stock: inv };
        }
      });
      setProductsState({ products: updatedProducts });
      if (typeof saveProducts === 'function') await saveProducts();

      generateInvoice(savedSale);

      // Reset form & cart
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount(0);
      
      if (isReturn) setMode('sale'); // Switch back to sale mode after return
      alert(isReturn ? 'Return processed successfully!' : 'Sale completed successfully!');
    } catch (err) {
      console.error('Complete sale failed:', err);
      alert('Failed to complete sale. See console.');
    }
  };

  const isReturnMode = mode === 'return';

  return (
    <>
    <div className="flex flex-col lg:flex-row gap-4 h-full lg:h-[calc(100vh-9rem)] overflow-hidden">
      {/* LEFT SIDE: Product Catalog */}
      <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-hidden">
        {/* Top Bar with Search & Actions */}
        <div className="flex flex-col gap-4 bg-card p-4 rounded-xl border border-border shadow-sm">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 w-full text-foreground/80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products, paint numbers..."
                  className="pl-10 pr-10 h-10 bg-muted/30 border-none focus-visible:ring-primary/20"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
            </div>
            
            <div className="flex gap-2 w-full md:w-auto shrink-0">
              <Button 
                variant="outline" 
                className="h-10 px-4 gap-2 flex-1 md:flex-none border-dashed hover:border-primary hover:bg-primary/5"
                onClick={() => setIsQuickAddModalOpen(true)}
              >
                <Plus size={16} className="text-primary" /> <span className="hidden lg:inline">Quick Add</span>
              </Button>
              
               <Button
                 variant="outline"
                 className="h-10 px-4 gap-2 flex-1 md:flex-none relative hover:border-orange-500 hover:bg-orange-500/5 text-foreground/80"
                 onClick={() => setIsHeldCartsModalOpen(true)}
               >
                  <ClipboardList size={16} className="text-orange-600" />
                  <span className="hidden lg:inline">Held</span>
                  {heldCarts.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                      {heldCarts.length}
                    </span>
                  )}
               </Button>
               
               <Button
                 variant="outline"
                 className="h-10 px-4 gap-2 flex-1 md:flex-none relative hover:border-primary hover:bg-primary/5 text-foreground/80"
                 onClick={() => setIsQuotesModalOpen(true)}
               >
                  <FileText size={16} className="text-primary" /> 
                  <span className="hidden lg:inline">Quotes</span>
                  {quotes.length > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm">
                      {quotes.length}
                    </span>
                  )}
               </Button>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between border-t border-border pt-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShoppingCart size={14} />
              <span>Catalog: <span className="text-foreground font-medium">{groupedProducts.length}</span> items</span>
            </div>

            {/* Mode Toggle */}
            <div className="flex bg-muted p-1 rounded-lg border border-border shrink-0 w-full sm:w-auto">
              <button
                onClick={() => setMode('sale')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-1.5 rounded-md text-xs font-bold transition-all ${
                  !isReturnMode ? 'bg-card text-primary shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <ShoppingCart size={14} /> SALE
              </button>
              <button
                onClick={() => setMode('return')}
                className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-1.5 rounded-md text-xs font-bold transition-all ${
                  isReturnMode ? 'bg-destructive text-destructive-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <RefreshCcw size={14} /> RETURN
              </button>
            </div>
          </div>
        </div>

        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto pr-1 pb-1">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
            {filteredProducts.map((group) => (
              <Card
                key={group.paint_number}
                onClick={() => setSelectedProductGroup(group)}
                className="cursor-pointer hover:border-primary transition-all duration-200 hover:shadow-lg group border-border h-full flex flex-col bg-card/60 backdrop-blur-sm"
              >
                <CardContent className="p-4 flex flex-col h-full">
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                        # {group.paint_number}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm mb-1 line-clamp-2 group-hover:text-primary transition-colors leading-snug">
                      {group.product_name}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3 font-medium">
                      {group.category}
                    </p>
                  </div>
                  <div className="mt-auto pt-3 border-t border-border/50 flex justify-between items-center text-primary">
                    <p className="font-black text-base italic">{formatCurrency(group.min_price)}</p>
                    <ArrowRight size={14} className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT SIDE: Cart */}
      <Card className={`w-full lg:w-[420px] xl:w-[480px] flex flex-col h-full border-border shadow-2xl overflow-hidden ${isReturnMode ? 'border-destructive/20' : ''}`}>
        <CardHeader className={`border-b border-border py-6 px-6 ${isReturnMode ? 'bg-destructive/5' : 'bg-muted/30'}`}>
          <div className="flex justify-between items-center">
            <CardTitle className={`flex items-center gap-2 text-xl font-black uppercase tracking-tight ${isReturnMode ? 'text-destructive' : 'text-primary'}`}>
              {isReturnMode ? <RefreshCcw className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />} 
              {isReturnMode ? 'Returns' : 'Cart'}
            </CardTitle>
            <div className="text-[10px] font-bold bg-background/80 px-2 py-1 rounded-full border border-border flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              <span className="uppercase text-muted-foreground">{user?.name || 'Guest'}</span>
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-0 space-y-0 bg-card/50">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground/40 py-20">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-primary/5 rounded-full blur-3xl" />
                <Package className="w-20 h-20 stroke-[0.5] relative" />
              </div>
              <p className="font-bold uppercase tracking-widest text-xs">Your basket is empty</p>
              <p className="text-[10px] mt-1">Start adding products from the catalog</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {cart.map((item) => (
              <div key={item.id} className="bg-card rounded-lg p-3 border border-border flex justify-between items-center group shadow-sm hover:border-primary/30 transition-colors">
                <div className="flex-1 mr-2 min-w-0">
                  <h4 className="font-medium truncate text-sm">{item.product_name}</h4>
                  <div className="text-xs text-muted-foreground">
                    {item.sub_category} • {formatCurrency(item.sales_price)}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-muted rounded-md border border-border h-8">
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      className="px-2 hover:bg-background rounded-l-md transition-colors h-full flex items-center"
                    ><Minus size={12} /></button>
                    <input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        if (!isNaN(val)) updateQuantity(item.id, val);
                      }}
                      className="w-12 text-center bg-transparent text-sm font-medium focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <button 
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      className="px-2 hover:bg-background rounded-r-md transition-colors h-full flex items-center"
                    ><Plus size={12} /></button>
                  </div>
                  <div className="text-right min-w-[70px]">
                    <div className="font-bold text-sm">{(item.sales_price * item.quantity).toLocaleString()}</div>
                  </div>
                  <button 
                    onClick={() => removeFromCart(item.id)}
                    className="text-muted-foreground hover:text-destructive p-1 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
              ))}
            </div>
          )}
        </CardContent>

        <div className={`p-5 border-t border-border ${isReturnMode ? 'bg-destructive/5' : 'bg-muted/10'}`}>
          <div className="space-y-3">
            <Input 
              list="customer-names"
              placeholder="Customer Name" 
              value={customerName} 
              onChange={handleNameChange} 
              autoComplete="off"
            />
            <datalist id="customer-names">
              {customers.map(c => <option key={c.id} value={`${c.name} | ${c.phone}`} />)}
            </datalist>
            <div className="flex gap-2">
              <Input 
                list="customer-phones"
                placeholder="Customer Phone" 
                value={customerPhone} 
                onChange={handlePhoneChange}
                className="flex-1"
              />
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setIsHistoryModalOpen(true)}
                disabled={!customerPhone}
                title="View History"
              >
                <History className="h-4 w-4" />
              </Button>
            </div>
            <datalist id="customer-phones">
              {customers.map(c => <option key={c.id} value={c.phone}>{c.name}</option>)}
            </datalist>
            <Input
              type="number"
              placeholder="Discount %"
              value={discount}
              onChange={(e) => {
                const v = Number(e.target.value);
                setDiscount(Number.isNaN(v) ? 0 : v);
              }}
            />
          </div>

          <div className="mt-4 space-y-2 pt-4 border-t border-border/50">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-success">
                <span>Discount ({discount}%)</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className={`flex justify-between font-bold text-xl ${isReturnMode ? 'text-destructive' : 'text-primary'}`}>
              <span>{isReturnMode ? 'Refund Total' : 'Total'}</span>
              <span>{formatCurrency(totalAfterDiscount)}</span>
            </div>
            <div className="grid grid-cols-4 gap-2 mt-4">
              <Button 
                variant="outline"
                className="h-12 col-span-1 border-primary/50 text-primary hover:bg-primary/10"
                onClick={handleSaveQuote}
                disabled={cart.length === 0}
                title="Save as Quote"
              >
                <FileText className="h-5 w-5" />
              </Button>
              <Button 
                variant="outline"
                className="h-12 col-span-1 border-orange-500/50 text-orange-600 hover:bg-orange-50/50"
                onClick={handleHoldCart}
                disabled={cart.length === 0}
                title="Hold Cart"
              >
                <PauseCircle className="h-5 w-5" />
              </Button>
              <Button 
                className={`h-12 col-span-2 text-lg shadow-md ${isReturnMode ? 'bg-destructive hover:bg-destructive/90 text-destructive-foreground' : ''}`} 
                onClick={handleCompleteSale}
              >
                {isReturnMode ? 'Return' : 'Checkout'} <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </Card>
    </div>

      {/* Modal for sizes */}
      <Modal
        isOpen={!!selectedProductGroup}
        onClose={() => setSelectedProductGroup(null)}
        title={`Select Size for ${selectedProductGroup?.product_name}`}
      >
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4">
          {selectedProductGroup?.variants
            .sort((a, b) => a.sales_price - b.sales_price)
            .map((variant) => (
              <Card
                key={variant.id}
                onClick={() => handleVariantSelect(variant)}
                className={`cursor-pointer hover:border-primary transition-all hover:shadow-md ${!isReturnMode && variant.shop_stock === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <CardContent className="p-4 text-center">
                  <p className="font-semibold">{variant.sub_category}</p>
                  <p className="font-bold text-primary mt-1">{formatCurrency(variant.sales_price)}</p>
                  <p
                    className={`text-xs mt-1 font-medium ${
                      variant.shop_stock === 0 ? 'text-destructive' : 'text-muted-foreground'
                    }`}
                  >
                    {variant.shop_stock > 0 ? `Shop Stock: ${variant.shop_stock}` : 'Out of Stock'}
                  </p>
                </CardContent>
              </Card>
            ))}
        </div>
      </Modal>

      {/* Customer History Modal */}
      <Modal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        title={`Purchase History: ${customerName || customerPhone}`}
      >
        <div className="max-h-[60vh] overflow-y-auto space-y-4 p-1">
          {customerHistory.length === 0 ? (
            <p className="text-center text-muted-foreground py-4">No history found for this customer.</p>
          ) : (
            customerHistory.map((sale) => (
              <div key={sale.id} className="border border-border rounded-lg p-3 bg-muted/30">
                <div className="flex justify-between text-sm font-semibold mb-2">
                  <span className="text-muted-foreground">{formatDate(sale.date)}</span>
                  <span>{formatCurrency(sale.total)}</span>
                </div>
                <div className="text-xs text-muted-foreground space-y-1">
                  {sale.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{item.product_name} <span className="text-gray-400">x{item.quantity}</span></span>
                      <span>{formatCurrency(item.sales_price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Quick Add Modal */}
      <Modal isOpen={isQuickAddModalOpen} onClose={() => setIsQuickAddModalOpen(false)} title="Quick Add Custom Item">
        <div className="space-y-4 pt-4">
          <div>
            <label className="text-sm font-medium">Item Name</label>
            <Input 
              value={quickAddItem.name} 
              onChange={(e) => setQuickAddItem({...quickAddItem, name: e.target.value})} 
              placeholder="Enter item name" 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Input 
                type="number" 
                value={quickAddItem.price} 
                onChange={(e) => setQuickAddItem({...quickAddItem, price: e.target.value})} 
                placeholder="0.00" 
              />
            </div>
            <div>
              <Input 
                type="number" 
                value={quickAddItem.quantity} 
                onChange={(e) => setQuickAddItem({...quickAddItem, quantity: e.target.value})} 
                placeholder="1" 
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="secondary" onClick={() => setIsQuickAddModalOpen(false)}>Cancel</Button>
            <Button onClick={handleQuickAdd}>Add to Cart</Button>
          </div>
        </div>
      </Modal>

      {/* Held Carts Modal */}
      <Modal isOpen={isHeldCartsModalOpen} onClose={() => setIsHeldCartsModalOpen(false)} title="Held Carts">
        <div className="space-y-4 pt-4 max-h-[60vh] overflow-y-auto">
          {heldCarts.length === 0 ? (
             <p className="text-center text-muted-foreground py-8">No held carts.</p>
          ) : (
            heldCarts.map(held => (
              <div key={held.id} className="border border-border rounded-lg p-3 flex justify-between items-center bg-card">
                <div>
                  <p className="font-medium">{held.customerName || 'Guest'}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(held.date)} • {held.items.length} items</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleRestoreCart(held)}>
                    <Play size={14} className="mr-1" /> Resume
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setHeldCarts(prev => prev.filter(c => c.id !== held.id))}>
                    <Trash2 size={14} className="text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
      {/* Quotes Modal */}
      <Modal isOpen={isQuotesModalOpen} onClose={() => setIsQuotesModalOpen(false)} title="Saved Quotations">
        <div className="space-y-4 pt-4 max-h-[60vh] overflow-y-auto">
          {quotes.length === 0 ? (
             <p className="text-center text-muted-foreground py-8">No saved quotes.</p>
          ) : (
            [...quotes].reverse().map(quote => (
              <div key={quote.id} className="border border-border rounded-lg p-3 flex justify-between items-center bg-card">
                <div>
                  <p className="font-medium">{quote.customerName || 'No Name'} ({quote.customerPhone || 'No Phone'})</p>
                  <p className="text-xs text-muted-foreground">{formatDate(quote.createdAt)} • {quote.items.length} items • {formatCurrency(quote.total)}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => {
                    setCart(quote.items);
                    setCustomerName(quote.customerName || '');
                    setCustomerPhone(quote.customerPhone || '');
                    setDiscount(quote.discount || 0);
                    setIsQuotesModalOpen(false);
                    if (window.confirm("Remove quote after loading?")) deleteQuote(quote.id);
                  }}>
                    <Play size={14} className="mr-1" /> Load
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Delete this quote?")) deleteQuote(quote.id); }}>
                    <Trash2 size={14} className="text-destructive" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>
    </>
  );
};

export default PosPage;
