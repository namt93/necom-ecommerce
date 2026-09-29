import express from 'express';

const app = express();
const port = Number(process.env.PORT ?? 3002);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'product' });
});

app.listen(port, () => {
  console.log('product service listening on ' + port);
});
