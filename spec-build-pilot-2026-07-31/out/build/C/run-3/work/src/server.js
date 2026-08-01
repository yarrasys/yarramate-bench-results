'use strict';

const http = require('http');
const gateway = require('./api-gateway');

const PORT = parseInt(process.env.PORT, 10) || 3000;

const server = http.createServer((req, res) => {
  gateway.handle(req, res).catch((err) => {
    console.error(err);
    try {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ errors: { server: ['internal error'] } }));
    } catch {
      // response already sent
    }
  });
});

server.listen(PORT, () => {
  console.log(`Conduit backend listening on port ${PORT}`);
});

module.exports = server;
