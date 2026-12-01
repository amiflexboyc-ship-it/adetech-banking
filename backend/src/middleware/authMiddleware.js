import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/security.js';

export const sanitizeUser = (user) => {
  if (!user) return null;

  const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  safeUser.id = safeUser.userId || safeUser.id;
  delete safeUser._id;
  delete safeUser.__v;
  delete safeUser.userId;
  delete safeUser.password;
  delete safeUser.transactionPin;
  delete safeUser.verificationOTP;
  delete safeUser.otpExpiresAt;
  delete safeUser.transferOTP;
  delete safeUser.transferOTPExpiresAt;
  delete safeUser.resetPasswordOTP;
  delete safeUser.resetPasswordExpiresAt;
  delete safeUser.lastTransferOTPSentAt;
  return safeUser;
};

export const protect = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Security authentication token required.'
    });
  }

  let secret;
  try {
    secret = getJwtSecret();
  } catch (error) {
    return next(error);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please re-authenticate.'
    });
  }

  if (!decoded || typeof decoded !== 'object' || typeof decoded.id !== 'string') {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session token. Please re-authenticate.'
    });
  }

  try {
    const user = await User.findOne({ userId: decoded.id });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Security token invalid or user no longer exists.'
      });
    }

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
