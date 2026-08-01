// Minimal stateless HS256 JWT sign/verify, used only by IdentityComponent.
// No external service or network resource is involved: the signing secret
// is generated in-process at boot and lives only for the server's lifetime.

const crypto = require('crypto');

const SECRET = crypto.randomBytes(32);

function base64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64urlToBuffer(str) {
  let padded = str.replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4) padded += '=';
  return Buffer.from(padded, 'base64');
}

function sign(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const data = `${base64url(Buffer.from(JSON.stringify(header)))}.${base64url(Buffer.from(JSON.stringify(payload)))}`;
  const sig = base64url(crypto.createHmac('sha256', SECRET).update(data).digest());
  return `${data}.${sig}`;
}

function verify(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [encHeader, encPayload, sig] = parts;
  const data = `${encHeader}.${encPayload}`;
  const expected = base64url(crypto.createHmac('sha256', SECRET).update(data).digest());
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(base64urlToBuffer(encPayload).toString('utf8'));
  } catch {
    return null;
  }
}

exports.sign = sign;
exports.verify = verify;
