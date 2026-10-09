import express from 'express';
import { config } from './config.js';
import { connectDb } from './db.js';

const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'product' });
});

await connectDb();

app.listen(config.port, () => {
  console.log('product service listening on ' + config.port);
});
