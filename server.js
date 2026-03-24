import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import AdmZip from 'adm-zip';
import multer from 'multer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
const upload = multer({ dest: 'uploads/' });

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(PRODUCTS_FILE)) fs.writeFileSync(PRODUCTS_FILE, '[]');

// --- HELPERS ---
const normalizePhone = (phone) => {
  if (!phone) return "";
  return String(phone).replace(/\D/g, "").replace(/^0+/, "");
};

const readProducts = () => {
  try {
    const data = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const saveProducts = (data) => {
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(data, null, 2));
};

// --- API ROUTES ---

// 1. GET ALL (Load initial data)
app.get('/api/products', (req, res) => {
  res.json(readProducts());
});

// 2. POST (Add ONE product)
app.post('/api/products', (req, res) => {
  const newProduct = req.body;
  const products = readProducts();
  
  products.push(newProduct);
  saveProducts(products); // Backend handles the heavy lifting
  
  console.log(`➕ Added product: ${newProduct.product_name}`);
  res.json({ success: true, message: "Product added" });
});

// 2.5 PUT (Bulk Update)
app.put('/api/products/bulk', (req, res) => {
  const updates = req.body;
  const products = readProducts();
  let updatedCount = 0;

  if (Array.isArray(updates)) {
    updates.forEach(update => {
      const id = Number(update.id);
      const index = products.findIndex(p => Number(p.id) === id);
      if (index !== -1) {
        products[index] = { ...products[index], ...update };
        updatedCount++;
      }
    });
    
    if (updatedCount > 0) {
      saveProducts(products);
      console.log(`📦 Bulk updated ${updatedCount} products`);
      res.json({ success: true, message: `Updated ${updatedCount} products` });
    } else {
      res.json({ success: false, message: "No products updated" });
    }
  } else {
    res.status(400).json({ success: false, message: "Expected array of updates" });
  }
});

// 3. PUT (Update ONE product by ID)
app.put('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id, 10);
  const updates = req.body;
  const products = readProducts();

  const index = products.findIndex(p => Number(p.id) === productId);
  if (index !== -1) {
    products[index] = { ...products[index], ...updates };
    saveProducts(products);
    console.log(`✏️ Updated product ID: ${productId}`);
    res.json({ success: true, message: "Product updated" });
  } else {
    res.status(404).json({ success: false, message: "Product not found" });
  }
});

// 4. DELETE (Remove ONE product by ID)
app.delete('/api/products/:id', (req, res) => {
  const productId = parseInt(req.params.id, 10);
  let products = readProducts();

  const initialLength = products.length;
  products = products.filter(p => p.id !== productId);

  if (products.length < initialLength) {
    saveProducts(products);
    console.log(`🗑️ Deleted product ID: ${productId}`);
    res.json({ success: true, message: "Product deleted" });
  } else {
    res.status(404).json({ success: false, message: "Product not found" });
  }
});

// ... (previous product code) ...

const SALES_FILE = path.join(DATA_DIR, 'sales.json');

// Ensure sales file exists
if (!fs.existsSync(SALES_FILE)) fs.writeFileSync(SALES_FILE, '[]');

// --- SALES HELPERS ---
const readSales = () => {
  try {
    const data = fs.readFileSync(SALES_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

// --- SALES ROUTES ---

// 1. GET ALL SALES
app.get('/api/sales', (req, res) => {
  res.json(readSales());
});

// 2. ADD ONE SALE (Append to history)
app.post('/api/sales', (req, res) => {
  const newSale = req.body;
  const sales = readSales();
  
  // --- CRM LOGIC: Update or Create Customer ---
  if (newSale.customerPhone) {
    const customers = readCustomers();
    const normalizedPhone = normalizePhone(newSale.customerPhone);
    const index = customers.findIndex(c => normalizePhone(c.phone) === normalizedPhone);
    
    if (index !== -1) {
      // Update existing customer
      const customer = customers[index];
      customer.totalSpent = (customer.totalSpent || 0) + (newSale.total || 0);
      customer.visitCount = (customer.visitCount || 0) + 1;
      customer.lastVisit = new Date().toISOString();
      if (newSale.customerName) customer.name = newSale.customerName; // Update name if provided
      customers[index] = customer;
    } else {
      // Create new customer
      customers.push({
        id: Date.now(),
        name: newSale.customerName || 'Unknown',
        phone: newSale.customerPhone,
        totalSpent: newSale.total || 0,
        visitCount: 1,
        lastVisit: new Date().toISOString()
      });
    }
    saveCustomers(customers);
  }

  // Add to beginning or end (usually end for history logs)
  sales.push(newSale); 
  
  fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));
  
  console.log(`💰 New Sale Recorded: ID ${newSale.id}`);
  res.json({ success: true, message: "Sale recorded" });
});

// 3. RESET SALES (Clear history)
app.delete('/api/sales', (req, res) => {
  fs.writeFileSync(SALES_FILE, '[]'); // Overwrite with empty array
  console.log("🧹 Sales history cleared");
  res.json({ success: true, message: "Sales history reset" });
});

// 4. DELETE ONE SALE (By ID)
app.delete('/api/sales/:id', (req, res) => {
  const saleId = req.params.id;
  let sales = readSales();
  const initialLength = sales.length;
  sales = sales.filter(s => String(s.id) !== String(saleId));

  if (sales.length < initialLength) {
    fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));
    console.log(`🗑️ Deleted sale ID: ${saleId}`);
    res.json({ success: true, message: "Sale deleted" });
  } else {
    console.warn(`⚠️ Sale not found for deletion: ${saleId}`);
    res.status(404).json({ success: false, message: `Sale ID ${saleId} not found in database` });
  }
});

