import express from 'express';
import bcrypt from 'bcryptjs';
import db from '../config/db.js';
import { protect } from '../middleware/authMiddleware.js';
import { generateOTPWithExpiry, verifyOTP } from '../utils/generateOTP.js';
import emailService from '../services/emailService.js';
import paystackService from '../services/paystackService.js';
import dojahService from '../services/dojahService.js';

const router = express.Router();
const activeWithdrawalKeys = new Set();

const isSmtpConfigured = () =>
  Boolean(
    (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
      (process.env.EMAIL_USER && process.env.EMAIL_PASS)
  );

router.get('/', protect, (req, res) => {
  const transactions = db.getTransactionsByUserId(req.user.id);
  return res.json({
    success: true,
    count: transactions.length,
    transactions
  });
});

router.get('/supported-banks', protect, async (req, res) => {
  try {
    const banks = await paystackService.getSupportedBanks();
    return res.json({
      success: true,
      count: banks.length,
      banks
    });
  } catch (err) {
    console.error('Error fetching supported banks:', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve Nigerian banks directory.'
    });
  }
});

router.get('/pin-status', protect, (req, res) => {
  const user = db.findUserById(req.user.id);
  const hasPin = Boolean(user && user.transactionPin);

  return res.json({
    success: true,
    hasPin
  });
});

router.post('/set-pin', protect, async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin || !/^\d{4}$/.test(String(pin).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Transaction PIN must be exactly 4 numeric digits.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPin = await bcrypt.hash(String(pin).trim(), salt);

    db.updateUser(req.user.id, { transactionPin: hashedPin });

    return res.json({
      success: true,
      message: 'Transaction PIN configured successfully.'
    });
  } catch (err) {
    console.error('Set PIN error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error configuring transaction PIN.'
    });
  }
});

router.post('/verify-pin', protect, async (req, res) => {
  try {
    const { pin } = req.body;

    if (!pin || !/^\d{4}$/.test(String(pin).trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide your 4-digit transaction PIN.'
      });
    }

    const user = db.findUserById(req.user.id);
    if (!user || !user.transactionPin) {
      return res.status(400).json({
        success: false,
        hasPin: false,
        message: 'You have not configured a transaction PIN yet. Please create one.'
      });
    }

    const isMatch = await bcrypt.compare(String(pin).trim(), user.transactionPin);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect transaction PIN. Please try again.'
      });
    }

    return res.json({
      success: true,
      message: 'Transaction PIN verified successfully.'
    });
  } catch (err) {
    console.error('Verify PIN error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error validating transaction PIN.'
    });
  }
});

router.post('/send-otp', protect, async (req, res) => {
  try {
    const { amount, recipientName, recipientBank } = req.body;
    const user = db.findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer account not found.' });
    }

    if (user.lastTransferOTPSentAt) {
      const elapsedSeconds = (Date.now() - user.lastTransferOTPSentAt) / 1000;
      if (elapsedSeconds < 45) {
        return res.status(429).json({
          success: false,
          message: `Please wait ${Math.ceil(45 - elapsedSeconds)}s before requesting a new authorization code.`
        });
      }
    }

    const { otp, expiresAt } = generateOTPWithExpiry(6, 10);

    db.updateUser(user.id, {
      transferOTP: otp,
      transferOTPExpiresAt: expiresAt.toISOString(),
      lastTransferOTPSentAt: Date.now()
    });

    emailService
      .sendTransferOTP(
        user.email,
        user.name,
        otp,
        amount || 0,
        recipientBank || recipientName || 'Selected Bank'
      )
      .catch((err) => {
        console.error('Error dispatching transfer OTP email:', err.message);
      });

    const maskedEmail = user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3');

    return res.json({
      success: true,
      message: `A 6-digit transfer authorization code has been dispatched to ${maskedEmail}.`,
      expiresAt: expiresAt.toISOString(),
      destinationEmail: maskedEmail,
      ...(!isSmtpConfigured() || process.env.NODE_ENV !== 'production' ? { devOtp: otp } : {})
    });
  } catch (err) {
    console.error('Send transfer OTP error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error dispatching transfer authorization code.'
    });
  }
});

