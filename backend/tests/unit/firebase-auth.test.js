import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import accountRoutes from '../../src/routes/accountRoutes.js';
import transactionRoutes from '../../src/routes/transactionRoutes.js';
import { firebaseAdminAuth } from '../../src/config/firebaseAdmin.js';

const app = express();
app.use(express.json());
app.use('/api/account', accountRoutes);
app.use('/api/transactions', transactionRoutes);

test('banking routes reject missing Firebase bearer tokens', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const cases = [
      ['GET', '/api/account/details'],
      ['GET', '/api/transactions/supported-banks'],
      ['GET', '/api/transactions/pin-status'],
      ['POST', '/api/transactions/send-otp']
    ];
    for (const [method, path] of cases) {
      const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: method === 'POST' ? { 'Content-Type': 'application/json' } : {},
        ...(method === 'POST' ? { body: '{}' } : {})
      });
      assert.equal(response.status, 401, `${method} ${path} must require authentication`);
      assert.equal((await response.json()).code, 'AUTH_TOKEN_INVALID');
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('banking routes reject legacy JWTs instead of accepting them as sessions', async () => {
  const previousJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only-secret-with-sufficient-length-123456';
  const legacyToken = jwt.sign(
    { id: 'usr_legacy_session' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const response = await fetch(`${baseUrl}/api/account/details`, {
      headers: { Authorization: `Bearer ${legacyToken}` }
    });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'AUTH_TOKEN_INVALID');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  }
});

test('banking routes pass Firebase ID tokens to Firebase Admin verification', async () => {
  const previousProjectId = process.env.FIREBASE_PROJECT_ID;
  const previousVerifyIdToken = firebaseAdminAuth.verifyIdToken;
  process.env.FIREBASE_PROJECT_ID = 'banking-6e05a';
  let verifiedToken;
  firebaseAdminAuth.verifyIdToken = async (token) => {
    verifiedToken = token;
    const error = new Error('Rejected test token');
    error.code = 'auth/invalid-id-token';
    throw error;
  };
  const payload = Buffer.from(JSON.stringify({
    firebase: { sign_in_provider: 'password' },
    user_id: 'firebase-user',
    aud: process.env.FIREBASE_PROJECT_ID,
    iss: `https://securetoken.google.com/${process.env.FIREBASE_PROJECT_ID}`
  })).toString('base64url');
  const firebaseToken = `header.${payload}.signature`;
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const response = await fetch(`${baseUrl}/api/account/details`, {
      headers: { Authorization: `Bearer ${firebaseToken}` }
    });
    assert.equal(response.status, 401);
    assert.equal((await response.json()).code, 'AUTH_TOKEN_SIGNATURE_INVALID');
    assert.equal(verifiedToken, firebaseToken);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    firebaseAdminAuth.verifyIdToken = previousVerifyIdToken;
    if (previousProjectId === undefined) delete process.env.FIREBASE_PROJECT_ID;
    else process.env.FIREBASE_PROJECT_ID = previousProjectId;
  }
});
