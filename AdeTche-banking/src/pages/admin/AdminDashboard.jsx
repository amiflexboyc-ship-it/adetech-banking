import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api';
import { partyName } from '../../utils/receipt';

const TIER_OPTIONS = [
  'Tier 1 (Standard Verification)',
  'Tier 2 (Enhanced KYC)',
  'Tier 3 (Unrestricted)'
];

function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);

  const [overview, setOverview] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [cards, setCards] = useState([]);
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    dailyTransferLimit: 5000000,
    interbankFee: 10.75,
    requireTransferOtp: true
  });

  const [customerSearch, setCustomerSearch] = useState('');
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');

  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [actionStatus, setActionStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAdminData = async () => {
    setLoading(true);
    setError('');
    setForbidden(false);
    try {
      const [ovRes, custRes, txRes, cardRes, setRes] = await Promise.all([
        api.admin.getOverview(),
        api.admin.getCustomers(),
        api.admin.getTransactions(),
        api.admin.getCards(),
        api.admin.getSettings()
      ]);

      setOverview(ovRes?.overview || null);
      setCustomers(Array.isArray(custRes?.customers) ? custRes.customers : []);
      setTransactions(Array.isArray(txRes?.transactions) ? txRes.transactions : []);
      setCards(Array.isArray(cardRes?.cards) ? cardRes.cards : []);
      if (setRes?.settings) {
        setSettings(setRes.settings);
      }
    } catch (err) {
      if (err.status === 403) {
        setForbidden(true);
      } else {
        setError(err.message || 'Failed to load administrator telemetry.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q) ||
        String(c.accountNumber || '').toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const filteredTransactions = useMemo(() => {
    const q = txSearch.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (txFilter === 'credit' && tx.type !== 'credit') return false;
      if (txFilter === 'debit' && tx.type !== 'debit') return false;
      if (!q) return true;
      return (
        String(tx.reference || '').toLowerCase().includes(q) ||
        partyName(tx).toLowerCase().includes(q) ||
        String(tx.description || '').toLowerCase().includes(q)
      );
    });
  }, [transactions, txFilter, txSearch]);

  const showToast = (msg) => {
    setActionStatus(msg);
    setTimeout(() => setActionStatus(''), 3500);
  };

  const handleTierChange = async (customerId, tier) => {
    try {
      const res = await api.admin.updateCustomerTier(customerId, tier);
      setCustomers((prev) =>
        prev.map((c) => (c.id === customerId ? { ...c, tier } : c))
      );
      showToast(res?.message || 'Customer KYC tier updated.');
    } catch (err) {
      showToast(err.message || 'Unable to update tier.');
    }
  };

  const handleBroadcast = async (e) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) return;
    setSaving(true);
    try {
      const res = await api.admin.broadcastNotification(broadcastTitle, broadcastMessage);
      setBroadcastTitle('');
      setBroadcastMessage('');
      showToast(res?.message || 'Broadcast sent to all customer accounts.');
    } catch (err) {
      showToast(err.message || 'Failed to send broadcast.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.admin.updateSettings(settings);
      if (res?.settings) setSettings(res.settings);
      showToast(res?.message || 'Platform settings saved.');
    } catch (err) {
      showToast(err.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } finally {
      navigate('/login', { replace: true });
    }
  };

  const formatNaira = (val) =>
    `₦${Number(val || 0).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;

  if (forbidden) {
    return (
      <div className="min-h-screen bg-[#071527] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full p-8 rounded-3xl bg-[#0a1d36] border border-rose-500/40 text-center space-y-4 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-950/70 border border-rose-500/40 flex items-center justify-center text-rose-400">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <h1 className="font-display text-xl font-extrabold">Administrator Access Required</h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your account does not hold administrator clearance for the AdeTech Operations Console.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/dashboard/overview"
              className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors"
            >
              Return to Dashboard
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2.5 px-4 rounded-xl bg-[#071527] border border-blue-900/60 text-slate-300 hover:text-white text-xs font-bold transition-colors"
            >
              Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#071527] text-white flex flex-col">
      <header className="sticky top-0 z-40 bg-[#0a1d36]/95 backdrop-blur-md border-b border-blue-900/50 px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="font-display font-extrabold text-lg sm:text-xl tracking-tight">
              <span className="text-white">Ade</span>
              <span className="text-blue-500">Tech</span>
              <span className="text-cyan-400 text-xs font-bold uppercase ml-2 px-2 py-0.5 rounded bg-blue-950 border border-blue-700/50">
                Admin
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/dashboard/overview"
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 bg-[#071527] hover:bg-blue-950 border border-blue-900/60 transition-colors"
            >
              Customer View
            </Link>
            <button
              type="button"
              onClick={loadAdminData}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-cyan-300 bg-[#071527] hover:bg-blue-950 border border-blue-900/60 transition-colors"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-300 bg-rose-950/40 hover:bg-rose-900/40 border border-rose-800/50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">Core Operations Console</h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Real-time treasury telemetry, customer KYC governance, ledger audit, and security controls.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'customers', label: `Customers (${customers.length})` },
            { id: 'transactions', label: `Ledger (${transactions.length})` },
            { id: 'cards', label: `Cards (${cards.length})` },
            { id: 'security', label: 'Broadcast & Security' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30 border border-blue-400/40'
                  : 'bg-[#0a1d36] text-slate-300 hover:text-white border border-blue-900/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {actionStatus && (
          <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
            {actionStatus}
          </div>
        )}

        {error && (
          <div className="p-4 rounded-2xl bg-rose-950/70 border border-rose-500/40 text-rose-300 text-xs flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={loadAdminData}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold text-xs shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="p-12 rounded-3xl bg-[#0a1d36]/90 border border-blue-900/50 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
            <svg className="w-6 h-6 animate-spin text-cyan-400" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            <span>Loading core banking telemetry...</span>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && overview && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-5 rounded-2xl bg-[#0a1d36] border border-blue-900/50">
                    <div className="text-[11px] text-slate-400 font-semibold uppercase">Total Deposits</div>
                    <div className="font-mono text-xl font-extrabold text-white mt-1.5">
                      {formatNaira(overview.totalDeposits)}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#0a1d36] border border-blue-900/50">
                    <div className="text-[11px] text-slate-400 font-semibold uppercase">24h Clearing Volume</div>
                    <div className="font-mono text-xl font-extrabold text-cyan-400 mt-1.5">
                      {formatNaira(overview.volume24h)}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#0a1d36] border border-blue-900/50">
                    <div className="text-[11px] text-slate-400 font-semibold uppercase">Active Accounts</div>
                    <div className="font-mono text-xl font-extrabold text-white mt-1.5">
                      {Number(overview.totalAccounts || 0).toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {overview.registeredUsers || customers.length} live local profiles
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl bg-[#0a1d36] border border-blue-900/50">
                    <div className="text-[11px] text-slate-400 font-semibold uppercase">CBN Compliance</div>
                    <div className="font-mono text-xl font-extrabold text-emerald-400 mt-1.5">
                      {overview.cbnComplianceRate}%
                    </div>
                  </div>
                </div>

                {overview.railsStatus && (
                  <div className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4">
                    <h2 className="font-display text-base font-bold text-white">Settlement Rail Telemetry</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {Object.entries(overview.railsStatus).map(([rail, info]) => (
                        <div
                          key={rail}
                          className="p-4 rounded-2xl bg-[#071527] border border-blue-900/60 flex items-center justify-between"
                        >
                          <div>
                            <div className="text-xs font-bold uppercase text-white">{rail}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {info.latency || `Port ${info.port}`}
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold uppercase">
                            {info.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-white">Latest Ledger Activity</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('transactions')}
                      className="text-xs font-semibold text-cyan-400 hover:underline"
                    >
                      View Full Ledger
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-blue-900/60 text-slate-400 font-bold uppercase">
                          <th className="py-2.5 px-3">Reference</th>
                          <th className="py-2.5 px-3">Party</th>
                          <th className="py-2.5 px-3">Category</th>
                          <th className="py-2.5 px-3">Amount</th>
                          <th className="py-2.5 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-blue-900/30">
                        {(overview.recentTransactions || []).slice(0, 5).map((tx) => (
                          <tr key={tx.id || tx.reference}>
                            <td className="py-3 px-3 font-mono text-cyan-400 whitespace-nowrap">{tx.reference}</td>
                            <td className="py-3 px-3 text-white font-semibold">{partyName(tx)}</td>
                            <td className="py-3 px-3 text-slate-300">{tx.category}</td>
                            <td
                              className={`py-3 px-3 font-mono font-bold whitespace-nowrap ${
                                tx.type === 'credit' ? 'text-emerald-400' : 'text-slate-200'
                              }`}
                            >
                              {tx.type === 'credit' ? '+' : '-'}
                              {formatNaira(tx.amount)}
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold uppercase">
                                {tx.status || 'completed'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'customers' && (
              <div className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="font-display text-base font-bold text-white">Customer Directory & KYC Tiers</h2>
                  <input
                    type="text"
                    placeholder="Search name, email, or NUBAN..."
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    className="w-full sm:w-72 px-4 py-2 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-900/60 text-slate-400 font-bold uppercase">
                        <th className="py-3 px-3">Customer</th>
                        <th className="py-3 px-3">Account NUBAN</th>
                        <th className="py-3 px-3">Balance</th>
                        <th className="py-3 px-3">KYC Status</th>
                        <th className="py-3 px-3">Tier Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-900/30">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3.5 px-3">
                            <div className="font-bold text-white">{c.name}</div>
                            <div className="text-[11px] text-slate-400">{c.email}</div>
                          </td>
                          <td className="py-3.5 px-3 font-mono text-cyan-400 whitespace-nowrap">
                            {c.accountNumber}
                          </td>
                          <td className="py-3.5 px-3 font-mono font-bold text-emerald-400 whitespace-nowrap">
                            {formatNaira(c.balance)}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                                c.bvnVerified || c.ninVerified
                                  ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-400'
                                  : 'bg-amber-950/80 border-amber-500/40 text-amber-400'
                              }`}
                            >
                              {c.bvnVerified || c.ninVerified ? 'Verified' : 'Standard'}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <select
                              value={c.tier || TIER_OPTIONS[0]}
                              onChange={(e) => handleTierChange(c.id, e.target.value)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#071527] border border-blue-900/60 text-xs text-white focus:outline-none focus:border-blue-500"
                            >
                              {TIER_OPTIONS.map((t) => (
                                <option key={t} value={t}>
                                  {t}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'transactions' && (
              <div className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <input
                    type="text"
                    placeholder="Search reference, party, or narration..."
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    className="w-full md:w-80 px-4 py-2 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#071527] border border-blue-900/60 text-xs">
                    {['all', 'credit', 'debit'].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setTxFilter(f)}
                        className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition-colors ${
                          txFilter === f ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-blue-900/60 text-slate-400 font-bold uppercase">
                        <th className="py-3 px-3">Reference</th>
                        <th className="py-3 px-3">Party / Description</th>
                        <th className="py-3 px-3">Channel</th>
                        <th className="py-3 px-3">Date</th>
                        <th className="py-3 px-3">Amount</th>
                        <th className="py-3 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-900/30">
                      {filteredTransactions.map((tx) => (
                        <tr key={tx.id || tx.reference}>
                          <td className="py-3 px-3 font-mono text-cyan-400 whitespace-nowrap">{tx.reference}</td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-white">{partyName(tx)}</div>
                            <div className="text-[10px] text-slate-400">{tx.description || tx.category}</div>
                          </td>
                          <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                            {tx.channel || 'AdeTech Core Ledger'}
                          </td>
                          <td className="py-3 px-3 text-slate-400 whitespace-nowrap">
                            {new Date(tx.date).toLocaleString()}
                          </td>
                          <td
                            className={`py-3 px-3 font-mono font-bold whitespace-nowrap ${
                              tx.type === 'credit' ? 'text-emerald-400' : 'text-slate-200'
                            }`}
                          >
                            {tx.type === 'credit' ? '+' : '-'}
                            {formatNaira(tx.amount)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold uppercase">
                              {tx.status || 'completed'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'cards' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="p-5 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-cyan-400">{card.brand}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-400 text-[10px] font-bold uppercase">
                        {card.status}
                      </span>
                    </div>
                    <div className="font-mono text-base font-bold text-white tracking-wider">
                      {card.cardNumber}
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>{card.cardHolder}</span>
                      <span>Exp {card.expiry}</span>
                    </div>
                    <div className="pt-2 border-t border-blue-900/40 flex items-center justify-between text-xs">
                      <span className="text-slate-400 capitalize">{card.type} ({card.currency})</span>
                      <span className="font-mono text-white font-semibold">
                        Limit: {card.currency} {Number(card.spendingLimit || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'security' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <form
                  onSubmit={handleBroadcast}
                  className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-white">System-Wide Notification Broadcast</h2>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Notification Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Scheduled NIP Maintenance Window"
                      value={broadcastTitle}
                      onChange={(e) => setBroadcastTitle(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Message</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Enter official customer announcement..."
                      value={broadcastMessage}
                      onChange={(e) => setBroadcastMessage(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Dispatching...' : 'Dispatch Broadcast'}
                  </button>
                </form>

                <form
                  onSubmit={handleSaveSettings}
                  className="p-6 rounded-3xl bg-[#0a1d36] border border-blue-900/50 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-white">Security & Transfer Controls</h2>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Daily Transfer Limit (NGN)</label>
                    <input
                      type="number"
                      value={settings.dailyTransferLimit}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, dailyTransferLimit: Number(e.target.value) }))
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300">Inter-Bank Clearing Fee (NGN)</label>
                    <input
                      type="number"
                      step="0.25"
                      value={settings.interbankFee}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, interbankFee: Number(e.target.value) }))
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-[#071527] border border-blue-900/60 text-xs text-white font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-[#071527] border border-blue-900/60 text-xs cursor-pointer">
                    <span className="font-semibold text-slate-200">Require 6-Digit OTP for Transfers</span>
                    <input
                      type="checkbox"
                      checked={settings.requireTransferOtp}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, requireTransferOtp: e.target.checked }))
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                  </label>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-[#071527] border border-blue-900/60 text-xs cursor-pointer">
                    <span className="font-semibold text-slate-200">Maintenance Mode</span>
                    <input
                      type="checkbox"
                      checked={settings.maintenanceMode}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, maintenanceMode: e.target.checked }))
                      }
                      className="w-4 h-4 accent-blue-600"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition-colors disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Security Settings'}
                  </button>
                </form>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