// --- CUSTOMER ROUTES ---
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');

if (!fs.existsSync(CUSTOMERS_FILE)) fs.writeFileSync(CUSTOMERS_FILE, '[]');

const readCustomers = () => {
  try {
    const data = fs.readFileSync(CUSTOMERS_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const saveCustomers = (data) => {
  fs.writeFileSync(CUSTOMERS_FILE, JSON.stringify(data, null, 2));
};

app.get('/api/customers', (req, res) => {
  res.json(readCustomers());
});

app.post('/api/customers', (req, res) => {
  const newCustomer = { ...req.body, id: Date.now(), totalSpent: 0, visitCount: 0 };
  const customers = readCustomers();
  customers.push(newCustomer);
  saveCustomers(customers);
  res.json({ success: true, message: "Customer added", customer: newCustomer });
});

app.put('/api/customers/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const updates = req.body;
  const customers = readCustomers();
  const index = customers.findIndex(c => c.id === id);
  if (index !== -1) {
    customers[index] = { ...customers[index], ...updates };
    saveCustomers(customers);
    res.json({ success: true, message: "Customer updated" });
  } else {
    res.status(404).json({ success: false, message: "Customer not found" });
  }
});

// --- USER ROUTES ---
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Password Hashing Helpers
const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
};

const verifyPassword = (password, storedHash) => {
  const [salt, originalHash] = storedHash.split(':');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === originalHash;
};

const defaultUsers = [
  { id: 1, name: "Admin User", email: "admin@admin.com", password: hashPassword("123"), role: "Admin" },
  { id: 2, name: "Sales User", email: "sales@admin.com", password: hashPassword("123"), role: "Sales" },
  { id: 3, name: "Stock Manager", email: "stock@admin.com", password: hashPassword("123"), role: "Stock Manager" }
];

// Initialize users if file doesn't exist or is empty
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
} else {
  const content = fs.readFileSync(USERS_FILE, 'utf8').trim();
  if (!content || content === '[]') {
    fs.writeFileSync(USERS_FILE, JSON.stringify(defaultUsers, null, 2));
  }
}

const readUsers = () => {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const saveUsers = (data) => {
  fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2));
};

app.get('/api/users', (req, res) => {
  const users = readUsers();
  // Don't send passwords to the client
  const safeUsers = users.map(({ password, ...u }) => u);
  res.json(safeUsers);
});

// POST (Login)
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const users = readUsers();
  const index = users.findIndex(u => u.email === email);

  if (index !== -1) {
    const user = users[index];
    let isValid = false;

    // Check if password is hashed (contains salt:hash) or legacy plain text
    if (user.password && user.password.includes(':')) {
      isValid = verifyPassword(password, user.password);
    } else {
      // Legacy fallback: plain text check
      isValid = user.password === password;
      if (isValid) user.password = hashPassword(password); // Migrate to hash
    }

    if (isValid) {
      user.lastLogin = new Date().toISOString();
      users[index] = user;
      saveUsers(users);

      const { password, ...userWithoutPassword } = user;
      res.json({ success: true, user: userWithoutPassword });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  } else {
    res.status(401).json({ success: false, message: "Invalid credentials" });
  }
});

// POST (Create User)
app.post('/api/users', (req, res) => {
  const newUser = { ...req.body, id: Date.now(), password: hashPassword(req.body.password) };
  const users = readUsers();
  users.push(newUser);
  saveUsers(users);
  res.json({ success: true, message: "User created", user: newUser });
});

