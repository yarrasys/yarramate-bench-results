const httpApi = require('./httpApi');

const port = Number(process.env.PORT) || 3000;

httpApi.createServer().listen(port, () => {
  console.log(`Conduit backend listening on port ${port}`);
});
