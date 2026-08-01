// Minimal HS256 JWT sign/verify. No external dependency needed for a
// single-process, in-memory server; the secret only needs to be stable
// for the lifetime of one run.
const crypto = require('crypto');

const SECRET = crypto.randomBytes(32);

function base64url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlDecode(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  return Buffer.from(padded + pad, 'base64');
}

function sign(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerEnc = base64url(JSON.stringify(header));
  const payloadEnc = base64url(JSON.stringify(payload));
  const data = `${headerEnc}.${payloadEnc}`;
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest();
  return `${data}.${base64url(sig)}`;
}

function verify(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerEnc, payloadEnc, sigEnc] = parts;
  const data = `${headerEnc}.${payloadEnc}`;
  const expectedSig = crypto.createHmac('sha256', SECRET).update(data).digest();
  const actualSig = base64urlDecode(sigEnc);
  if (expectedSig.length !== actualSig.length || !crypto.timingSafeEqual(expectedSig, actualSig)) {
    return null;
  }
  try {
    return JSON.parse(base64urlDecode(payloadEnc).toString('utf8'));
  } catch {
    return null;
  }
}

module.exports = { sign, verify };
