import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import User from '../models/User.js';
import Account from '../models/Account.js';
import db from '../config/db.js';
import { firebaseAdminAuth } from '../config/firebaseAdmin.js';

export const sanitizeUser = (user) => {
  if (!user) return null;

  const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  safeUser.id = safeUser.userId || safeUser.id;
  delete safeUser._id;
  delete safeUser.__v;
  delete safeUser.userId;
  delete safeUser.firebaseUid;
  delete safeUser.password;
  delete safeUser.transactionPin;
  delete safeUser.verificationOTP;
  delete safeUser.otpExpiresAt;
  delete safeUser.transferOTP;
  delete safeUser.transferOTPExpiresAt;
  delete safeUser.lastTransferOTPSentAt;
  return safeUser;
};

const getOrCreateFirebaseUser = async (claims) => {
  const uid = claims.uid;
  const email = String(claims.email || '').trim().toLowerCase();
  if (!uid || !email || claims.email_verified !== true) {
    const error = new Error('A verified Firebase email is required to access banking services.');
    error.status = 403;
    throw error;
  }

  let user = await User.findOne({ firebaseUid: uid }).select('+password +transactionPin');
  if (!user) user = await User.findOne({ email }).select('+password +transactionPin');

  if (user && user.firebaseUid && user.firebaseUid !== uid) {
    const error = new Error('This banking profile is already linked to another Firebase account.');
    error.status = 403;
    throw error;
  }

  if (!user) {
    const name = String(claims.name || email.split('@')[0] || 'AdeTech Customer').trim();
    const password = await bcrypt.hash(crypto.randomBytes(48).toString('hex'), 12);
    try {
      user = await User.create({
        userId: `usr_${crypto.randomUUID()}`,
        firebaseUid: uid,
        name,
        email,
        phone: claims.phone_number || '',
        password,
        role: 'customer',
        tier: 'Tier 1 (Standard Verification)',
        emailVerified: true
      });
      let accountNumber;
      do {
        accountNumber = crypto.randomInt(1000000000, 10000000000).toString();
      } while (await Account.exists({ accountNumber }) || db.findAccountByNumber(accountNumber));
      try {
        await Account.create({
          accountId: `acc_${crypto.randomUUID()}`,
          userId: user.userId,
          accountNumber,
          accountType: 'Personal Checking Account',
          currency: 'NGN',
          balanceKobo: 0,
          ledgerBalanceKobo: 0,
          dailyLimitKobo: 100000000
        });
      } catch (accountError) {
        await User.deleteOne({ userId: user.userId });
        throw accountError;
      }
      user = await User.findOne({ userId: user.userId }).select('+password +transactionPin');
    } catch (error) {
      if (error.code === 11000) {
        user = await User.findOne({ firebaseUid: uid }).select('+password +transactionPin');
        if (!user) user = await User.findOne({ email }).select('+password +transactionPin');
      }
      if (!user) throw error;
    }
  }

  if (!user.firebaseUid || !user.emailVerified) {
    if (!user.firebaseUid) user.firebaseUid = uid;
    user.emailVerified = true;
    await user.save();
  }

  const account = await Account.findOne({ userId: user.userId });
  if (!account) {
    const error = new Error('No AdeTech banking account is linked to this Firebase user.');
    error.status = 403;
    throw error;
  }

  // Transaction and notification routes still use the legacy ledger store.
  // Mirror the verified Mongo identity/account there so every protected route
  // operates on the same userId resolved from the Firebase UID.
  let legacyUser = db.findUserById(user.userId);
  if (!legacyUser) {
    legacyUser = db.addUser({
      id: user.userId,
      userId: user.userId,
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      password: user.password,
      transactionPin: user.transactionPin || null,
      role: user.role || 'customer',
      tier: user.tier,
      createdAt: user.createdAt
    });
  } else if (!legacyUser.transactionPin && user.transactionPin) {
    db.updateUser(user.userId, { transactionPin: user.transactionPin });
  }
  if (!db.findAccountByUserId(user.userId)) {
    const accountData = account.toObject();
    db.addAccount({
      id: accountData.accountId,
      userId: user.userId,
      accountNumber: accountData.accountNumber,
      accountType: accountData.accountType,
      currency: accountData.currency,
      balance: accountData.balanceKobo / 100,
      ledgerBalance: accountData.ledgerBalanceKobo / 100,
      dailyLimit: accountData.dailyLimitKobo / 100
    });
  }

  return user;
};

