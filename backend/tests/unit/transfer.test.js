import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import bcrypt from 'bcryptjs';
import transactionRoutes from '../../src/routes/transactionRoutes.js';
import paystackService from '../../src/services/paystackService.js';
import db from '../../src/config/db.js';
import User from '../../src/models/User.js';
import Account from '../../src/models/Account.js';
import { firebaseAdminAuth } from '../../src/config/firebaseAdmin.js';

const TEST_PROJECT_ID = 'banking-6e05a';

const app = express();
app.use(express.json());
app.use('/api/transactions', transactionRoutes);

function createAuthHeader(userId = 'usr_test_transfer') {
  const payload = Buffer.from(JSON.stringify({
    firebase: { sign_in_provider: 'password' },
    user_id: userId,
    aud: TEST_PROJECT_ID,
    iss: `https://securetoken.google.com/${TEST_PROJECT_ID}`
  })).toString('base64url');
  const token = `header.${payload}.signature`;
  return `Bearer ${token}`;
}

function installFirebaseTestAuth() {
  const previousProjectId = process.env.FIREBASE_PROJECT_ID;
  const previousVerifyIdToken = firebaseAdminAuth.verifyIdToken;
  const previousUserFindOne = User.findOne;
  const previousAccountFindOne = Account.findOne;
  process.env.FIREBASE_PROJECT_ID = TEST_PROJECT_ID;

  firebaseAdminAuth.verifyIdToken = async (token) => {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return {
      uid: payload.user_id,
      email: `${payload.user_id}@test.local`,
      email_verified: true,
      name: 'Test User'
    };
  };
  User.findOne = (criteria = {}) => {
    const userId = criteria.firebaseUid || criteria.userId;
    const record = db.data.users.find(
      (user) =>
        user.userId === userId ||
        user.id === userId ||
        (criteria.email && user.email === criteria.email)
    );
    const user = record && criteria.firebaseUid
      ? {
          ...record,
          firebaseUid: criteria.firebaseUid,
          emailVerified: true,
          toObject() {
            const { toObject, save, ...plainUser } = this;
            return plainUser;
          },
          async save() {}
        }
      : record;
    const result = Promise.resolve(user || null);
    return {
      select: () => result,
      then: result.then.bind(result),
      catch: result.catch.bind(result)
    };
  };
  Account.findOne = async ({ userId }) => {
    const record = db.findAccountByUserId(userId);
    const account = record
      ? {
          accountId: record.id,
          userId: record.userId,
          accountNumber: record.accountNumber,
          accountType: record.accountType || 'Personal Checking Account',
          currency: record.currency || 'NGN',
          balanceKobo: (record.balance || 0) * 100,
          ledgerBalanceKobo: (record.ledgerBalance || 0) * 100,
          dailyLimitKobo: (record.dailyLimit || 1000000) * 100
        }
      : {
          accountId: `acc_${userId}`,
          userId,
          accountNumber: '0000000001',
          accountType: 'Personal Checking Account',
          currency: 'NGN',
          balanceKobo: 0,
          ledgerBalanceKobo: 0,
          dailyLimitKobo: 100000000
        };
    return { toObject: () => account };
  };

  return () => {
    firebaseAdminAuth.verifyIdToken = previousVerifyIdToken;
    User.findOne = previousUserFindOne;
    Account.findOne = previousAccountFindOne;
    if (previousProjectId === undefined) delete process.env.FIREBASE_PROJECT_ID;
    else process.env.FIREBASE_PROJECT_ID = previousProjectId;
  };
}

async function withServer(fn) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('supported-banks excludes Paystack Sandbox Test Bank and keeps Nigerian banks', async () => {
  const originalData = JSON.parse(JSON.stringify(db.data));
  const restoreFirebaseAuth = installFirebaseTestAuth();
  const userId = 'usr_test_banks';
  db.data.users.push({ id: userId, userId, name: 'Test User', email: 'banks@test.local' });

  try {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/transactions/supported-banks`, {
        headers: { Authorization: createAuthHeader(userId) }
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.ok(Array.isArray(body.banks) && body.banks.length > 0);
      assert.equal(
        body.banks.some((b) => b.code === '001' || b.isTestBank || /sandbox/i.test(b.name)),
        false
      );
      assert.equal(typeof paystackService.resolveAccountNumber, 'undefined');
    });
  } finally {
    restoreFirebaseAuth();
    db.data = originalData;
  }
});

test('POST /verify-account endpoint is removed', async () => {
  const originalData = JSON.parse(JSON.stringify(db.data));
  const restoreFirebaseAuth = installFirebaseTestAuth();
  const userId = 'usr_test_noverify';
  db.data.users.push({ id: userId, userId, name: 'Test User', email: 'noverify@test.local' });

  try {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/transactions/verify-account`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: createAuthHeader(userId)
        },
        body: JSON.stringify({ accountNumber: '0123456789', recipientBank: 'GTBank' })
      });
      assert.equal(res.status, 404);
    });
  } finally {
    restoreFirebaseAuth();
    db.data = originalData;
  }
});

