import express from 'express';

const app = express();
const port = Number(process.env.PORT ?? 3003);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'order' });
});

app.listen(port, () => {
  console.log('order service listening on ' + port);
});
