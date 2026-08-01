'use strict';

const http = require('http');
const { handleRequest } = require('./gateway/router');

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

const server = http.createServer((req, res) => {
  handleRequest(req, res);
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Conduit backend listening on port ${PORT}`);
});
