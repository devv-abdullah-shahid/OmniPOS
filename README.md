# 🛒 Smart Offline POS & Inventory Management System

### 📹 System Demonstration

![System Demonstration](./intro.mp4)

> **Note:** If your markdown viewer does not support automatic inline video playback, you can [click here to open the local video directly](./intro.mp4) or view the [raw file here](https://github.com/dev-abdullah-shahid1/Offline-pos-inv/raw/main/intro.mp4).

---

## 📖 Table of Contents
1. [System Overview](#-system-overview)
2. [What Makes It "Offline"?](#-what-makes-it-offline)
3. [Deep Dive into Features](#-deep-dive-into-features)
    - [Point of Sale (POS)](#point-of-sale-pos)
    - [Inventory Management](#inventory-management)
    - [Customer Relationship Management (CRM)](#customer-relationship-management-crm)
    - [Suppliers & Purchase Orders](#suppliers--purchase-orders)
    - [Custom Quotes](#custom-quotes)
    - [Backup & Restore System](#backup--restore-system)
    - [Store Customization](#store-customization-settings)
4. [User Roles & Permissions](#-user-roles--permissions)
5. [Database Architecture](#-database-architecture)
6. [Technology Stack](#-technology-stack)
7. [Installation & Setup](#-installation--setup)

---

## 🚀 System Overview
The **Offline POS & Inventory Management System** is a robust, entirely local solution designed for retail stores and small-to-medium enterprises. It consolidates all major business operations—from executing sales and printing receipt PDFs to managing global suppliers and performing stock audits—into one secure portal that requires absolutely zero internet connection.

This "offline-first" paradigm means shop owners can maintain full data custody, avoiding potential cloud downtime while still utilizing a modern, rapid, responsive web interface.

---

## 🔌 What Makes It "Offline"?
This system eschews traditional SQL/NoSQL external clusters (like PostgreSQL or MongoDB) in favor of **Local JSON File Architecture**.

The backend (Node.js/Express) manages instantaneous reads and writes targeting the dedicated `data/` folder operating on your local machine's hard drive. All interactions, queries, data creations, filters, and reports take place milliseconds away from the frontend client. You only need a local connection (e.g., `localhost`) to power the entire enterprise logic. 

---

## 🔥 Deep Dive into Features

### Point of Sale (POS)
The heart of the system is the ultra-fast POS checkout screen, optimized for retail pace.
- **Dynamic Cart Interface:** Add items, modify quantities, and delete items from your working cart instantly.
- **Stock Deductions:** Items are actively subtracted from your local `shop_stock` to prevent overselling.
- **Customer Binding:** Seamlessly pull existing Customer CRM profiles into the sale via Phone Number, or dynamically generate a new profile.
- **Automatic Receipt generation:** Instantly compile the cart and store configuration into a formal **jsPDF** invoice that prints gracefully to specific configurations (A4, receipt printers). 
- **Stock Warnings:** If items cross the `lowStockThreshold`, a global warning toast alerts salespeople to replenish.

### Inventory Management
Control both front-facing shop stock and backroom inventory stock effortlessly.
- **Threshold Definitions:** Set specific `min_stock` alarms on each item to keep shelves filled.
- **Bulk Updates:** Price increases? Edit massive amounts of items dynamically within grid views and execute bulk `PUT` updates to prevent tedious single-item modifications.
- **Robust Searching:** Real-time filtering by category, product ID, and native textual descriptions.

### Customer Relationship Management (CRM)
Every checkout builds a deeper customer database, capturing behavior over time without human intervention.
- **Intelligent Tracking:** Merges purchases into existing CRM entries using string normalized Phone Numbers. 
- **Purchase Metrics:** Views of `Visit Counts`, timestamps (`lastVisit`), and cumulative financial data (`totalSpent`).
- **Targeted Directory:** Scrollable and editable customer logs perfect for manual phone call follow-ups and marketing.

### Suppliers & Purchase Orders
Keep track of wholesale relationships and restocking cycles.
- **Dedicated Supplier Index:** Maintain a directory of external vendors and contacts. 
- **PO Pipelines:** Generate formalized Purchase Orders and mark them "Pending".
- **Stock Automation:** Upon marking a PO as "Received," the `inventory_stock` of the backend items organically increments to sync physical delivery with software state.

### Custom Quotes
For B2B dealings or deferred sales, staff can lock in current prices into formal PDF "Quotes". 
- Generated instantly through similar views as the POS, preserving current date states and items. Quotes hold a unique identifier for future retrieval.

### Backup & Restore System
Safeguard operational integrity locally.
- **One-Click Zipping:** The system compiles the active state of `/data/*.json` alongside configuration schemas into a downloadable `backup-*.zip` file using `adm-zip`. 
- **Instant Restore:** In the event of data migration to a new offline PC, import a previously generated `.zip` directly from the UI, unpacking the `.json` schemas recursively into the new environment.

### Store Customization (Settings)
Administrators enjoy global access to tweak branding instantly:
- Customize Shop Names, Taglines, Addresses, and precise colors visually via UI widgets resulting directly in PDF branding updates.

---

## 🔒 User Roles & Permissions
A simple hierarchy restricts access intuitively (Managed via local encrypted hashes utilizing standard Node `crypto` PBKDF2):

| Role | Access Scope | Intended User | Default Credentials |
| :--- | :--- | :--- | :--- |
| **Admin** | **Unrestricted:** POS, History, Users, Expenses, Products, Customers, Stats, Backup/Restore | Store Owners / Managers | `admin@admin.com` <br> _(Password: 123)_ |
| **Sales** | **Restricted:** POS, Sales History, Customers | Cashiers / Retail Reps | `sales@admin.com` <br> _(Password: 123)_ |
| **Stock Manager** | **Restricted:** Inventory/Products, Suppliers | Warehouse Handlers | `stock@admin.com` <br> _(Password: 123)_ |

_(**Note:** Be sure to change passwords immediately upon installation through the System Dashboard)_

---

## 🗄️ Database Architecture
Data persistently resides seamlessly inside an auto-generated `/data` directory:
- 📄 `products.json` - Active items, stock counts, and variant details.
- 📄 `sales.json` - Immutable history array of checkout logs.
- 📄 `customers.json` - Financial histories mapping to identities.
- 📄 `users.json` - Employees and `salt:hash` secure secrets.
- 📄 `purchase_orders.json` - Inventory PO states and historical receiving data.
- 📄 `settings.json` - Configuration states.

---

## 🛠️ Technology Stack
**Frontend Layer:**
- **React v18 & Vite:** Lightning-fast rendering and modular component build processes.
- **Tailwind CSS & Shadcn UI:** Enterprise-level scalable micro-interactions and visually pleasing layouts built via `radix-ui` primitives.
- **Zustand:** Ultra-light centralized State Management, eliminating prop-drilling across cart contexts.
- **Framer Motion & jsPDF:** Smooth transitions combined with deterministic binary PDF processing directly within the browser memory limit.
- **Recharts:** Clean SVGs for visualizing Sales Data dashboards.

**Backend Layer:**
- **Node.js + Express.js:** The underlying RESTful routing hub (`GET`, `POST`, `PUT`, `DELETE`).
- **Filesystem (fs):** Integrated native disk parsing acting as a pseudo-NoSQL solution.
- **Multer & Adm-Zip:** Multipart form interpretation specifically supporting backend Zip restorations.

---

## ⚙️ Installation & Setup

### Option 1: Standard Node.js Deployment
If you are running this natively on your machine:
1. **Clone the Repository:**
   ```bash
   git clone <your-repo-url>
   cd Offline-pos-inv
   ```
2. **Install Dependencies:**
   ```bash
   npm install
   ```
3. **Start the Application:**
   ```bash
   npm run dev
   ```

### Option 2: Docker Installation (Recommended)
You can launch the entire ecosystem (compiled frontend & backend) elegantly in one swoop via Docker Compose, which inherently mounts your `/data` automatically to prevent data loss across restarts!

1. **Start the Container in Detached Mode:**
   ```bash
   docker-compose up -d --build
   ```
2. **Stop the Container Safely:**
   ```bash
   docker-compose down
   ```
*After initialization, navigate to `http://localhost:8000` inside your browser.*

---
*Developed proudly to sustain robust offline operational power continuously and beautifully.*
