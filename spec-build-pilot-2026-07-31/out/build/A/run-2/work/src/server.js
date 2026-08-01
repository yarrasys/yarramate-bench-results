const http = require('http');
const { URL } = require('url');

const { matchRoute } = require('./router');
const authMiddleware = require('./middleware/authMiddleware');
const rateLimitMiddleware = require('./middleware/rateLimitMiddleware');
const auditInterceptor = require('./audit/auditInterceptor');
const { mapError, buildEnvelope } = require('./errors/errorMapper');
const { UnauthorizedError } = require('./errors/domainErrors');

// Wire the one place Article Service is allowed to reach Comment Service:
// cleanup of an article's comments when the article itself is deleted.
const articleService = require('./services/articleService');
const commentService = require('./services/commentService');
articleService.setCommentService(commentService);

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function parseJson(raw) {
  if (!raw || !raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function send(res, status, body) {
  if (body === null || body === undefined) {
    res.writeHead(status);
    res.end();
    return;
  }
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(payload);
}

async function handleRequest(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const match = matchRoute(req.method, url.pathname);

  if (!match) {
    send(res, 404, buildEnvelope({ resource: ['not found'] }));
    return;
  }

  const { route, params } = match;
  const query = Object.fromEntries(url.searchParams.entries());
  const raw = await readBody(req);
  const body = parseJson(raw);

  const { userId, token } = authMiddleware.resolve(req.headers);

  try {
    if (route.requiresAuth && userId == null) {
      throw new UnauthorizedError('token', 'is missing');
    }

    if (!rateLimitMiddleware.checkAndRecord(userId, req.method)) {
      send(res, 429, rateLimitMiddleware.rateLimitBody());
      return;
    }

    const ctx = { params, query, body, userId, token };
    const result = route.handler(ctx);

    auditInterceptor.maybeRecord({
      routeName: route.name,
      params,
      actorId: userId,
      status: result.status,
      body: result.body,
    });

    send(res, result.status, result.body);
  } catch (err) {
    const { status, body: errorBody } = mapError(err);
    send(res, status, errorBody);
  }
}

const PORT = parseInt(process.env.PORT, 10) || 3000;

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch(() => {
    send(res, 500, buildEnvelope({ server: ['internal error'] }));
  });
});

server.listen(PORT, () => {
  console.log(`Conduit backend listening on port ${PORT}`);
});

module.exports = server;
