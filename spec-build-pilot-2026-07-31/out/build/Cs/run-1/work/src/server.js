const http = require('http');
const apiGateway = require('./apiGateway');

const PORT = Number.parseInt(process.env.PORT, 10) || 3000;

const server = http.createServer((req, res) => {
  apiGateway.handleRequest(req, res);
});

server.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Conduit backend listening on port ${PORT}`);
});