router.post('/withdraw', protect, async (req, res) => {
  const { recipientAccountNumber, recipientBank, bankCode, amount, pin, otp, idempotencyKey } = req.body;
  const rawAccount = String(recipientAccountNumber ?? '');
  const withdrawalAmount = Number(amount);
  if (!/^\d{10}$/.test(rawAccount)) return res.status(400).json({ success: false, message: 'Nigerian bank account number must contain exactly 10 digits.' });
  if (!Number.isFinite(withdrawalAmount) || withdrawalAmount < 100) return res.status(400).json({ success: false, message: 'Withdrawal amount must be at least ₦100.00.' });
  const cleanBank = String(recipientBank || '').trim();
  if (!cleanBank || cleanBank === 'AdeTech Banking') return res.status(400).json({ success: false, message: 'Select an external destination bank.' });
  if (!idempotencyKey || String(idempotencyKey).length > 128) return res.status(400).json({ success: false, message: 'A valid idempotency key is required to prevent duplicate withdrawals.' });
  const user = db.findUserById(req.user.id);
  const account = db.findAccountByUserId(req.user.id);
  if (!user || !account) return res.status(404).json({ success: false, message: 'Banking account not found.' });
  const existing = idempotencyKey && db.getTransactionsByUserId(user.id).find(t => t.idempotencyKey === idempotencyKey);
  if (existing) return res.json({ success: true, message: 'Withdrawal request already processed.', transaction: existing, newBalance: account.balance });
  if (activeWithdrawalKeys.has(`${user.id}:${idempotencyKey}`)) return res.status(409).json({ success: false, message: 'This withdrawal request is already being processed. Do not submit it again.' });
  if (account.balance < withdrawalAmount + 10.75) return res.status(400).json({ success: false, message: 'Insufficient available balance, including the ₦10.75 payout fee.' });
  if (!/^\d{4}$/.test(String(pin || '')) || !user.transactionPin || !(await bcrypt.compare(String(pin), user.transactionPin))) return res.status(401).json({ success: false, message: 'Valid 4-digit transaction PIN is required.' });
  const otpCheck = verifyOTP(otp, user.transferOTP, user.transferOTPExpiresAt);
  if (!otpCheck.valid) return res.status(400).json({ success: false, message: `${otpCheck.reason || 'Valid OTP is required.'} Balance has not been debited.` });

  const reference = `ADT-WD-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const activeKey = `${user.id}:${idempotencyKey}`;
  const saveWithdrawalAttempt = (status, details = {}) => {
    const transaction = { id: `txn_${Date.now()}_wd`, userId: user.id, type: 'debit', amount: withdrawalAmount, fee: 10.75, totalDebited: 0, currency: 'NGN', category: 'Bank Withdrawal', recipientName: `${cleanBank} beneficiary`, recipientBank: cleanBank, recipientAccountNumber: rawAccount, reference, status, date: new Date().toISOString(), description: `Withdrawal to ${cleanBank}`, channel: 'Paystack Transfer API', idempotencyKey: idempotencyKey || null, ...details };
    db.addTransaction(transaction);
    return transaction;
  };
  let payout;
  activeWithdrawalKeys.add(activeKey);
  try {
    if (!paystackService.hasSecretKey()) {
      const transaction = saveWithdrawalAttempt('failed');
      return res.status(503).json({ success: false, code: 'PAYSTACK_KEY_MISSING', transaction, message: 'Withdrawals require PAYSTACK_SECRET_KEY in backend/.env and enabled, funded Paystack Transfers.' });
    }
    const resolvedBankCode = paystackService.getBankCode(cleanBank, bankCode);
    if (!resolvedBankCode || resolvedBankCode === '001') return res.status(400).json({ success: false, message: 'Selected bank is not supported for Paystack payouts.' });
    const recipient = await paystackService.createTransferRecipient({ name: `${cleanBank} beneficiary`, accountNumber: rawAccount, bankCode: resolvedBankCode });
    payout = await paystackService.initiateTransfer({ amountNaira: withdrawalAmount, recipientCode: recipient.recipientCode, reason: `AdeTech withdrawal to ${cleanBank}`, reference });
    if (payout.status !== 'success') {
      const status = ['pending', 'otp'].includes(payout.status) ? 'pending' : 'failed';
      const transaction = saveWithdrawalAttempt(status, { paystack: { providerStatus: payout.status, transferCode: payout.transferCode, providerId: payout.id } });
      return res.status(status === 'pending' ? 202 : 502).json({ success: status === 'pending', transaction, reference, message: status === 'pending' ? `Paystack accepted withdrawal ${reference} for processing. Your balance has not yet been debited.` : `Paystack withdrawal failed (${payout.status || 'unknown'}). Your balance has not been debited. Reference: ${reference}.` });
    }
  } catch (err) {
    console.error('Withdrawal processing failed:', err);
    const status = err.code === 'PAYSTACK_KEY_MISSING' ? 503 : 502;
    const transaction = saveWithdrawalAttempt('failed', { failureReason: err.message || 'Paystack payout failed.' });
    return res.status(status).json({ success: false, code: err.code, transaction, message: `${err.message || 'Paystack payout failed.'} Balance has not been debited.` });
  } finally {
    activeWithdrawalKeys.delete(activeKey);
  }

  // Only a provider-confirmed success is committed to the account ledger.
  const totalDebited = withdrawalAmount + 10.75;
  const newBalance = account.balance - totalDebited;
  db.updateAccountBalance(account.id, newBalance);
  const transaction = saveWithdrawalAttempt('completed', { totalDebited, reference: payout.reference || reference, paystack: { providerStatus: payout.status, transferCode: payout.transferCode, providerId: payout.id } });
  db.updateUser(user.id, { transferOTP: null, transferOTPExpiresAt: null });
  return res.json({ success: true, message: 'Withdrawal completed successfully.', transaction, newBalance });
});

router.post('/transfer', protect, async (req, res) => {
  try {
    const {
      recipientAccountNumber,
      recipientBank = 'AdeTech Banking',
      recipientName,
      bankCode,
      amount,
      narration,
      pin,
      otp,
      idempotencyKey
    } = req.body;

    const transferAmount = parseFloat(amount);

    if (!recipientAccountNumber || !transferAmount || transferAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid recipient account number and positive amount are required.'
      });
    }

    if (transferAmount < 100) {
      return res.status(400).json({
        success: false,
        message: 'Minimum transfer amount is ₦100.00.'
      });
    }

    const rawAccount =
      recipientAccountNumber === undefined || recipientAccountNumber === null
        ? ''
        : String(recipientAccountNumber);

    if (!/^\d{10}$/.test(rawAccount)) {
      return res.status(400).json({
        success: false,
        message: 'NUBAN account number must contain exactly 10 digits with no letters, spaces, or special characters.'
      });
    }

    const cleanAccount = rawAccount;
    const cleanBank = String(recipientBank || 'AdeTech Banking').trim();
    if (!cleanBank) {
      return res.status(400).json({
        success: false,
        message: 'Please select a destination bank.'
      });
    }

    const user = db.findUserById(req.user.id);
    const senderAccount = db.findAccountByUserId(req.user.id);

    if (!user || !senderAccount) {
      return res.status(404).json({
        success: false,
        message: 'Sender account record not found.'
      });
    }

    if (idempotencyKey) {
      const existingTxn = db.getTransactionsByUserId(req.user.id).find((t) => t.idempotencyKey === idempotencyKey);
      if (existingTxn) {
        return res.json({
          success: true,
          message: 'Transaction already completed.',
          transaction: existingTxn,
          newBalance: senderAccount.balance
        });
      }
    }

    const isInternal = cleanBank === 'AdeTech Banking' || bankCode === '090';
    const transactionFee = isInternal ? 0.00 : 10.75;
    const totalRequired = transferAmount + transactionFee;

    if (senderAccount.balance < totalRequired) {
      return res.status(400).json({
        success: false,
        message: `Insufficient funds. Transfer requires ₦${totalRequired.toLocaleString('en-NG', { minimumFractionDigits: 2 })} (including ₦${transactionFee.toFixed(2)} clearing fee). Available: ₦${senderAccount.balance.toLocaleString('en-NG', { minimumFractionDigits: 2 })}.`
      });
    }

    if (!pin || !/^\d{4}$/.test(String(pin).trim())) {
      return res.status(400).json({
        success: false,
        message: '4-digit transaction PIN is required to authorize transfer.'
      });
    }

    if (!user.transactionPin) {
      return res.status(400).json({
        success: false,
        hasPin: false,
        message: 'Please set your 4-digit transaction PIN before transferring funds.'
      });
    }

    const pinMatch = await bcrypt.compare(String(pin).trim(), user.transactionPin);
    if (!pinMatch) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect 4-digit transaction PIN. Balance has not been debited.'
      });
    }

    if (!otp) {
      return res.status(400).json({
        success: false,
        message: '6-digit authorization code is required. Please request an OTP.'
      });
    }

    const otpVerification = verifyOTP(otp, user.transferOTP, user.transferOTPExpiresAt);
    if (!otpVerification.valid) {
      return res.status(400).json({
        success: false,
        message: `${otpVerification.reason || 'Invalid or expired authorization code.'} Balance has not been debited.`
      });
    }

    let finalBeneficiaryName =
      (recipientName && String(recipientName).trim()) || `${cleanBank} (${cleanAccount})`;
    let resolvedBankCode = paystackService.getBankCode(cleanBank, bankCode) || dojahService.getBankCode(cleanBank);
    let paystackMeta = null;
    let recipientAccount = null;

    if (isInternal) {
      if (cleanAccount === senderAccount.accountNumber) {
        return res.status(400).json({
          success: false,
          message: 'You cannot transfer funds to your own AdeTech account.'
        });
      }

      recipientAccount = db.findAccountByNumber(cleanAccount);
      if (recipientAccount && recipientAccount.userId === user.id) {
        return res.status(400).json({
          success: false,
          message: 'You cannot transfer funds to your own AdeTech account.'
        });
      }
    } else {
      if (!resolvedBankCode || resolvedBankCode === '001') {
        return res.status(400).json({
          success: false,
          message: `Selected bank "${cleanBank}" is not supported for automated settlement.`
        });
      }

      if (!paystackService.hasSecretKey()) {
        return res.status(503).json({
          success: false,
          code: 'PAYSTACK_KEY_MISSING',
          message: 'Live inter-bank transfer requires a configured PAYSTACK_SECRET_KEY in backend/.env. Internal AdeTech transfers remain available.'
        });
      }

      const recipient = await paystackService.createTransferRecipient({
        name: finalBeneficiaryName,
        accountNumber: cleanAccount,
        bankCode: resolvedBankCode
      });

      const referencePreview = `ADT-TX-${Date.now().toString().slice(-8)}`;
      const payout = await paystackService.initiateTransfer({
        amountNaira: transferAmount,
        recipientCode: recipient.recipientCode,
        reason: narration || `AdeTech transfer to ${cleanBank} (${cleanAccount})`,
        reference: referencePreview
      });

      if (payout.status === 'otp') {
        throw new Error(
          'Paystack Transfer OTP is enabled on this merchant. Disable Transfer OTP under Paystack Dashboard → Settings → Preferences, then retry. Your AdeTech balance has not been debited.'
        );
      }

      if (payout.status === 'failed' || payout.status === 'reversed') {
        throw new Error(`Paystack declined the payout (${payout.status}). Your AdeTech balance has not been debited.`);
      }

      paystackMeta = {
        recipientCode: recipient.recipientCode,
        transferCode: payout.transferCode,
        providerStatus: payout.status,
        providerReference: payout.reference,
        providerId: payout.id
      };
    }

    const newSenderBalance = senderAccount.balance - totalRequired;
    db.updateAccountBalance(senderAccount.id, newSenderBalance);

    const reference = paystackMeta?.providerReference || `ADT-TX-${Date.now().toString().slice(-8)}`;
    const railStatus = paystackMeta?.providerStatus;
    const txnStatus =
      !isInternal && railStatus && railStatus !== 'success' && railStatus !== 'otp'
        ? 'pending'
        : 'completed';

    if (isInternal && recipientAccount) {
      const newRecipientBalance = recipientAccount.balance + transferAmount;
      db.updateAccountBalance(recipientAccount.id, newRecipientBalance);

      db.addTransaction({
        id: `txn_${Date.now()}_cr`,
        userId: recipientAccount.userId,
        type: 'credit',
        amount: transferAmount,
        fee: 0.00,
        currency: 'NGN',
        category: 'Inward Wire Transfer',
        senderName: user.name,
        senderAccountNumber: senderAccount.accountNumber,
        reference,
        status: 'completed',
        date: new Date().toISOString(),
        description: narration || `Transfer from ${user.name}`,
        channel: 'AdeTech Core Ledger'
      });
    }

    const senderTxn = {
      id: `txn_${Date.now()}_db`,
      userId: user.id,
      type: 'debit',
      amount: transferAmount,
      fee: transactionFee,
      totalDebited: totalRequired,
      currency: 'NGN',
      category: isInternal ? 'Internal Transfer' : 'Inter-Bank Transfer',
      recipientName: finalBeneficiaryName,
      recipientBank: cleanBank,
      recipientAccountNumber: cleanAccount,
      recipientBankCode: isInternal ? '090' : resolvedBankCode,
      reference,
      status: txnStatus,
      date: new Date().toISOString(),
      description: narration || `Transfer to ${finalBeneficiaryName}`,
      channel: isInternal ? 'AdeTech Core Ledger' : 'Paystack Transfer API',
      paystack: paystackMeta,
      idempotencyKey: idempotencyKey || null
    };

    db.addTransaction(senderTxn);

    db.updateUser(user.id, {
      transferOTP: null,
      transferOTPExpiresAt: null
    });

    db.addNotification({
      id: `notif_${Date.now()}`,
      userId: user.id,
      title: txnStatus === 'completed' ? 'Transfer Sent' : 'Transfer Pending',
      message: `₦${transferAmount.toLocaleString('en-NG', { minimumFractionDigits: 2 })} to ${finalBeneficiaryName} (${cleanBank}). Ref: ${reference}`,
      time: 'Just now',
      isRead: false
    });

    emailService.sendTransactionAlert(user.email, user.name, senderTxn).catch((err) => {
      console.error('Error dispatching transaction alert email:', err.message);
    });

    return res.status(200).json({
      success: true,
      message:
        txnStatus === 'pending'
          ? `Transfer of ₦${transferAmount.toLocaleString('en-NG', { minimumFractionDigits: 2 })} submitted to Paystack and is pending settlement.`
          : `Transfer of ₦${transferAmount.toLocaleString('en-NG', { minimumFractionDigits: 2 })} completed successfully.`,
      transaction: senderTxn,
      newBalance: newSenderBalance
    });
  } catch (err) {
    console.error('Transfer processing error:', err);

    if (err.code === 'PAYSTACK_KEY_MISSING' || err.code === 'PAYSTACK_AUTH_FAILED') {
      return res.status(err.code === 'PAYSTACK_AUTH_FAILED' ? 401 : 503).json({
        success: false,
        code: err.code,
        message: err.message
      });
    }

    return res.status(400).json({
      success: false,
      message: err.message || 'Transfer failed on the settlement rail. Your account balance remains unchanged.'
    });
  }
});

router.post('/pay-bill', protect, (req, res) => {
  try {
    const { biller, customerId, amount, billType } = req.body;
    const billAmount = parseFloat(amount);

    if (!biller || !billAmount || billAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid biller name and payment amount required.'
      });
    }

    const senderAccount = db.findAccountByUserId(req.user.id);
    if (!senderAccount || senderAccount.balance < billAmount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance to settle this bill.'
      });
    }

    const newBalance = senderAccount.balance - billAmount;
    db.updateAccountBalance(senderAccount.id, newBalance);

    const billTxn = {
      id: `txn_${Date.now()}_bill`,
      userId: req.user.id,
      type: 'debit',
      amount: billAmount,
      currency: 'NGN',
      category: billType || 'Bill Settlement',
      recipientName: biller,
      reference: `ADT-BILL-${Date.now().toString().slice(-8)}`,
      status: 'completed',
      date: new Date().toISOString(),
      description: `Payment for ${biller} (Ref: ${customerId || 'N/A'})`
    };

    db.addTransaction(billTxn);

    return res.json({
      success: true,
      message: `Bill payment of ₦${billAmount.toLocaleString('en-NG', { minimumFractionDigits: 2 })} to ${biller} successful.`,
      transaction: billTxn,
      newBalance
    });
  } catch (err) {
    console.error('Bill payment error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error processing bill payment.'
    });
  }
});

router.get('/:id', protect, (req, res) => {
  const transaction = db.getTransactionById(req.params.id, req.user.id);
  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: 'Transaction not found on this account.'
    });
  }

  return res.json({
    success: true,
    transaction
  });
});

export default router;
