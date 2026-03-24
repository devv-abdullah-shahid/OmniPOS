// Static data for Haseeb Traders

export const users = [
  { id: 1, name: 'Admin User', email: 'admin@haseeb.com', password: 'haseeb123', role: 'Admin' },
  { id: 2, name: 'Sales Person', email: 'sales@haseeb.com', password: 'sales', role: 'Sales' },
  { id: 3, name: 'Stock Manager', email: 'stock@haseeb.com', password: 'stock', role: 'Stock Manager' },
];

export const products = [
  { id: 30, paint_number: '4795', company_name: 'Haseeb Traders', category: 'Enamel', sub_category: 'Dabi', product_name: 'Kitten White', sales_price: 200.00, actual_price: 150.00, stocks: 100 },
  { id: 31, paint_number: '4795', company_name: 'Haseeb Traders', category: 'Enamel', sub_category: 'Quarter', product_name: 'Kitten White', sales_price: 750.00, actual_price: 600.00, stocks: 100 },
  { id: 32, paint_number: '4795', company_name: 'Haseeb Traders', category: 'Enamel', sub_category: 'Gallon', product_name: 'Kitten White', sales_price: 4583.00, actual_price: 4200.00, stocks: 4 },
  { id: 33, paint_number: '4795', company_name: 'Haseeb Traders', category: 'Enamel', sub_category: 'Drum', product_name: 'Kitten White', sales_price: 22000.00, actual_price: 20500.00, stocks: 100 },
  { id: 34, paint_number: '1234', company_name: 'Haseeb Traders', category: 'Weather Shield', sub_category: 'Gallon', product_name: 'Royal Blue', sales_price: 5200.00, actual_price: 4800.00, stocks: 15 },
  { id: 35, paint_number: '5678', company_name: 'Haseeb Traders', category: 'Matte Finish', sub_category: 'Quarter', product_name: 'Charcoal Grey', sales_price: 900.00, actual_price: 750.00, stocks: 50 },
  { id: 36, paint_number: '9101', company_name: 'Haseeb Traders', category: 'Primer', sub_category: 'Gallon', product_name: 'Wall Sealer', sales_price: 3000.00, actual_price: 2700.00, stocks: 30 },
  { id: 37, paint_number: '1121', company_name: 'Haseeb Traders', category: 'Distemper', sub_category: 'Drum', product_name: 'Off-White', sales_price: 15000.00, actual_price: 14000.00, stocks: 8 },
];

export const sales = [
    { id: 'SALE-001', date: '2025-07-20T10:30:00Z', salesperson: 'Sales Person', items: [{...products[0], quantity: 2}, {...products[4], quantity: 1}], total: 5600.00, profit: 450.00 },
    { id: 'SALE-002', date: '2025-07-21T14:00:00Z', salesperson: 'Sales Person', items: [{...products[2], quantity: 1}], total: 4583.00, profit: 383.00 },
];
