import express from 'express';
import db from '../config/db.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

let platformSettings = {
  maintenanceMode: false,
  dailyTransferLimit: 5000000,
  interbankFee: 10.75,
  requireTransferOtp: true
};

router.use(protect, adminOnly);

router.get('/overview', (req, res) => {
  const overview = db.getAdminOverview();
  return res.json({
    success: true,
    overview: {
      ...overview,
      registeredUsers: db.data.users.length,
      totalCards: db.data.cards.length,
      totalInquiries: (db.data.inquiries || []).length
    }
  });
});

router.get('/customers', (req, res) => {
  const customers = db.getAllUsers();
  return res.json({
    success: true,
    count: customers.length,
    customers
  });
});

router.put('/customers/:id/tier', (req, res) => {
  const { tier } = req.body;
  const allowedTiers = [
    'Tier 1 (Standard Verification)',
    'Tier 2 (Enhanced KYC)',
    'Tier 3 (Unrestricted)'
  ];

  if (!tier || !allowedTiers.includes(tier)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid KYC tier selection.'
    });
  }

  const updated = db.updateUserTier(req.params.id, tier);
  if (!updated) {
    return res.status(404).json({
      success: false,
      message: 'Customer record not found.'
    });
  }

  return res.json({
    success: true,
    message: `Customer tier updated to ${tier}.`,
    tier: updated.tier
  });
});

router.get('/accounts', (req, res) => {
  const accounts = db.getAllAccounts();
  return res.json({
    success: true,
    count: accounts.length,
    accounts
  });
});

router.get('/transactions', (req, res) => {
  const transactions = db.getAllTransactions();
  return res.json({
    success: true,
    count: transactions.length,
    transactions
  });
});

router.get('/transfers', (req, res) => {
  const transfers = db
    .getAllTransactions()
    .filter(
      (t) =>
        String(t.category || '').toLowerCase().includes('transfer') ||
        Boolean(t.recipientAccountNumber)
    );
  return res.json({
    success: true,
    count: transfers.length,
    transfers
  });
});

router.get('/cards', (req, res) => {
  const cards = db.getAllCards();
  return res.json({
    success: true,
    count: cards.length,
    cards
  });
});

router.get('/bills', (req, res) => {
  const bills = db
    .getAllTransactions()
    .filter((t) => {
      const cat = String(t.category || '').toLowerCase();
      return cat.includes('bill') || cat.includes('utility') || cat.includes('airtime');
    });
  return res.json({
    success: true,
    count: bills.length,
    bills
  });
});

router.get('/notifications', (req, res) => {
  const notifications = [...(db.data.notifications || [])];
  return res.json({
    success: true,
    count: notifications.length,
    notifications
  });
});

router.post('/notifications', (req, res) => {
  const { title, message } = req.body;
  if (!title || !message || !String(title).trim() || !String(message).trim()) {
    return res.status(400).json({
      success: false,
      message: 'Broadcast title and message are required.'
    });
  }

  const users = db.data.users || [];
  const created = [];

  users.forEach((user, idx) => {
    const notif = db.addNotification({
      id: `notif_bc_${Date.now()}_${idx}`,
      userId: user.id,
      title: String(title).trim(),
      message: String(message).trim(),
      time: 'Just now',
      isRead: false
    });
    created.push(notif);
  });

  return res.status(201).json({
    success: true,
    message: `Broadcast dispatched to ${created.length} customer account(s).`,
    count: created.length
  });
});

router.get('/branches', (req, res) => {
  return res.json({
    success: true,
    branches: [
      { id: 'br_01', name: 'AdeTech Tower HQ', city: 'Lagos (Lekki Phase 1)', status: 'online' },
      { id: 'br_02', name: 'Abuja Central Hub', city: 'Abuja (Maitama)', status: 'online' },
      { id: 'br_03', name: 'Port Harcourt Regional', city: 'Port Harcourt (GRA)', status: 'online' }
    ]
  });
});

router.get('/reports', (req, res) => {
  const overview = db.getAdminOverview();
  return res.json({
    success: true,
    report: {
      generatedAt: new Date().toISOString(),
      ...overview
    }
  });
});

router.get('/settings', (req, res) => {
  return res.json({
    success: true,
    settings: platformSettings
  });
});

router.put('/settings', (req, res) => {
  const { maintenanceMode, dailyTransferLimit, interbankFee, requireTransferOtp } = req.body;
  platformSettings = {
    maintenanceMode:
      typeof maintenanceMode === 'boolean' ? maintenanceMode : platformSettings.maintenanceMode,
    dailyTransferLimit:
      Number(dailyTransferLimit) > 0 ? Number(dailyTransferLimit) : platformSettings.dailyTransferLimit,
    interbankFee:
      Number(interbankFee) >= 0 ? Number(interbankFee) : platformSettings.interbankFee,
    requireTransferOtp:
      typeof requireTransferOtp === 'boolean' ? requireTransferOtp : platformSettings.requireTransferOtp
  };

  return res.json({
    success: true,
    message: 'Platform security & operational settings updated.',
    settings: platformSettings
  });
});

export default router;
