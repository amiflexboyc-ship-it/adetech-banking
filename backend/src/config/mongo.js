import mongoose from 'mongoose';
import db from './db.js';
import Account from '../models/Account.js';
import User from '../models/User.js';
import { hashOTP } from '../utils/generateOTP.js';

const getMongoUri = () => {
  const configuredUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (configuredUri) return configuredUri;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI must be configured in production.');
  }

  return 'mongodb://127.0.0.1:27017/adetech_banking_dev';
};

export async function connectMongo() {
  try {
    await mongoose.connect(getMongoUri(), {
      serverSelectionTimeoutMS: 10000
    });

    console.log('MongoDB connected successfully');

    await Promise.all([User.init(), Account.init()]);

    console.log('MongoDB models initialized successfully');

  } catch (error) {
    console.error('MongoDB connection failed:', error.message);
    throw error;
  }
}

export async function migrateLegacyCustomers(legacyData = db.data) {
  const legacyUsers = Array.isArray(legacyData?.users) ? legacyData.users : [];
  const legacyAccounts = Array.isArray(legacyData?.accounts) ? legacyData.accounts : [];

  for (const legacyUser of legacyUsers) {
    if (!legacyUser.id || !legacyUser.name || !legacyUser.email || !legacyUser.password) {
      throw new Error('Legacy customer data is incomplete; MongoDB migration was stopped.');
    }

    const userId = String(legacyUser.id);
    const email = String(legacyUser.email).trim().toLowerCase();
    let user = await User.findOne({ userId });

    if (!user) {
      user = await User.create({
        userId,
        name: String(legacyUser.name).trim(),
        email,
        phone: legacyUser.phone || '',
        password: legacyUser.password,
        role: legacyUser.role || (userId === 'usr_001' ? 'admin' : 'customer'),
        tier: legacyUser.tier || 'Tier 1 (Standard Verification)',
        emailVerified: legacyUser.emailVerified !== false,
        verificationOTP: legacyUser.verificationOTP ? hashOTP(legacyUser.verificationOTP) : null,
        otpExpiresAt: legacyUser.otpExpiresAt || null,
        resetPasswordOTP: legacyUser.resetPasswordOTP ? hashOTP(legacyUser.resetPasswordOTP) : null,
        resetPasswordExpiresAt: legacyUser.resetPasswordExpiresAt || null,
        transactionPin: legacyUser.transactionPin || null,
        bvnVerified: Boolean(legacyUser.bvnVerified),
        ninVerified: Boolean(legacyUser.ninVerified),
        createdAt: legacyUser.createdAt || new Date()
      });
    } else if (user.email !== email) {
      throw new Error('Legacy customer identity conflicts with an existing MongoDB record.');
    }

    const legacyAccount = legacyAccounts.find((account) => String(account.userId) === userId);
    if (!legacyAccount && !(await Account.exists({ userId }))) {
      throw new Error(`Legacy account is missing for customer ${userId}; MongoDB migration was stopped.`);
    }
    if (!legacyAccount || await Account.exists({ userId })) continue;

    const balance = Number(legacyAccount.balance || 0);
    const ledgerBalance = Number(legacyAccount.ledgerBalance ?? balance);
    const dailyLimit = Number(legacyAccount.dailyLimit || 0);
    if (![balance, ledgerBalance, dailyLimit].every((amount) => Number.isFinite(amount) && amount >= 0)) {
      throw new Error('Legacy account data contains an invalid balance; MongoDB migration was stopped.');
    }

    await Account.create({
      accountId: String(legacyAccount.id || `acc_${userId}`),
      userId,
      accountNumber: String(legacyAccount.accountNumber),
      accountType: String(legacyAccount.accountType || 'Personal Checking Account'),
      currency: String(legacyAccount.currency || 'NGN'),
      balanceKobo: Math.round(balance * 100),
      ledgerBalanceKobo: Math.round(ledgerBalance * 100),
      dailyLimitKobo: Math.round(dailyLimit * 100),
      status: 'active'
    });
  }
}

export async function disconnectMongo() {
  await mongoose.disconnect();
}

export default { connectMongo, migrateLegacyCustomers, disconnectMongo };
