import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema(
  {
    accountId: { type: String, required: true, unique: true },
    userId: { type: String, required: true, unique: true },
    accountNumber: { type: String, required: true, unique: true, match: /^\d{10}$/ },
    accountType: { type: String, required: true },
    currency: { type: String, required: true, default: 'NGN' },
    balanceKobo: { type: Number, required: true, default: 0, min: 0 },
    ledgerBalanceKobo: { type: Number, required: true, default: 0, min: 0 },
    dailyLimitKobo: { type: Number, required: true, default: 100000000, min: 0 },
    status: { type: String, enum: ['active', 'restricted', 'closed'], default: 'active' }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform(_document, value) {
        value.id = value.accountId;
        value.balance = value.balanceKobo / 100;
        value.ledgerBalance = value.ledgerBalanceKobo / 100;
        value.dailyLimit = value.dailyLimitKobo / 100;
        delete value._id;
        delete value.__v;
        delete value.accountId;
        delete value.balanceKobo;
        delete value.ledgerBalanceKobo;
        delete value.dailyLimitKobo;
        return value;
      }
    }
  }
);

const Account = mongoose.models.Account || mongoose.model('Account', accountSchema);

export default Account;
