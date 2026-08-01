'use strict';

const crypto = require('crypto');

// Process-local signing secret. Tokens don't need to survive a restart
// (see run.sh / task requirements: persistence across restarts is not required).
const SECRET = crypto.randomBytes(32);

function base64url(buf) {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64urlDecode(str) {
  let s = str.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return Buffer.from(s, 'base64');
}

function sign(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const headerPart = base64url(JSON.stringify(header));
  const payloadPart = base64url(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const signature = crypto.createHmac('sha256', SECRET).update(data).digest();
  return `${data}.${base64url(signature)}`;
}

function verify(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerPart, payloadPart, signaturePart] = parts;
  const data = `${headerPart}.${payloadPart}`;
  const expectedSignature = crypto.createHmac('sha256', SECRET).update(data).digest();
  const actualSignature = base64urlDecode(signaturePart);
  if (expectedSignature.length !== actualSignature.length) return null;
  if (!crypto.timingSafeEqual(expectedSignature, actualSignature)) return null;
  try {
    return JSON.parse(base64urlDecode(payloadPart).toString('utf8'));
  } catch {
    return null;
  }
}

module.exports = { sign, verify };
