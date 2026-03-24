import fs from 'fs';
import path from 'path';

export default function handler(req, res) {
  if (req.method === 'POST') {
    try {
      const filePath = path.join(process.cwd(), 'public', 'products.json');
      fs.writeFileSync(filePath, JSON.stringify(req.body, null, 2));
      res.status(200).json({ message: 'File saved' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to save file' });
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' });
  }
}