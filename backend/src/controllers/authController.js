import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import db from '../config/db.js';
import Account from '../models/Account.js';
import User from '../models/User.js';
import { generateOTPWithExpiry, hashOTP, verifyOTP } from '../utils/generateOTP.js';
import emailService from '../services/emailService.js';
import { sanitizeUser } from '../middleware/authMiddleware.js';
import { getJwtSecret } from '../config/security.js';

const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

const generateAccountNumber = () => {
  return crypto.randomInt(1000000000, 10000000000).toString();
};

const isSmtpConfigured = () =>
  Boolean(
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
      (process.env.EMAIL_USER && process.env.EMAIL_PASS)
  );

export const authController = {

  register: async (req, res) => {
    try {
      const { name, email, phone, password } = req.body || {};

      if (
        typeof name !== 'string' ||
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        !name.trim() ||
        !email.trim() ||
        !password
      ) {
        return res.status(400).json({
          success: false,
          message: 'Full name, email address, and password are required.'
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Password must be at least 6 characters in length.'
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existingUser = await User.exists({ email: normalizedEmail });
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists. Please log in.'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const { otp, expiresAt } = generateOTPWithExpiry(6, 10);
      const userId = `usr_${crypto.randomUUID()}`;
      const token = generateToken(userId);
      const newUser = await User.create({
        userId,
        name: name.trim(),
        email: normalizedEmail,
        phone: typeof phone === 'string' ? phone.trim() : '',
        password: hashedPassword,
        role: 'customer',
        tier: 'Tier 1 (Standard Verification)',
        emailVerified: false,
        verificationOTP: hashOTP(otp),
        otpExpiresAt: expiresAt,
        transactionPin: null,
        bvnVerified: false,
        ninVerified: false,
      });

      let newAccount;
      try {
        newAccount = await Account.create({
          accountId: `acc_${crypto.randomUUID()}`,
          userId,
          accountNumber: generateAccountNumber(),
          accountType: 'Personal Checking Account',
          currency: 'NGN',
          balanceKobo: 0,
          ledgerBalanceKobo: 0,
          dailyLimitKobo: 100000000
        });
      } catch (accountError) {
        await User.deleteOne({ userId });
        throw accountError;
      }

      emailService.sendVerificationOTP(newUser.email, newUser.name, otp).catch((err) => {
        console.error('[Auth Controller] Error dispatching verification email:', err.message);
      });

      const safeUser = sanitizeUser(newUser);

      return res.status(201).json({
        success: true,
        message: 'Account registered successfully. A 6-digit verification code has been dispatched to your email.',
        token,
        user: safeUser,
        account: newAccount,
        ...(!isSmtpConfigured() ? { devOtp: otp } : {})
      });
    } catch (err) {
      console.error('[Auth Controller] Registration error:', err);
      if (err.code === 11000 && (err.keyPattern?.email || err.keyValue?.email)) {
        return res.status(409).json({
          success: false,
          message: 'An account with this email address already exists. Please log in.'
        });
      }
      return res.status(500).json({
        success: false,
        message: 'Server error processing customer registration.'
      });
    }
  },

  verifyEmail: async (req, res) => {
    try {
      const { email, otp } = req.body || {};

      if (typeof email !== 'string' || !email.trim() || !otp) {
        return res.status(400).json({
          success: false,
          message: 'Both registered email and 6-digit verification code are required.'
        });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+verificationOTP +otpExpiresAt');
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Account not found with the provided email address.'
        });
      }

      if (user.emailVerified) {
        return res.json({
          success: true,
          message: 'Email address is already verified. You can log in directly.'
        });
      }

      const verification = verifyOTP(otp, user.verificationOTP, user.otpExpiresAt);
      if (!verification.valid) {
        return res.status(400).json({
          success: false,
          message: verification.reason || 'Invalid or expired verification code.'
        });
      }

      await User.updateOne({ userId: user.userId }, {
        emailVerified: true,
        verificationOTP: null,
        otpExpiresAt: null
      });

      const account = await Account.findOne({ userId: user.userId });

      emailService.sendWelcomeEmail(user.email, user.name, account?.accountNumber).catch((err) => {
        console.error('[Auth Controller] Error dispatching welcome email:', err.message);
      });

      return res.json({
        success: true,
        message: 'Email address verified successfully. Your AdeTech banking account is now fully active.'
      });
    } catch (err) {
      console.error('[Auth Controller] Email verification error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error processing email verification.'
      });
    }
  },

  resendVerificationOTP: async (req, res) => {
    try {
      const { email } = req.body || {};

      if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Registered email address is required.'
        });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() });
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Account not found with this email address.'
        });
      }

      if (user.emailVerified) {
        return res.json({
          success: true,
          message: 'This email is already verified. Please proceed to login.'
        });
      }

      const { otp, expiresAt } = generateOTPWithExpiry(6, 10);
      await User.updateOne({ userId: user.userId }, {
        verificationOTP: hashOTP(otp),
        otpExpiresAt: expiresAt
      });

      await emailService.sendVerificationOTP(user.email, user.name, otp);

      return res.json({
        success: true,
        message: 'A fresh 6-digit verification code has been dispatched to your email.',
        ...(!isSmtpConfigured() ? { devOtp: otp } : {})
      });
    } catch (err) {
      console.error('[Auth Controller] Resend OTP error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error resending verification code.'
      });
    }
  },

  login: async (req, res) => {
    try {
      const { email, password } = req.body || {};

      if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
        return res.status(400).json({
          success: false,
          message: 'Please provide both email and password.'
        });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Please verify your email and password.'
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials. Please verify your email and password.'
        });
      }

      if (!user.emailVerified) {
        return res.status(403).json({
          success: false,
          message: 'Please verify your email address before logging in.'
        });
      }

      const token = generateToken(user.userId);
      const account = await Account.findOne({ userId: user.userId });
      const safeUser = sanitizeUser(user);

      return res.json({
        success: true,
        message: 'Authentication successful. Welcome to AdeTech Banking.',
        token,
        user: safeUser,
        account
      });
    } catch (err) {
      console.error('[Auth Controller] Login error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error processing authentication.'
      });
    }
  },

  forgotPassword: async (req, res) => {
    try {
      const { email } = req.body || {};

      if (typeof email !== 'string' || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Please provide your registered email address.'
        });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() });

      if (!user) {
        return res.json({
          success: true,
          message: 'If an account exists with this email, a password recovery code has been dispatched.'
        });
      }

      const { otp, expiresAt } = generateOTPWithExpiry(6, 10);
      await User.updateOne({ userId: user.userId }, {
        resetPasswordOTP: hashOTP(otp),
        resetPasswordExpiresAt: expiresAt
      });

      await emailService.sendPasswordResetOTP(user.email, user.name, otp);

      return res.json({
        success: true,
        message: 'A password recovery code has been sent to your registered email address.'
      });
    } catch (err) {
      console.error('[Auth Controller] Forgot password error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error processing password recovery request.'
      });
    }
  },

  resetPassword: async (req, res) => {
    try {
      const { email, otp, newPassword } = req.body || {};

      if (
        typeof email !== 'string' ||
        !email.trim() ||
        !otp ||
        typeof newPassword !== 'string' ||
        !newPassword
      ) {
        return res.status(400).json({
          success: false,
          message: 'Email, reset code, and new password are required.'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters in length.'
        });
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() })
        .select('+resetPasswordOTP +resetPasswordExpiresAt');
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'No account found matching this email.'
        });
      }

      const verification = verifyOTP(otp, user.resetPasswordOTP, user.resetPasswordExpiresAt);
      if (!verification.valid) {
        return res.status(400).json({
          success: false,
          message: verification.reason || 'Invalid or expired password reset code.'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      await User.updateOne({ userId: user.userId }, {
        password: hashedPassword,
        resetPasswordOTP: null,
        resetPasswordExpiresAt: null
      });

      return res.json({
        success: true,
        message: 'Password reset successfully. You can now log in with your new password.'
      });
    } catch (err) {
      console.error('[Auth Controller] Reset password error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error resetting password.'
      });
    }
  },

  changePassword: async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body || {};

      if (
        typeof currentPassword !== 'string' ||
        !currentPassword ||
        typeof newPassword !== 'string' ||
        !newPassword
      ) {
        return res.status(400).json({
          success: false,
          message: 'Current password and new password are required.'
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'New password must be at least 6 characters in length.'
        });
      }

      const user = await User.findOne({ userId: req.user.id }).select('+password');
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Customer record not found.'
        });
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'The current password entered is incorrect.'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(newPassword, salt);

      await User.updateOne({ userId: user.userId }, { password: hashedPassword });

      return res.json({
        success: true,
        message: 'Password updated successfully.'
      });
    } catch (err) {
      console.error('[Auth Controller] Change password error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error updating password.'
      });
    }
  },

  setTransactionPin: async (req, res) => {
    try {
      const { pin } = req.body || {};

      if (!pin || !/^\d{4}$/.test(String(pin).trim())) {
        return res.status(400).json({
          success: false,
          message: 'Transaction PIN must be exactly 4 numeric digits.'
        });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPin = await bcrypt.hash(String(pin).trim(), salt);

      await User.updateOne({ userId: req.user.id }, { transactionPin: hashedPin });

      return res.json({
        success: true,
        message: 'Transaction PIN set successfully. You can now authorize transfers.'
      });
    } catch (err) {
      console.error('[Auth Controller] Set PIN error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error configuring transaction PIN.'
      });
    }
  },

  getMe: async (req, res) => {
    try {
      const account = await Account.findOne({ userId: req.user.id });
      const cards = db.getCardsByUserId(req.user.id);

      return res.json({
        success: true,
        user: req.user,
        account,
        cardCount: cards.length
      });
    } catch (err) {
      console.error('[Auth Controller] GetMe error:', err);
      return res.status(500).json({
        success: false,
        message: 'Server error retrieving customer profile.'
      });
    }
  },

  logout: (req, res) => {
    return res.json({
      success: true,
      message: 'Logged out securely. Session ended.'
    });
  }
};

export default authController;
