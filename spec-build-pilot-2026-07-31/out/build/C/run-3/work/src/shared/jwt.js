'use strict';

// Minimal HS256 JWT sign/verify. No external dependency, no network use —
// the signing secret is generated once per process at startup.
const crypto = require('crypto');

const SECRET = crypto.randomBytes(32).toString('hex');

function base64url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function sign(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerPart = base64url(JSON.stringify(header));
  const payloadPart = base64url(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const sig = base64url(crypto.createHmac('sha256', SECRET).update(data).digest());
  return `${data}.${sig}`;
}

function verify(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, sig] = parts;
  const data = `${headerPart}.${payloadPart}`;
  const expected = base64url(crypto.createHmac('sha256', SECRET).update(data).digest());
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    return JSON.parse(Buffer.from(payloadPart, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

module.exports = { sign, verify };
