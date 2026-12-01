import assert from 'node:assert/strict';

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, headers: res.headers, body };
}

function assertNoSensitiveFields(obj, label) {
  const forbiddenKeys = [
    'password',
    'transactionPin',
    'verificationOTP',
    'transferOTP',
    'resetPasswordOTP'
  ];
  const serialized = JSON.stringify(obj);
  for (const key of forbiddenKeys) {
    assert.equal(
      serialized.includes(`"${key}"`),
      false,
      `${label} leaked sensitive field "${key}"`
    );
  }
}

async function run() {
  const health = await request('/api/health');
  assert.equal(health.status, 200, 'Health check must return 200');
  assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(health.headers.get('x-frame-options'), 'DENY');
  assert.equal(health.headers.get('x-powered-by'), null);

  for (const protectedPath of [
    '/api/account/details',
    '/api/transactions',
    '/api/admin/overview',
    '/api/admin/customers'
  ]) {
    const unauth = await request(protectedPath);
    assert.equal(unauth.status, 401, `Unauthenticated GET ${protectedPath} must return 401`);
  }

  const badJwt = await request('/api/account/details', {
    headers: { Authorization: 'Bearer invalid.tampered.token' }
  });
  assert.equal(badJwt.status, 401, 'Tampered JWT must return 401');

  const regEmail = `sectest_${Date.now()}@example.com`;
  const reg = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: 'Security Test User',
      email: regEmail,
      phone: '08012345678',
      password: 'Password123!'
    })
  });
  assert.equal(reg.status, 201, 'Test user registration must succeed');
  assertNoSensitiveFields(reg.body.user, 'Register user response');

  const userToken = reg.body.token;
  assert.ok(userToken, 'User token must be issued');
  assert.equal(reg.body.account.balance, 0, 'New account balance must not be fabricated');
  const unverifiedLogin = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: regEmail, password: 'Password123!' })
  });
  assert.equal(unverifiedLogin.status, 403, 'Unverified customers must verify email before login');

  const registeredAccount = await request('/api/account/details', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert.equal(registeredAccount.status, 200, 'New customer account must be persisted');
  assert.equal(registeredAccount.body.account.accountNumber, reg.body.account.accountNumber);
  assert.equal(registeredAccount.body.account.balance, 0);

  for (const adminPath of ['/api/admin/overview', '/api/admin/customers', '/api/admin/settings']) {
    const nonAdmin = await request(adminPath, {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert.equal(nonAdmin.status, 403, `Non-admin GET ${adminPath} must return 403`);
  }

  const adminLogin = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: 'amiflexboyc@gmail.com',
      password: 'AdeTech@2026'
    })
  });
  assert.equal(adminLogin.status, 200, 'Admin login must succeed');
  assertNoSensitiveFields(adminLogin.body.user, 'Admin login response');
  const adminToken = adminLogin.body.token;

  const adminOverview = await request('/api/admin/overview', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(adminOverview.status, 200, 'Admin overview must return 200 for admin');

  const adminCustomers = await request('/api/admin/customers', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(adminCustomers.status, 200, 'Admin customers must return 200 for admin');
  assertNoSensitiveFields(adminCustomers.body.customers, 'Admin customers response');

  const beforeDetails = await request('/api/account/details', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const initialBalance = beforeDetails.body.account.balance;

  const wrongPinTransfer = await request('/api/transactions/transfer', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      recipientAccountNumber: reg.body.account.accountNumber,
      recipientBank: 'AdeTech Banking',
      amount: 1000,
      pin: '9999',
      otp: '000000'
    })
  });
  assert.equal(wrongPinTransfer.status, 401, 'Wrong PIN transfer must return 401');

  const negativeTransfer = await request('/api/transactions/transfer', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      recipientAccountNumber: reg.body.account.accountNumber,
      recipientBank: 'AdeTech Banking',
      amount: -5000,
      pin: '1234',
      otp: '000000'
    })
  });
  assert.equal(negativeTransfer.status, 400, 'Negative amount transfer must return 400');

  const overBalanceTransfer = await request('/api/transactions/transfer', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      recipientAccountNumber: reg.body.account.accountNumber,
      recipientBank: 'AdeTech Banking',
      amount: initialBalance + 1000000,
      pin: '1234',
      otp: '000000'
    })
  });
  assert.equal(overBalanceTransfer.status, 400, 'Over-balance transfer must return 400');

  const afterDetails = await request('/api/account/details', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(
    afterDetails.body.account.balance,
    initialBalance,
    'Balance must remain unchanged after failed transfers'
  );

  console.log('ALL SECURITY TESTS PASSED (100%)');
}

run().catch((err) => {
  console.error('SECURITY TEST FAILED:', err);
  process.exit(1);
});