app.put('/api/users/:id', (req, res) => {
  const userId = parseInt(req.params.id, 10);
  const { password, ...updates } = req.body;
  const users = readUsers();
  const index = users.findIndex(u => u.id === userId);

  if (index !== -1) {
    const updatedUser = { ...users[index], ...updates };
    // Only update password if a new one is provided
    if (password && password.trim() !== "") {
      updatedUser.password = hashPassword(password);
    }
    users[index] = updatedUser;
    saveUsers(users);
    res.json({ success: true, message: "User updated" });
  } else {
    res.status(404).json({ success: false, message: "User not found" });
  }
});

app.delete('/api/users/:id', (req, res) => {
  const userId = parseInt(req.params.id, 10);
  let users = readUsers();
  const initialLength = users.length;
  users = users.filter(u => u.id !== userId);

  if (users.length < initialLength) {
    saveUsers(users);
    res.json({ success: true, message: "User deleted" });
  } else {
    res.status(404).json({ success: false, message: "User not found" });
  }
});

// --- EXPENSE ROUTES ---
const EXPENSES_FILE = path.join(DATA_DIR, 'expenses.json');

if (!fs.existsSync(EXPENSES_FILE)) fs.writeFileSync(EXPENSES_FILE, '[]');

const readExpenses = () => {
  try {
    const data = fs.readFileSync(EXPENSES_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

app.get('/api/expenses', (req, res) => {
  res.json(readExpenses());
});

app.post('/api/expenses', (req, res) => {
  const newExpense = { ...req.body, id: Date.now() };
  const expenses = readExpenses();
  expenses.push(newExpense);
  fs.writeFileSync(EXPENSES_FILE, JSON.stringify(expenses, null, 2));
  res.json({ success: true, message: "Expense added", expense: newExpense });
});

app.delete('/api/expenses/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const expenses = readExpenses().filter(e => e.id !== id);
  fs.writeFileSync(EXPENSES_FILE, JSON.stringify(expenses, null, 2));
  res.json({ success: true, message: "Expense deleted" });
});

// --- SUPPLIER ROUTES ---
const SUPPLIERS_FILE = path.join(DATA_DIR, 'suppliers.json');

if (!fs.existsSync(SUPPLIERS_FILE)) fs.writeFileSync(SUPPLIERS_FILE, '[]');

const readSuppliers = () => {
  try {
    const data = fs.readFileSync(SUPPLIERS_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const saveSuppliers = (data) => {
  fs.writeFileSync(SUPPLIERS_FILE, JSON.stringify(data, null, 2));
};

app.get('/api/suppliers', (req, res) => {
  res.json(readSuppliers());
});

app.post('/api/suppliers', (req, res) => {
  const newSupplier = { ...req.body, id: Date.now() };
  const suppliers = readSuppliers();
  suppliers.push(newSupplier);
  saveSuppliers(suppliers);
  res.json({ success: true, message: "Supplier added", supplier: newSupplier });
});

app.put('/api/suppliers/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const suppliers = readSuppliers();
  const index = suppliers.findIndex(s => s.id === id);
  if (index !== -1) {
    suppliers[index] = { ...suppliers[index], ...req.body };
    saveSuppliers(suppliers);
    res.json({ success: true, message: "Supplier updated" });
  } else {
    res.status(404).json({ success: false, message: "Supplier not found" });
  }
});

app.delete('/api/suppliers/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  let suppliers = readSuppliers();
  const initialLength = suppliers.length;
  suppliers = suppliers.filter(s => s.id !== id);
  if (suppliers.length < initialLength) {
    saveSuppliers(suppliers);
    res.json({ success: true, message: "Supplier deleted" });
  } else {
    res.status(404).json({ success: false, message: "Supplier not found" });
  }
});

// --- PURCHASE ORDER ROUTES ---
const PO_FILE = path.join(DATA_DIR, 'purchase_orders.json');

if (!fs.existsSync(PO_FILE)) fs.writeFileSync(PO_FILE, '[]');

const readPOs = () => {
  try {
    const data = fs.readFileSync(PO_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const savePOs = (data) => {
  fs.writeFileSync(PO_FILE, JSON.stringify(data, null, 2));
};

app.get('/api/purchase-orders', (req, res) => {
  res.json(readPOs());
});

app.post('/api/purchase-orders', (req, res) => {
  const newPO = { ...req.body, id: Date.now(), status: 'Pending', createdAt: new Date().toISOString() };
  const pos = readPOs();
  pos.push(newPO);
  savePOs(pos);
  res.json({ success: true, message: "Purchase Order created", po: newPO });
});

app.put('/api/purchase-orders/:id/receive', (req, res) => {
  const id = parseInt(req.params.id, 10);
  const pos = readPOs();
  const index = pos.findIndex(p => p.id === id);
  
  if (index !== -1) {
    const po = pos[index];
    if (po.status === 'Received') return res.status(400).json({ success: false, message: "Already received" });
    
    // Update inventory stock based on PO items
    const products = readProducts();
    po.items.forEach(item => {
      const pIdx = products.findIndex(p => p.id === item.id || p.id === String(item.id));
      if (pIdx !== -1) {
        const qty = parseInt(item.quantity, 10) || 0;
        const currentStock = parseInt(products[pIdx].inventory_stock, 10) || 0;
        products[pIdx].inventory_stock = currentStock + qty;
      }
    });
    
    saveProducts(products);
    po.status = 'Received';
    po.receivedAt = new Date().toISOString();
    pos[index] = po;
    savePOs(pos);
    
    res.json({ success: true, message: "Order received and inventory updated" });
  } else {
    res.status(404).json({ success: false, message: "Purchase Order not found" });
  }
});

// --- QUOTE ROUTES ---
const QUOTES_FILE = path.join(DATA_DIR, 'quotes.json');

if (!fs.existsSync(QUOTES_FILE)) fs.writeFileSync(QUOTES_FILE, '[]');

const readQuotes = () => {
  try {
    const data = fs.readFileSync(QUOTES_FILE, 'utf8');
    return JSON.parse(data) || [];
  } catch (err) {
    return [];
  }
};

const saveQuotes = (data) => {
  fs.writeFileSync(QUOTES_FILE, JSON.stringify(data, null, 2));
};

app.get('/api/quotes', (req, res) => {
  res.json(readQuotes());
});

app.post('/api/quotes', (req, res) => {
  const newQuote = { ...req.body, id: Date.now(), createdAt: new Date().toISOString() };
  const quotes = readQuotes();
  quotes.push(newQuote);
  saveQuotes(quotes);
  res.json({ success: true, message: "Quote saved", quote: newQuote });
});

app.delete('/api/quotes/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  let quotes = readQuotes();
  const initialLength = quotes.length;
  quotes = quotes.filter(q => q.id !== id);
  if (quotes.length < initialLength) {
    saveQuotes(quotes);
    res.json({ success: true, message: "Quote deleted" });
  } else {
    res.status(404).json({ success: false, message: "Quote not found" });
  }
});

// --- BACKUP ROUTE ---
app.get('/api/backup', (req, res) => {
  try {
    const zip = new AdmZip();
    if (fs.existsSync(DATA_DIR)) {
      const files = fs.readdirSync(DATA_DIR);
      files.forEach((file) => {
        if (file.endsWith('.json')) {
          zip.addLocalFile(path.join(DATA_DIR, file));
        }
      });
    }
    const buffer = zip.toBuffer();
    res.set('Content-Type', 'application/zip');
    res.set('Content-Disposition', `attachment; filename=backup-${Date.now()}.zip`);
    res.send(buffer);
  } catch (err) {
    console.error('Backup error:', err);
    res.status(500).json({ success: false, message: 'Backup failed' });
  }
});

// --- RESTORE ROUTE ---
app.post('/api/restore', upload.single('backup'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No file uploaded" });
    
    const zip = new AdmZip(req.file.path);
    zip.extractAllTo(DATA_DIR, true); // true = overwrite existing files
    
    fs.unlinkSync(req.file.path); // Clean up uploaded temp file
    
    console.log("♻️ Data restored from backup");
    res.json({ success: true, message: "Data restored successfully" });
  } catch (err) {
    console.error("Restore error:", err);
    res.status(500).json({ success: false, message: "Restore failed" });
  }
});

// --- SETTINGS ROUTES ---
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

if (!fs.existsSync(SETTINGS_FILE)) {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify({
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
  }, null, 2));
}

app.get('/api/settings', (req, res) => {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) return res.json({});
    const data = fs.readFileSync(SETTINGS_FILE, 'utf8');
    res.json(JSON.parse(data || '{}'));
  } catch (err) {
    res.json({}); // Silently return empty on error instead of 500
  }
});

app.post('/api/settings', (req, res) => {
  try {
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(req.body, null, 2));
    res.json({ success: true, message: "Settings saved" });
  } catch (err) {
    res.status(500).json({ success: false, message: "Failed to save settings" });
  }
});

// --- STATIC FILE SERVING FOR PRODUCTION ---
// This allows the single Express server to serve the Vite compiled React Frontend perfectly.
if (fs.existsSync(path.join(__dirname, 'dist'))) {
  app.use(express.static(path.join(__dirname, 'dist')));
  
  // Hand over any non-API routes to React Router
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

// Start Server

app.listen(PORT, () => {
  console.log(`🚀 Smart Server running on http://localhost:${PORT}`);
});