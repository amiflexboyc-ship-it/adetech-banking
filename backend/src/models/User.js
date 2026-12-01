import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '' },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    tier: { type: String, default: 'Tier 1 (Standard Verification)' },
    emailVerified: { type: Boolean, default: false },
    verificationOTP: { type: String, default: null, select: false },
    otpExpiresAt: { type: Date, default: null, select: false },
    resetPasswordOTP: { type: String, default: null, select: false },
    resetPasswordExpiresAt: { type: Date, default: null, select: false },
    transactionPin: { type: String, default: null, select: false },
    bvnVerified: { type: Boolean, default: false },
    ninVerified: { type: Boolean, default: false }
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
    toJSON: {
      transform(_document, value) {
        value.id = value.userId;
        delete value._id;
        delete value.__v;
        delete value.userId;
        delete value.password;
        delete value.transactionPin;
        delete value.verificationOTP;
        delete value.otpExpiresAt;
        delete value.resetPasswordOTP;
        delete value.resetPasswordExpiresAt;
        return value;
      }
    }
  }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

export default User;
