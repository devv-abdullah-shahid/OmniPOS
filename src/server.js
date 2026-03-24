import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// 1. Setup path helpers (needed because "type": "module")
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 8000; // Backend runs on 8000, React runs on 5173

// 2. Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Allow larger payloads

// 3. Define path to products.json
// We assume products.json is inside the 'public' folder so Vite can read it too
const DATA_FILE = path.join(process.cwd(), 'public', 'products.json');
const SALES_FILE = path.join(process.cwd(), 'public', 'sales.json');

// 4. API Route to SAVE data
app.post('/api/save-products', (req, res) => {
  try {
    const products = req.body;

    // Write to file
    fs.writeFileSync(DATA_FILE, JSON.stringify(products, null, 2));

    console.log(`✅ Saved ${products.length} products to ${DATA_FILE}`);
    res.json({ success: true, message: "File saved successfully" });
  } catch (error) {
    console.error("❌ Error writing file:", error);
    res.status(500).json({ success: false, message: "Server error writing file" });
  }
});

app.post('/api/save-sales', (req, res) => {
  try {
    const sales = req.body;

    // Write to file
    fs.writeFileSync(SALES_FILE, JSON.stringify(sales, null, 2));

    console.log(`✅ Saved ${sales.length} sales to ${SALES_FILE}`);
    res.json({ success: true, message: "Sales file saved successfully" });
  } catch (error) {
    console.error("❌ Error writing sales file:", error);
    res.status(500).json({ success: false, message: "Server error writing sales file" });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});