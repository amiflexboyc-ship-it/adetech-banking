import { auth } from './firebase/config';

const normalizeApiUrl = (url) => {
  const cleaned = url.trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

const API_BASE_URL = configuredApiUrl
  ? normalizeApiUrl(configuredApiUrl)
  : null;

const request = async (endpoint, options = {}, { includeAuth = true } = {}) => {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_URL is not configured for this frontend environment.');
  }

  // Get the current Firebase user token.
  const firebaseUser = auth.currentUser;

  let token = null;

  if (includeAuth && firebaseUser) {
    token = await firebaseUser.getIdToken();
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(
        data.message || `Request failed with status ${response.status}`
      );

      error.status = response.status;
      throw error;
    }

    return data;

  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Connection timed out while contacting the configured API.');
    }

    throw err;

  } finally {
    clearTimeout(timeoutId);
  }
};

export const api = {

  // ACCOUNT SERVICES
  account: {
    getDetails: () => request('/account/details'),
    getCards: () => request('/account/cards'),

    createCard: (cardData) =>
      request('/account/cards/create', {
        method: 'POST',
        body: JSON.stringify(cardData)
      })
  },

  // TRANSACTION SERVICES
  transactions: {
    getAll: () => request('/transactions'),

    getById: (id) =>
      request(`/transactions/${encodeURIComponent(id)}`),

    getSupportedBanks: () =>
      request('/transactions/supported-banks'),

    verifyAccount: (accountNumber, recipientBank, bankCode) =>
      request('/transactions/verify-account', {
        method: 'POST',
        body: JSON.stringify({
          accountNumber,
          recipientBank,
          bankCode
        })
      }),

    getPinStatus: () =>
      request('/transactions/pin-status'),

    setPin: (pin) =>
      request('/transactions/set-pin', {
        method: 'POST',
        body: JSON.stringify({ pin })
      }),

    verifyPin: (pin) =>
      request('/transactions/verify-pin', {
        method: 'POST',
        body: JSON.stringify({ pin })
      }),

    sendTransferOTP: (transferData) =>
      request('/transactions/send-otp', {
        method: 'POST',
        body: JSON.stringify(transferData)
      }),

    transfer: (transferData) =>
      request('/transactions/transfer', {
        method: 'POST',
        body: JSON.stringify(transferData)
      }),

    payBill: (billData) =>
      request('/transactions/pay-bill', {
        method: 'POST',
        body: JSON.stringify(billData)
      })
  },

  // NOTIFICATION SERVICES
  notifications: {
    getAll: () =>
      request('/notifications'),

    markAllRead: () =>
      request('/notifications/read-all', {
        method: 'PUT'
      })
  },

  // CONTACT SERVICES
  contact: {
    submit: (inquiryData) =>
      request('/contact', {
        method: 'POST',
        body: JSON.stringify(inquiryData)
      }, { includeAuth: false })
  },

  // ADMIN SERVICES
  admin: {
    getOverview: () =>
      request('/admin/overview'),

    getCustomers: () =>
      request('/admin/customers'),

    updateCustomerTier: (customerId, tier) =>
      request(`/admin/customers/${customerId}/tier`, {
        method: 'PUT',
        body: JSON.stringify({ tier })
      }),

    getAccounts: () =>
      request('/admin/accounts'),

    getTransactions: () =>
      request('/admin/transactions'),

    getTransfers: () =>
      request('/admin/transfers'),

    getCards: () =>
      request('/admin/cards'),

    getBills: () =>
      request('/admin/bills'),

    getNotifications: () =>
      request('/admin/notifications'),

    broadcastNotification: (title, message) =>
      request('/admin/notifications', {
        method: 'POST',
        body: JSON.stringify({ title, message })
      }),

    getBranches: () =>
      request('/admin/branches'),

    getReports: () =>
      request('/admin/reports'),

    getSettings: () =>
      request('/admin/settings'),

    updateSettings: (settings) =>
      request('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      })
  }
};

export default api;