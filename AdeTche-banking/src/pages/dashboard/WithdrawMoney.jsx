import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import api from '../../api';
import { downloadReceiptFile, printReceipt } from '../../utils/receipt';

const makeKey = () => `WD-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

function WithdrawMoney() {
  const { user, setUser } = useOutletContext() || {};
  const [banks, setBanks] = useState([]);
  const [bankCode, setBankCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [pin, setPin] = useState('');
  const [otp, setOtp] = useState('');
  const [otpInfo, setOtpInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [receipt, setReceipt] = useState(null);
  const keyRef = useRef(makeKey());

  useEffect(() => {
    api.transactions.getSupportedBanks().then(({ banks: list = [] }) => {
      setBanks(list.filter((b) => b.code !== '090' && b.code !== '001' && !b.isInternal && !b.isTestBank));
    }).catch((err) => setError(`Could not load destination banks: ${err.message}`));
  }, []);

  const requestOtp = async () => {
    setError(''); setNotice('');
    if (!/^\d{10}$/.test(accountNumber)) return setError('Enter a valid 10-digit Nigerian bank account number.');
    if (!bankName.trim()) return setError('Select a bank or enter its name.');
    if (!Number.isFinite(Number(amount)) || Number(amount) < 100) return setError('Minimum withdrawal is ₦100.00.');
    setBusy(true);
    try {
      const result = await api.transactions.sendTransferOTP({ amount, recipientBank: bankName, recipientName: 'Withdrawal beneficiary' });
      setOtpInfo(result);
      setNotice(`${result.message} Enter the 6-digit code to authorize your withdrawal.`);
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const submit = async (event) => {
    event.preventDefault(); setError(''); setNotice('');
    if (!/^\d{10}$/.test(accountNumber)) return setError('Enter a valid 10-digit Nigerian bank account number.');
    if (!bankName.trim()) return setError('Select a bank or enter its name.');
    if (!/^\d{4}$/.test(pin)) return setError('Enter your 4-digit transaction PIN.');
    if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP sent to your email.');
    setBusy(true);
    try {
      const result = await api.transactions.withdraw({ recipientAccountNumber: accountNumber, recipientBank: bankName.trim(), bankCode, amount: Number(amount), pin, otp, idempotencyKey: keyRef.current });
      setReceipt(result.transaction);
      setUser?.((current) => ({ ...current, balance: result.newBalance }));
      setNotice(result.message);
      setOtp(''); setPin(''); setOtpInfo(null); keyRef.current = makeKey();
    } catch (err) {
      if (err.transaction) {
        setReceipt(err.transaction);
        if (err.transaction.status === 'failed') keyRef.current = makeKey();
      }
      setError(err.message || 'Withdrawal failed. Your balance was not debited.');
    }
    finally { setBusy(false); }
  };

  return <div className="mx-auto max-w-5xl space-y-6">
    <header className="border-b border-blue-900/50 pb-5">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">AdeTech Banking</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">Withdraw Money</h1>
      <p className="mt-2 text-sm leading-6 text-slate-300">Send funds to a Nigerian bank account using Paystack Transfers.</p>
    </header>
    <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
      <div className="mb-5 flex flex-wrap justify-between gap-2"><h2 className="text-base font-bold text-white">Withdrawal details</h2><p className="text-sm text-slate-300">Available balance: <b className="text-white">₦{Number(user?.balance || 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}</b></p></div>
      {error && <div role="alert" className="mb-4 rounded-lg border border-red-500/40 bg-red-950/40 p-3 text-sm text-red-200">{error}</div>}
      {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-sm text-emerald-200">{notice}</div>}
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm text-slate-200">Destination bank
          <select value={bankCode} onChange={(e) => { const selected = banks.find((b) => b.code === e.target.value); setBankCode(e.target.value); if (selected) setBankName(selected.name); }} className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white">
            <option value="">Choose a bank or enter one below</option>{banks.map((bank) => <option key={`${bank.code}-${bank.name}`} value={bank.code}>{bank.name}</option>)}
          </select>
          <input aria-label="Bank name" value={bankName} onChange={(e) => { setBankName(e.target.value); setBankCode(''); }} placeholder="Or enter bank name" className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white" />
        </label>
        <label className="space-y-2 text-sm text-slate-200">10-digit account number
          <input required inputMode="numeric" maxLength={10} pattern="[0-9]{10}" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="0123456789" className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white" />
        </label>
        <label className="space-y-2 text-sm text-slate-200">Amount (NGN)
          <input required type="number" min="100" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white" />
        </label>
        <div className="flex items-end text-xs text-slate-400">Paystack payout fee: ₦10.75. No account-name verification is requested.</div>
        <label className="space-y-2 text-sm text-slate-200">4-digit transaction PIN
          <input required type="password" inputMode="numeric" autoComplete="off" maxLength={4} pattern="[0-9]{4}" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white" />
        </label>
        <label className="space-y-2 text-sm text-slate-200">6-digit email OTP
          <input required inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} className="w-full rounded-lg border border-blue-900 bg-[#071527] p-3 text-white" />
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="button" disabled={busy} onClick={requestOtp} className="rounded-lg border border-blue-400 px-4 py-3 text-sm font-semibold text-blue-200 disabled:opacity-50">{busy ? 'Please wait…' : otpInfo ? 'Resend authorization OTP' : 'Send authorization OTP'}</button>
          <button type="submit" disabled={busy || !otpInfo} className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Processing…' : 'Authorize withdrawal'}</button>
        </div>
      </form>
      {!otpInfo && <p className="mt-4 text-xs text-slate-400">Request an OTP before authorizing. Withdrawals require a live Paystack secret key and enabled, funded Transfers.</p>}
    </section>
    {receipt && <section className="rounded-2xl border border-emerald-800 bg-[#0a1d36] p-5 text-sm text-slate-200">
      <h2 className={`text-lg font-bold ${receipt.status === 'failed' ? 'text-red-300' : receipt.status === 'pending' ? 'text-amber-300' : 'text-emerald-300'}`}>Withdrawal {receipt.status === 'completed' ? 'Successful' : receipt.status === 'pending' ? 'Pending' : 'Failed'}</h2>
      <p className="mt-2">₦{Number(receipt.amount).toLocaleString('en-NG', { minimumFractionDigits: 2 })} to {receipt.recipientBank} · {receipt.recipientAccountNumber}</p>
      <p className="mt-2 font-mono text-cyan-300">Reference: {receipt.reference}</p>
      <div className="mt-4 flex gap-3"><button onClick={() => downloadReceiptFile(receipt, user)} className="rounded-lg bg-blue-700 px-4 py-2">Download receipt</button><button onClick={() => printReceipt(receipt, user)} className="rounded-lg border border-blue-700 px-4 py-2">Print receipt</button></div>
    </section>}
    <Link to="/dashboard/transactions" className="inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">View transaction history</Link>
  </div>;
}

export default WithdrawMoney;
