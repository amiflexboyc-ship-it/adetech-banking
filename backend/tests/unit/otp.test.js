import assert from 'node:assert/strict';
import test from 'node:test';
import { hashOTP, verifyOTP } from '../../src/utils/generateOTP.js';

process.env.JWT_SECRET = 'test-only-secret-with-sufficient-length-123456';

test('verification accepts a matching hashed OTP and rejects a different one', () => {
  const hashedOtp = hashOTP('123456');
  const expiresAt = new Date(Date.now() + 60_000);

  assert.equal(verifyOTP('123456', hashedOtp, expiresAt).valid, true);
  assert.equal(verifyOTP('654321', hashedOtp, expiresAt).valid, false);
});

test('verification rejects expired or invalid-expiry OTPs', () => {
  const hashedOtp = hashOTP('123456');

  assert.equal(verifyOTP('123456', hashedOtp, new Date(Date.now() - 1)).valid, false);
  assert.equal(verifyOTP('123456', hashedOtp, 'not-a-date').valid, false);
});

test('verification remains compatible with un-hashed legacy OTP values', () => {
  assert.equal(verifyOTP('123456', '123456').valid, true);
  assert.equal(verifyOTP('654321', '123456').valid, false);
});