const readFirebaseTokenClaims = (token) => {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return claims.firebase && (claims.user_id || claims.sub) ? claims : null;
  } catch {
    return null;
  }
};

const firebaseVerificationFailure = (error) => {
  const code = error.code || 'unknown';
  console.warn('[Auth] Firebase ID token verification failed:', code);

  if (code === 'auth/id-token-expired') {
    return {
      status: 401,
      body: { success: false, code: 'AUTH_TOKEN_EXPIRED', message: 'Firebase ID token expired. Refresh it with getIdToken(true) and retry.' }
    };
  }
  if (code === 'auth/id-token-revoked') {
    return {
      status: 401,
      body: { success: false, code: 'AUTH_TOKEN_REVOKED', message: 'Firebase session was revoked. Sign out and sign in again.' }
    };
  }
  if (code === 'FIREBASE_ADMIN_PROJECT_MISMATCH') {
    return {
      status: 503,
      body: { success: false, code, message: 'The Firebase Admin service-account project_id does not match FIREBASE_PROJECT_ID. Configure credentials from the same Firebase project as the frontend.' }
    };
  }
  if (code === 'app/invalid-credential' || code === 'auth/invalid-credential' || /application default credentials|service account|FIREBASE_PROJECT_ID/i.test(error.message || '')) {
    return {
      status: 503,
      body: { success: false, code: 'FIREBASE_ADMIN_NOT_CONFIGURED', message: 'Firebase Admin credentials are unavailable. Configure a service account for the same Firebase project and restart the backend.' }
    };
  }
  if (code === 'auth/argument-error') {
    return {
      status: 401,
      body: { success: false, code: 'AUTH_TOKEN_MALFORMED', firebaseCode: code, message: 'Firebase Admin could not decode the bearer value as an ID token. Send the result of auth.currentUser.getIdToken(true), not a Firebase custom token or another JWT.' }
    };
  }
  if (code === 'auth/invalid-id-token') {
    return {
      status: 401,
      body: { success: false, code: 'AUTH_TOKEN_SIGNATURE_INVALID', firebaseCode: code, message: 'Firebase Admin rejected the ID token signature or claims. Confirm the Firebase project matches, and verify the deployed frontend is sending a fresh ID token.' }
    };
  }
  return {
    status: 503,
    body: { success: false, code: 'FIREBASE_VERIFICATION_UNAVAILABLE', firebaseCode: code, message: `Firebase Admin could not verify this session (${code}). Check the backend service account and Firebase project configuration.` }
  };
};

export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_TOKEN_INVALID',
      message: 'Access denied. Security authentication token required.'
    });
  }

  const firebaseClaims = readFirebaseTokenClaims(token);
  if (!firebaseClaims) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_TOKEN_INVALID',
      message: 'Authentication requires a Firebase ID token. Sign in again.'
    });
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    return res.status(503).json({
      success: false,
      code: 'FIREBASE_ADMIN_NOT_CONFIGURED',
      message: 'FIREBASE_PROJECT_ID is not configured on the backend.'
    });
  }
  if (firebaseClaims.aud !== projectId || firebaseClaims.iss !== `https://securetoken.google.com/${projectId}`) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_PROJECT_MISMATCH',
      message: `Firebase token project does not match the backend project (${projectId}). Use the matching Firebase client configuration.`
    });
  }

  let claims;
  try {
    claims = await firebaseAdminAuth.verifyIdToken(token);
  } catch (firebaseError) {
    const failure = firebaseVerificationFailure(firebaseError);
    return res.status(failure.status).json(failure.body);
  }

  if (!claims || typeof claims !== 'object' || !claims.uid) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token. Please re-authenticate.'
    });
  }

  try {
    const user = await getOrCreateFirebaseUser(claims);
    req.user = sanitizeUser(user);
    return next();
  } catch (err) {
    return next(err);
  }
};

export const adminOnly = (req, res, next) => {
  const isAdmin =
    req.user &&
    (req.user.role === 'admin' ||
      req.user.id === 'usr_001' ||
      req.user.email === 'amiflexboyc@gmail.com');

  if (!isAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden. Administrator privileges required.'
    });
  }

  next();
};
