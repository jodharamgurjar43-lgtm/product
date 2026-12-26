import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const productsJsonPath = path.resolve(__dirname, 'src/data/productsData.json');

function attachProductsApi(middlewares) {
  middlewares.use((req, res, next) => {
    const pathname = req.url?.split('?')[0];
    if (req.method === 'GET' && pathname === '/api/products') {
      try {
        const raw = fs.readFileSync(productsJsonPath, 'utf-8');
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(raw);
      } catch (error) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: 'Failed to load products catalog' }));
      }
      return;
    }
    next();
  });
}

function localProductsApiPlugin() {
  return {
    name: 'local-products-api',
    configureServer(server) {
      attachProductsApi(server.middlewares);
    },
    configurePreviewServer(server) {
      attachProductsApi(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), localProductsApiPlugin()],
});
