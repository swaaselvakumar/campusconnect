import crypto from 'node:crypto';
import QRCode from 'qrcode';
import { env } from '../config/env.js';

export function generateTicketCode(deptCode = 'GEN') {
  const cleanDept = String(deptCode).replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 5) || 'GEN';
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  const num = String(Math.floor(100 + Math.random() * 900));
  return `CC-${cleanDept}-${num}${rand.slice(0, 3)}`;
}

export function generateCertificateCode(prefix = 'CC', year = new Date().getFullYear()) {
  const cleanPrefix = String(prefix).replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8) || 'CC';
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${cleanPrefix}-${year}-${rand}`;
}

export function signQrToken({ eventId, studentId, ticketCode }) {
  const payload = `CC1:${eventId}:${studentId}:${ticketCode}`;
  const sig = crypto
    .createHmac('sha256', env.qrSigningSecret)
    .update(payload)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
  return `${payload}:${sig}`;
}

export function verifyQrToken(token) {
  if (!token || typeof token !== 'string') return null;
  const trimmed = token.trim();

  // Accept signed QR token format: CC1:<eventId>:<studentId>:<ticketCode>:<sig>
  const parts = trimmed.split(':');
  if (parts.length === 5 && parts[0] === 'CC1') {
    const [, eventIdStr, studentIdStr, ticketCode, providedSig] = parts;
    const eventId = Number(eventIdStr);
    const studentId = Number(studentIdStr);
    if (!Number.isInteger(eventId) || !Number.isInteger(studentId) || !ticketCode) {
      return null;
    }
    const payload = `CC1:${eventId}:${studentId}:${ticketCode}`;
    const expectedSig = crypto
      .createHmac('sha256', env.qrSigningSecret)
      .update(payload)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();

    const providedBuf = Buffer.from(providedSig.toUpperCase());
    const expectedBuf = Buffer.from(expectedSig);
    if (providedBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

    return {
      method: 'qr_camera',
      eventId,
      studentId,
      ticketCode,
      qrToken: trimmed,
    };
  }

  return null;
}

export async function generateQrDataUrl(text) {
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}

export async function generateQrBuffer(text) {
  return QRCode.toBuffer(text, {
    width: 240,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });
}
