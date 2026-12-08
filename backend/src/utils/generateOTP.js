import crypto from 'crypto';
import { getJwtSecret } from '../config/security.js';

export const hashOTP = (otp) =>
  `hmac-sha256:${crypto
    .createHmac('sha256', getJwtSecret())
    .update('adetech:otp:v1:')
    .update(String(otp).trim())
    .digest('hex')}`;

export const generateOTP = (length = 6) => {
  if (length <= 0) {
    throw new Error('OTP length must be greater than zero.');
  }

  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;

  const otpNumber = crypto.randomInt(min, max + 1);
  return otpNumber.toString();
};

export const generateOTPWithExpiry = (length = 6, validityMinutes = 10) => {
  const otp = generateOTP(length);
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + validityMinutes * 60 * 1000);

  return {
    otp,
    expiresAt,
    createdAt
  };
};

export const verifyOTP = (enteredOTP, storedOTP, expiresAt) => {
  if (!enteredOTP || !storedOTP) {
    return { valid: false, reason: 'OTP code is required.' };
  }

  if (expiresAt) {
    const expiryTime = new Date(expiresAt).getTime();
    if (!Number.isFinite(expiryTime) || Date.now() > expiryTime) {
      return { valid: false, reason: 'OTP has expired. Please request a new code.' };
    }
  }

  const entered = String(enteredOTP).trim();
  const stored = String(storedOTP).trim();
  let matches = false;

  if (stored.startsWith('hmac-sha256:')) {
    const enteredHash = Buffer.from(hashOTP(entered).slice('hmac-sha256:'.length), 'hex');
    const storedHex = stored.slice('hmac-sha256:'.length);
    if (/^[a-f\d]{64}$/i.test(storedHex)) {
      const storedHash = Buffer.from(storedHex, 'hex');
      matches = crypto.timingSafeEqual(enteredHash, storedHash);
    }
  } else if (stored.startsWith('sha256:')) {
    const enteredHash = Buffer.from(
      crypto.createHash('sha256').update(entered).digest('hex'),
      'hex'
    );
    const storedHex = stored.slice('sha256:'.length);
    if (/^[a-f\d]{64}$/i.test(storedHex)) {
      const storedHash = Buffer.from(storedHex, 'hex');
      matches = crypto.timingSafeEqual(enteredHash, storedHash);
    }
  } else {
    const enteredBuffer = Buffer.from(entered);
    const storedBuffer = Buffer.from(stored);
    matches =
      enteredBuffer.length === storedBuffer.length &&
      crypto.timingSafeEqual(enteredBuffer, storedBuffer);
  }

  if (!matches) {
    return { valid: false, reason: 'Invalid OTP code.' };
  }

  return { valid: true };
};

export default generateOTP;
