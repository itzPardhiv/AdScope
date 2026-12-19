import http from 'node:http';
import { handleApiRequest } from './api.ts';

const PORT = Number(process.env.PORT ?? 3001);

const server = http.createServer((req, res) => {
  handleApiRequest(req, res).catch((err) => {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal server error' }));
  });
});

server.listen(PORT, () => {
  console.log(`AdScope API listening on http://localhost:${PORT}`);
});