test('transfer strictly validates 10-digit account numbers, PIN, OTP, balance, and idempotency without name lookup', async () => {
  const originalData = JSON.parse(JSON.stringify(db.data));
  const originalSave = db.save.bind(db);
  const restoreFirebaseAuth = installFirebaseTestAuth();
  db.save = () => {};

  const userId = 'usr_test_transfer';
  const hashedPin = await bcrypt.hash('1234', 10);
  db.data.users.push({
    id: userId,
    userId,
    name: 'Transfer Tester',
    email: 'transfer@test.local',
    transactionPin: hashedPin,
    transferOTP: '654321',
    transferOTPExpiresAt: new Date(Date.now() + 600_000).toISOString()
  });
  db.data.accounts.push({
    id: 'acc_test_transfer',
    userId,
    accountNumber: '0909998887',
    balance: 50000,
    ledgerBalance: 50000
  });

  try {
    await withServer(async (baseUrl) => {
      const auth = createAuthHeader(userId);

      for (const badAccount of ['123456789', '12345678901', '12345abc90', ' 123456789', '12345 6789', '1234-56789']) {
        const res = await fetch(`${baseUrl}/api/transactions/transfer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth },
          body: JSON.stringify({
            recipientAccountNumber: badAccount,
            recipientBank: 'AdeTech Banking',
            bankCode: '090',
            amount: 1000,
            pin: '1234',
            otp: '654321'
          })
        });
        assert.equal(res.status, 400, `Expected 400 for invalid account "${badAccount}"`);
      }

      const wrongPin = await fetch(`${baseUrl}/api/transactions/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: auth },
        body: JSON.stringify({
          recipientAccountNumber: '1234567890',
          recipientBank: 'AdeTech Banking',
          bankCode: '090',
          amount: 1000,
          pin: '0000',
          otp: '654321'
        })
      });
      assert.equal(wrongPin.status, 401);

      const wrongOtp = await fetch(`${baseUrl}/api/transactions/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: auth },
        body: JSON.stringify({
          recipientAccountNumber: '1234567890',
          recipientBank: 'AdeTech Banking',
          bankCode: '090',
          amount: 1000,
          pin: '1234',
          otp: '000000'
        })
      });
      assert.equal(wrongOtp.status, 400);

      assert.equal(db.findAccountByUserId(userId).balance, 50000);

      const idempotencyKey = 'IDEMP-TEST-1001';
      const successRes = await fetch(`${baseUrl}/api/transactions/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: auth },
        body: JSON.stringify({
          recipientAccountNumber: '1234567890',
          recipientBank: 'AdeTech Banking',
          bankCode: '090',
          amount: 2500,
          narration: 'Rent share',
          pin: '1234',
          otp: '654321',
          idempotencyKey
        })
      });
      assert.equal(successRes.status, 200);
      const body = await successRes.json();
      assert.equal(body.success, true);
      assert.equal(body.newBalance, 47500);
      assert.equal(body.transaction.recipientAccountNumber, '1234567890');
      assert.equal(body.transaction.recipientBank, 'AdeTech Banking');
      assert.ok(body.transaction.reference);

      const replayRes = await fetch(`${baseUrl}/api/transactions/transfer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: auth },
        body: JSON.stringify({
          recipientAccountNumber: '1234567890',
          recipientBank: 'AdeTech Banking',
          bankCode: '090',
          amount: 2500,
          pin: '1234',
          otp: '654321',
          idempotencyKey
        })
      });
      assert.equal(replayRes.status, 200);
      const replayBody = await replayRes.json();
      assert.equal(replayBody.newBalance, 47500);
    });
  } finally {
    restoreFirebaseAuth();
    db.save = originalSave;
    db.data = originalData;
  }
});

test('withdrawal records a failed attempt when Paystack is not configured without debiting balance', async () => {
  const originalData = JSON.parse(JSON.stringify(db.data));
  const originalSave = db.save.bind(db);
  const restoreFirebaseAuth = installFirebaseTestAuth();
  const originalHasSecretKey = paystackService.hasSecretKey;
  db.save = () => {};
  paystackService.hasSecretKey = () => false;
  const userId = 'usr_test_withdraw_no_provider';
  db.data.users.push({
    id: userId, userId, name: 'Withdrawal Tester', email: 'withdraw@test.local',
    transactionPin: await bcrypt.hash('4321', 10), transferOTP: '123456',
    transferOTPExpiresAt: new Date(Date.now() + 600_000).toISOString()
  });
  db.data.accounts.push({ id: 'acc_test_withdraw_no_provider', userId, balance: 50000, ledgerBalance: 50000 });
  try {
    await withServer(async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/transactions/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: createAuthHeader(userId) },
        body: JSON.stringify({ recipientAccountNumber: '0123456789', recipientBank: 'GTBank', bankCode: '058', amount: 1000, pin: '4321', otp: '123456', idempotencyKey: 'WD-TEST-NO-PROVIDER' })
      });
      assert.equal(response.status, 503);
      const body = await response.json();
      assert.equal(body.success, false);
      assert.equal(body.transaction.status, 'failed');
      assert.match(body.message, /PAYSTACK_SECRET_KEY/);
      assert.equal(db.findAccountByUserId(userId).balance, 50000);
      assert.equal(db.getTransactionsByUserId(userId).find(t => t.idempotencyKey === 'WD-TEST-NO-PROVIDER').status, 'failed');
    });
  } finally {
    restoreFirebaseAuth();
    db.save = originalSave;
    paystackService.hasSecretKey = originalHasSecretKey;
    db.data = originalData;
  }
});
