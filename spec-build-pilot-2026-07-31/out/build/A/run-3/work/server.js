'use strict';

const http = require('http');
const { handleRequest } = require('./src/httpRouter');

const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Unhandled error', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ errors: { server: ['internal error'] } }));
    }
  });
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Conduit backend listening on port ${PORT}`);
});
