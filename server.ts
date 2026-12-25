import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initiatePaymentHandler from './api/initiate-payment.js';
import confirmPaymentHandler from './api/confirm-payment.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

app.post('/api/initiate-payment', (req, res) => initiatePaymentHandler(req, res));
app.post('/api/confirm-payment', (req, res) => confirmPaymentHandler(req, res));

// Serve built Vite frontend in production
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Star World server running on http://0.0.0.0:${PORT}`);
});
