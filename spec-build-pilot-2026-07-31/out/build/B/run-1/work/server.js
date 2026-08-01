'use strict';

const { createServer } = require('./src/api-gateway');

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

createServer().listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Conduit backend listening on port ${PORT}`);
});
