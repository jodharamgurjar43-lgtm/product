import fs from 'node:fs';
import path from 'node:path';

const dataPath = path.resolve(process.cwd(), 'src/data/productsData.json');

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const raw = fs.readFileSync(dataPath, 'utf-8');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(raw);
}
