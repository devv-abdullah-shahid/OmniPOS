import { useState, useMemo, useEffect } from "react";
import { useProductStore } from "@/store/productStore";
import { useSupplierStore } from "@/store/supplierStore";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Search, Edit, Trash2, X, ArrowRightLeft, Plus, Download, Filter, Layers, Save, Copy } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/utils";
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';


const ITEMS_PER_PAGE = 20;

const ProductForm = ({ product, onSave, onCancel, products }) => {
  const initialSubCats = product 
    ? (Array.isArray(product.sub_category) ? product.sub_category : [product.sub_category]) 
    : [];

  const [formData, setFormData] = useState(
    product ? { ...product, sub_category: initialSubCats } : {
      paint_number: '',
      company_name: '',
      category: '',
      sub_category: [],
      product_name: '',
      sales_price: '',
      actual_price: '',
      inventory_stock: '',
      shop_stock: '',
      min_stock: '5',
      supplier_id: ''
    }
  );
  
  const { suppliers, initialize: initSuppliers } = useSupplierStore();

  useEffect(() => {
    initSuppliers();
  }, [initSuppliers]);

  // local state for new entries
  const [newCompany, setNewCompany] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newSubCategory, setNewSubCategory] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  const [customCompanies, setCustomCompanies] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      if (name === 'company_name')
        return { ...prev, company_name: value, category: '', sub_category: [] };
      if (name === 'category')
        return { ...prev, category: value, sub_category: [] };
      return { ...prev, [name]: value };
    });
  };

  // --- Sub-Category Helpers ---
  const addSubCategory = (value) => {
    if (value && !formData.sub_category.includes(value)) {
      setFormData(prev => ({ ...prev, sub_category: [...prev.sub_category, value] }));
    }
  };

  const removeSubCategory = (valToRemove) => {
    setFormData(prev => ({
      ...prev,
      sub_category: prev.sub_category.filter(s => s !== valToRemove)
    }));
  };
  // ----------------------------

  const availableCompanies = useMemo(() => {
    const fromDb = [...new Set(products.map((p) => p.company_name).filter(Boolean))];
    return [...new Set([...fromDb, ...customCompanies].filter(Boolean))];
  }, [products, customCompanies]);

  const availableCategories = useMemo(() => {
    const base = formData.company_name
      ? products.filter((p) => p.company_name === formData.company_name)
      : products;
    const fromDb = [...new Set(base.map((p) => p.category).filter(Boolean))];
    return [...new Set([...fromDb, ...customCategories].filter(Boolean))];
  }, [products, formData.company_name, customCategories]);

  const availableSubCategories = useMemo(() => {
    const base = formData.category
      ? products.filter((p) => p.category === formData.category)
      : products;
    // Flatten array/string data
    const allSubs = base.flatMap(p => Array.isArray(p.sub_category) ? p.sub_category : [p.sub_category]);
    const fromDb = [...new Set(allSubs.filter(Boolean))];
    return [...new Set([...fromDb, newSubCategory].filter(Boolean))];
  }, [products, formData.category, newSubCategory]);

  const handleAddNew = (type) => {
    if (type === 'company' && newCompany.trim()) {
      setCustomCompanies(prev => [...prev, newCompany.trim()]);
      setFormData((p) => ({ ...p, company_name: newCompany.trim(), category: '', sub_category: [] }));
      setNewCompany('');
    } else if (type === 'category' && newCategory.trim()) {
      setCustomCategories(prev => [...prev, newCategory.trim()]);
      setFormData((p) => ({ ...p, category: newCategory.trim(), sub_category: [] }));
      setNewCategory('');
    } else if (type === 'subCategory' && newSubCategory.trim()) {
      addSubCategory(newSubCategory);
      setNewSubCategory('');
    }
  };

  const removeCustomCompany = (company) => {
    setCustomCompanies(prev => prev.filter(c => c !== company));
    if (formData.company_name === company) {
      setFormData(prev => ({ ...prev, company_name: '' }));
    }
  };

  const removeCustomCategory = (category) => {
    setCustomCategories(prev => prev.filter(c => c !== category));
    if (formData.category === category) {
      setFormData(prev => ({ ...prev, category: '', sub_category: [] }));
    }
  };

  const handleConfirmSave = () => {
    const baseData = {
      ...formData,
      sales_price: parseFloat(formData.sales_price) || 0,
      actual_price: parseFloat(formData.actual_price) || 0,
      inventory_stock: parseInt(formData.inventory_stock, 10) || 0,
      shop_stock: parseInt(formData.shop_stock, 10) || 0,
      min_stock: parseInt(formData.min_stock, 10) || 5,
      supplier_id: formData.supplier_id ? parseInt(formData.supplier_id, 10) : null,
    };

    const subCategoriesToSave = formData.sub_category.length > 0 
      ? formData.sub_category 
      : [""];

    // 1. Loop and save each product
    subCategoriesToSave.forEach((sub) => {
      onSave({
        ...baseData,
        sub_category: sub 
      });
    });

    // 2. 🔔 Alert the user
    alert(`✅ Successfully added ${subCategoriesToSave.length} product(s)!`);
  };

  const handlePreview = (e) => {
    e.preventDefault();

    const salesPrice = parseFloat(formData.sales_price) || 0;
    const actualPrice = parseFloat(formData.actual_price) || 0;

    if (salesPrice < actualPrice) {
      alert("⚠️ Validation Error: Sales Price cannot be lower than Actual Price.");
      return;
    }

    setIsPreview(true);
  };

  if (isPreview) {
    return (
      <div className="space-y-4 max-h-[80vh] overflow-y-auto px-1">
        <h3 className="text-lg font-semibold">Product Preview</h3>
        <div className="grid grid-cols-2 gap-4 text-sm p-4 bg-muted/30 rounded-lg border border-border">
            <div><span className="text-muted-foreground">Name:</span> <span className="font-medium">{formData.product_name}</span></div>
            <div><span className="text-muted-foreground">Paint No:</span> <span className="font-medium">{formData.paint_number || '-'}</span></div>
            <div><span className="text-muted-foreground">Company:</span> <span className="font-medium">{formData.company_name}</span></div>
            <div><span className="text-muted-foreground">Category:</span> <span className="font-medium">{formData.category}</span></div>
            <div className="col-span-2">
                <span className="text-muted-foreground">Sub-Categories:</span> <span className="font-medium">{formData.sub_category.length ? formData.sub_category.join(', ') : 'None'}</span>
            </div>
            <div><span className="text-muted-foreground">Actual Price:</span> <span className="font-medium">{formatCurrency(Number(formData.actual_price))}</span></div>
            <div><span className="text-muted-foreground">Sales Price:</span> <span className="font-medium">{formatCurrency(Number(formData.sales_price))}</span></div>
            <div><span className="text-muted-foreground">Inventory Stock:</span> <span className="font-medium">{formData.inventory_stock}</span></div>
            <div><span className="text-muted-foreground">Shop Stock:</span> <span className="font-medium">{formData.shop_stock}</span></div>
        </div>
        
        <div className="flex justify-end gap-3 pt-4 border-t border-border">
            <Button variant="secondary" onClick={() => setIsPreview(false)}>Back to Edit</Button>
            <Button onClick={handleConfirmSave}><Save className="w-4 h-4 mr-2" /> Confirm Save</Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handlePreview}
      className="space-y-6 max-h-[80vh] overflow-y-auto px-1"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div>
        <label className="text-sm font-medium mb-1 block">Product Name</label>
        <Input
          name="product_name"
          placeholder="Enter product name"
          value={formData.product_name}
          onChange={handleChange}
          required
        />
      </div>
      
      <div>
        <label className="text-sm font-medium mb-1 block">Paint Number</label>
        <Input
          name="paint_number"
          placeholder="Enter paint number"
          value={formData.paint_number}
          onChange={handleChange}
        />
      </div>
      
      <div>
        <label className="text-sm font-medium mb-1 block">Company</label>
        <Select
          name="company_name"
          value={formData.company_name}
          onChange={handleChange}
          required
          className="w-full"
        >
          <option value="">Select Company</option>
          {availableCompanies.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        {customCompanies.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {customCompanies.map((c, idx) => (
              <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-border">
                {c}
                <button type="button" onClick={() => removeCustomCompany(c)} className="ml-1 hover:text-destructive focus:outline-none" title="Remove">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2 mt-2 items-center">
          <Input placeholder="New company" value={newCompany} onChange={(e) => setNewCompany(e.target.value)} className="h-8 text-sm" />
          <Button type="button" onClick={() => handleAddNew('company')} size="sm" variant="outline" className="h-8">Add</Button>
        </div>
      </div>
      
      <div>
        <label className="text-sm font-medium mb-1 block">Category</label>
        <Select
          name="category"
          value={formData.category}
          onChange={handleChange}
          required
          className="w-full"
        >
          <option value="">Select Category</option>
          {availableCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>
        {customCategories.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {customCategories.map((c, idx) => (
              <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground border border-border">
                {c}
                <button type="button" onClick={() => removeCustomCategory(c)} className="ml-1 hover:text-destructive focus:outline-none" title="Remove">
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2 mt-2 items-center">
          <Input placeholder="New category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} className="h-8 text-sm" />
          <Button type="button" onClick={() => handleAddNew('category')} size="sm" variant="outline" className="h-8">Add</Button>
        </div>
      </div>
      
      <div className="md:col-span-2">
        <label className="text-sm font-medium mb-1 block">Sub-Category</label>
        
        {/* Selected Tags */}
        <div className="flex flex-wrap gap-2 mb-2 min-h-[38px] p-2 border border-input rounded-md bg-background">
          {formData.sub_category.length === 0 && <span className="text-xs text-muted-foreground">No sub-categories selected</span>}
          {formData.sub_category.map((sub, idx) => (
            <span key={idx} className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-primary/10 text-primary border border-primary/20">
              {sub}
              <button type="button" onClick={() => removeSubCategory(sub)} className="ml-1 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Select
            name="sub_category_select"
            value=""
            onChange={(e) => addSubCategory(e.target.value)}
            className="w-full"
          >
            <option value="">Select existing...</option>
            {availableSubCategories
              .filter(s => !formData.sub_category.includes(s))
              .map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>

          <div className="flex gap-2">
            <Input placeholder="New sub-cat" value={newSubCategory} onChange={(e) => setNewSubCategory(e.target.value)} />
            <Button type="button" onClick={() => handleAddNew('subCategory')} variant="outline">Add</Button>
          </div>
        </div>
      </div>
      </div>
      
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/30 rounded-lg border border-border">
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Actual Price</label>
          <Input name="actual_price" type="number" value={formData.actual_price} onChange={handleChange} required className="bg-background" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Sales Price</label>
          <Input name="sales_price" type="number" value={formData.sales_price} onChange={handleChange} required className="bg-background" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Inventory Stock</label>
          <Input name="inventory_stock" type="number" value={formData.inventory_stock} onChange={handleChange} required className="bg-background" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Shop Stock</label>
          <Input name="shop_stock" type="number" value={formData.shop_stock} onChange={handleChange} required className="bg-background" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Min. Stock Alert</label>
          <Input name="min_stock" type="number" value={formData.min_stock} onChange={handleChange} required className="bg-background" />
        </div>
        <div>
          <label className="text-xs font-medium mb-1 block text-muted-foreground">Supplier</label>
          <Select 
            name="supplier_id" 
            value={formData.supplier_id || ''} 
            onChange={handleChange} 
            className="bg-background h-10"
          >
            <option value="">No Supplier</option>
            {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-border">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Preview</Button>
      </div>
    </form>
  );
};


// 🔄 Transfer Modal Component
const TransferStockModal = ({ product, onSave, onCancel }) => {
  const [quantity, setQuantity] = useState("1");
  const [direction, setDirection] = useState("inventoryToShop");

  const handleSave = () => {
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) return alert("Enter a valid quantity.");

    if (direction === "inventoryToShop" && qty > product.inventory_stock)
      return alert("Not enough inventory stock.");
    if (direction === "shopToInventory" && qty > product.shop_stock)
      return alert("Not enough shop stock.");

    onSave(product.id, qty, direction);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-medium">
        Transfer Stock: <span className="font-bold">{product.product_name}</span>
      </h3>
      <div className="grid grid-cols-2 gap-4 text-center bg-muted/50 p-4 rounded-lg">
        <div>
          <p className="text-sm text-muted-foreground">Inventory Stock</p>
          <p className="text-2xl font-bold">{product.inventory_stock}</p>
        </div>
        <div>
          <p className="text-sm text-muted-foreground">Shop Stock</p>
          <p className="text-2xl font-bold">{product.shop_stock}</p>
        </div>
      </div>
      <Input
        type="number"
        min="1"
        value={quantity}
        onChange={(e) => setQuantity(e.target.value)}
        placeholder="Quantity"
      />
      <Select value={direction} onChange={(e) => setDirection(e.target.value)}>
        <option value="inventoryToShop">Inventory → Shop</option>
        <option value="shopToInventory">Shop → Inventory</option>
      </Select>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSave}>Confirm</Button>
      </div>
    </div>
  );
};



// Make sure your ProductForm and TransferStockModal are imported or defined in this file
// For this example, I am assuming they are imported or defined above this component in your actual file.
// If they are separate files, keep your imports.
const ProductsPage = () => {
  const { products, initialize, addProduct, deleteProduct, bulkUpdate, transferStock } = useProductStore();

  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState({ company_name: "", category: "", sub_category: "" });
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);
  
  // ✅ UPDATED STATE: Added prefix_paint_number
  const [bulkEditValues, setBulkEditValues] = useState({
    sales_price: "",
    actual_price: "",
    inventory_stock: "",
    shop_stock: "",
    prefix_paint_number: "" 
  });

  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferringProduct, setTransferringProduct] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [productToDuplicate, setProductToDuplicate] = useState(null);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // 🔍 Filter & Search
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const search = Object.values(p).join(" ").toLowerCase();
      const matchesSearch = search.includes(searchTerm.toLowerCase());
      const matchesCompany = filters.company_name ? p.company_name === filters.company_name : true;
      const matchesCategory = filters.category ? p.category === filters.category : true;
      const matchesSub = filters.sub_category ? p.sub_category === filters.sub_category : true;
      return matchesSearch && matchesCompany && matchesCategory && matchesSub;
    });
  }, [products, searchTerm, filters]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  // 🧮 Stock Summary Logic
  const stockSummary = useMemo(() => {
    const summary = {};

    filteredProducts.forEach((p) => {
      const key = `${p.company_name || "Unknown"}|${p.category || "Unknown"}|${p.sub_category || "Unknown"}`;
      if (!summary[key]) summary[key] = { inventory: 0, shop: 0, count: 0 };

      summary[key].inventory += p.inventory_stock || 0;
      summary[key].shop += p.shop_stock || 0;
      summary[key].count += 1;
    });

    return summary;
  }, [filteredProducts]);

  // ✅ Select Logic
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedProducts(new Set());
      setSelectAll(false);
    } else {
      const ids = new Set(filteredProducts.map((p) => p.id));
      setSelectedProducts(ids);
      setSelectAll(true);
    }
  };

  const handleSelectProduct = (id) => {
    setSelectedProducts((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // ⚡ UPDATED BULK UPDATE LOGIC
  const handleBulkUpdate = () => {
    if (selectedProducts.size === 0) return alert("Select products first.");
    const updates = [];

    selectedProducts.forEach((id) => {
      const update = { id };
      
      // 1. Handle standard numeric fields (prices/stocks)
      Object.entries(bulkEditValues).forEach(([k, v]) => {
        if (v !== "" && k !== "prefix_paint_number") {
           update[k] = k.includes("price") ? parseFloat(v) : parseInt(v);
        }
      });

      // 2. Handle Prefix Paint Number Logic
      if (bulkEditValues.prefix_paint_number) {
        // Find the original product to get its current number
        const originalProduct = products.find(p => p.id === id);
        if (originalProduct) {
          const currentNum = originalProduct.paint_number || "";
          // Concatenate prefix + current number (e.g., "0" + "334" = "0334")
          update.paint_number = `${bulkEditValues.prefix_paint_number}${currentNum}`;
        }
      }

      // Only push if there is actually a change
      if (Object.keys(update).length > 1) updates.push(update);
    });

    if (!updates.length) return alert("No valid updates.");
    
    bulkUpdate(updates);
    alert("✅ Bulk update applied.");
    
    // Cleanup selections and inputs
    setSelectedProducts(new Set());
    setSelectAll(false);
    setBulkEditValues({ 
      sales_price: "", 
      actual_price: "", 
      inventory_stock: "", 
      shop_stock: "", 
      prefix_paint_number: "" 
    });
  };

  const handleTransferSave = (id, qty, dir) => {
    transferStock(id, qty, dir);
    setIsTransferModalOpen(false);
    alert("Transfer complete!");
  };

  const handleDuplicateClick = (product) => {
    const { id, ...rest } = product;
    setProductToDuplicate({ ...rest, product_name: `${rest.product_name} (Copy)` });
    setIsFormOpen(true);
  };

  const handleDeleteClick = (product) => {
    setProductToDelete(product);
    setIsDeleteModalOpen(true);
  };

  const confirmDelete = () => {
    if (productToDelete) {
      deleteProduct(productToDelete.id);
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    }
  };

  // 📄 Download Stock PDF
  const handleDownloadStockPDF = () => {
    const doc = new jsPDF();
    const available = products.filter(p => (p.inventory_stock || 0) + (p.shop_stock || 0) > 0);
    const outOfStock = products.filter(p => (p.inventory_stock || 0) + (p.shop_stock || 0) === 0);

    doc.setFontSize(18);
    doc.text("Stock Summary Report", 14, 20);
    doc.setFontSize(12);
    doc.text(`Date: ${new Date().toLocaleString()}`, 14, 30);

    // Available Stock Table
    doc.text(`Available Stock (${available.length} items)`, 14, 40);
    
    const availableRows = available.map(p => [
        p.product_name,
        p.category || '-',
        p.sub_category || '-',
        p.paint_number || '-',
        p.shop_stock,
        p.inventory_stock,
        (p.shop_stock || 0) + (p.inventory_stock || 0)
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['Product', 'Category', 'Sub-Cat', 'Paint No', 'Shop', 'Inv', 'Total']],
      body: availableRows,
    });

    // Out of Stock Table
    let finalY = doc.lastAutoTable.finalY + 15;
    
    // Check if we need a new page
    if (finalY > doc.internal.pageSize.height - 40) {
        doc.addPage();
        finalY = 20;
    }

    doc.text(`Out of Stock (${outOfStock.length} items)`, 14, finalY);
    
    const outOfStockRows = outOfStock.map(p => [
        p.product_name,
        p.category || '-',
        p.sub_category || '-',
        p.paint_number || '-'
    ]);

    autoTable(doc, {
      startY: finalY + 5,
      head: [['Product', 'Category', 'Sub-Cat', 'Paint No']],
      body: outOfStockRows,
    });

    doc.save("stock-summary.pdf");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Products</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleDownloadStockPDF}>
            <Download className="h-4 w-4 mr-2" /> Stock Report
          </Button>
          <Button onClick={() => setIsFormOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Product
          </Button>
        </div>
      </div>

      {/* 🔍 Search & Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg font-medium flex items-center gap-2">
            <Filter className="h-5 w-5" /> Filter Products
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products by name, code, or paint number..."
              className="pl-10 pr-10"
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
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <Select
              value={filters.company_name}
              onChange={(e) => setFilters({ company_name: e.target.value, category: "", sub_category: "" })}
              className="w-full"
            >
              <option value="">All Companies</option>
              {[...new Set(products.map((p) => p.company_name).filter(Boolean))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select
              value={filters.category}
              onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value, sub_category: "" }))}
              className="w-full"
            >
              <option value="">All Categories</option>
              {[...new Set(products.filter((p) => !filters.company_name || p.company_name === filters.company_name).map((p) => p.category).filter(Boolean))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            <Select
              value={filters.sub_category}
              onChange={(e) => setFilters((prev) => ({ ...prev, sub_category: e.target.value }))}
              className="w-full"
            >
              <option value="">All Sub-Categories</option>
              {[...new Set(products.filter((p) => !filters.category || p.category === filters.category).map((p) => p.sub_category).filter(Boolean))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Button
              variant="outline"
              onClick={() => setFilters({ company_name: "", category: "", sub_category: "" })}
              disabled={!filters.company_name && !filters.category && !filters.sub_category}
              className="w-full"
            >
              <X className="h-4 w-4 mr-2" /> Reset
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 🧾 Bulk Inputs - UPDATED */}
      <Card className="bg-muted/30 border-dashed">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2 text-muted-foreground">
            <Layers className="h-4 w-4" /> Bulk Actions ({selectedProducts.size} selected)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 items-end flex-wrap">
            <div className="w-32">
              <label className="text-xs text-muted-foreground mb-1 block">Prefix Code</label>
              <Input 
                  placeholder="e.g. 0" 
                  value={bulkEditValues.prefix_paint_number}
                  onChange={(e) => setBulkEditValues((prev) => ({ ...prev, prefix_paint_number: e.target.value }))}
                  className="h-9"
              />
            </div>
            {["inventory_stock", "shop_stock", "sales_price", "actual_price"].map((f) => (
              <div key={f} className="w-32">
                <label className="text-xs text-muted-foreground mb-1 block capitalize">{f.replace("_", " ")}</label>
                <Input
                  type="number"
                  value={bulkEditValues[f]}
                  onChange={(e) => setBulkEditValues((prev) => ({ ...prev, [f]: e.target.value }))}
                  className="h-9"
                />
              </div>
            ))}
            <Button onClick={handleBulkUpdate} size="sm" className="h-9 mb-[1px]" disabled={selectedProducts.size === 0}>
              Apply Updates
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 🧮 Product Table */}
      <Card className="overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <input type="checkbox" checked={selectAll} onChange={handleSelectAll} />
              </TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Sub-Category</TableHead>
              <TableHead>Paint No.</TableHead>
              <TableHead className="text-right">Inv. Stock</TableHead>
              <TableHead className="text-right">Shop Stock</TableHead>
              <TableHead className="text-right">Sales</TableHead>
              <TableHead className="text-right">Actual</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="text-sm">
            {paginatedProducts.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <input
                    type="checkbox"
                    checked={selectedProducts.has(p.id)}
                    onChange={() => handleSelectProduct(p.id)}
                  />
                </TableCell>
                <TableCell>{p.product_name}</TableCell>
                <TableCell>{p.company_name}</TableCell>
                <TableCell>{p.category}</TableCell>
                <TableCell>{p.sub_category}</TableCell>
                <TableCell className="font-mono text-primary">{p.paint_number}</TableCell>
                <TableCell className="text-right">{p.inventory_stock}</TableCell>
                <TableCell className="text-right">{p.shop_stock}</TableCell>
                <TableCell className="text-right">{formatCurrency(p.sales_price)}</TableCell>
                <TableCell className="text-right">{formatCurrency(p.actual_price)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setTransferringProduct(p);
                        setIsTransferModalOpen(true);
                      }}
                      title="Transfer Stock"
                    >
                      <ArrowRightLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDuplicateClick(p)}
                      title="Duplicate Product"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteClick(p)}
                      title="Delete Product"
                    >
                      <Trash2 className="h-4 w-4 text-error" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* 📄 Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-2 mt-4">
          <Button
            variant="outline"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            Prev
          </Button>
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="outline"
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Stock Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(stockSummary).map(([key, value]) => (
              <div key={key} className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="font-medium text-sm mb-1">{key.replace(/\|/g, " → ")}</p>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Count: {value.count}</span>
                  <span>Inv: {value.inventory} | Shop: {value.shop}</span>
                </div>
              </div>
            ))}
            {Object.entries(stockSummary).length === 0 && (
              <p className="text-sm text-muted-foreground">No products to summarize.</p>
            )}
          </div>
        </CardContent>
      </Card>

      <Modal isOpen={isFormOpen} onClose={() => { setIsFormOpen(false); setProductToDuplicate(null); }} title={productToDuplicate ? "Duplicate Product" : "Add Product"}>
        {/* Make sure ProductForm is imported correctly */}
        {/* If ProductForm is defined in the same file, use it directly */}
        <ProductForm
          product={productToDuplicate}
          products={products}
          onSave={(data) => { addProduct(data); setIsFormOpen(false); setProductToDuplicate(null); }}
          onCancel={() => { setIsFormOpen(false); setProductToDuplicate(null); }}
        />
      </Modal>

      {/* 🔄 Transfer Modal */}
      {transferringProduct && (
        <Modal
          isOpen={isTransferModalOpen}
          onClose={() => setIsTransferModalOpen(false)}
          title="Transfer Stock"
        >
          {/* Make sure TransferStockModal is imported correctly */}
          <TransferStockModal
            product={transferringProduct}
            onSave={handleTransferSave}
            onCancel={() => setIsTransferModalOpen(false)}
          />
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        title="Confirm Deletion"
      >
        <div className="space-y-4 pt-2">
          <p>Are you sure you want to delete <span className="font-bold">{productToDelete?.product_name}</span>?</p>
          <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete}>Delete</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ProductsPage;
