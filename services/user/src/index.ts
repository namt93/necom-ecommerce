import express from 'express';

const app = express();
const port = Number(process.env.PORT ?? 3001);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'user' });
});

app.listen(port, () => {
  console.log('user service listening on ' + port);
});
