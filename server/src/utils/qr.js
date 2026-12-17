const crypto = require('crypto');
const QRCode = require('qrcode');

const getQrSecret = () => {
  if (!process.env.QR_SECRET) {
    throw new Error('QR_SECRET environment variable is not set');
  }
  return process.env.QR_SECRET;
};

/**
 * Generates a compact signed token: base64url(payload).hmac_sha256_hex
 */
const signQrToken = ({ ticketId, eventId, userId }) => {
  const payload = Buffer.from(
    JSON.stringify({ ticketId, eventId: String(eventId), userId: String(userId) })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getQrSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
};

/**
 * Verifies signature using timingSafeEqual and returns parsed payload or null.
 */
const verifyQrToken = (token) => {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getQrSecret())
    .update(payload)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
};

const generateQrDataUrl = (qrToken) =>
  QRCode.toDataURL(qrToken, {
    width: 320,
    margin: 2,
    color: { dark: '#1B2A5C', light: '#FFFFFF' },
  });

const generateQrBuffer = (qrToken) =>
  QRCode.toBuffer(qrToken, {
    width: 320,
    margin: 2,
    color: { dark: '#1B2A5C', light: '#FFFFFF' },
  });

module.exports = {
  signQrToken,
  verifyQrToken,
  generateQrDataUrl,
  generateQrBuffer,
};
