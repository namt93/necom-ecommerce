import express from 'express';
import { config } from './config.js';
import { connectDb } from './db.js';

const app = express();

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'order' });
});

await connectDb();

app.listen(config.port, () => {
  console.log('order service listening on ' + config.port);
});
