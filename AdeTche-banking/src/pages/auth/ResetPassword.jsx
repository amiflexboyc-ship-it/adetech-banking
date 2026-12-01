import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../../api';

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await api.auth.resetPassword(email.trim(), otp.trim(), password);
      navigate('/login', { replace: true, state: { email: email.trim(), passwordReset: true } });
    } catch (err) {
      setError(err.message || 'Unable to reset your password. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071527] px-4 py-12 text-white flex items-center justify-center">
      <section className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center text-2xl font-bold tracking-tight">Ade<span className="text-blue-400">Tech</span> Banking</Link>
        <div className="rounded-3xl border border-blue-900/70 bg-[#0a1d36] p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-bold">Choose a new password</h1>
          <p className="mt-2 text-sm text-slate-400">Enter the recovery code from your email and set a new password.</p>
          {location.state?.message && <p className="mt-4 rounded-xl border border-blue-500/30 bg-blue-950/30 p-3 text-sm text-blue-200">{location.state.message}</p>}
          {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-sm text-red-300">{error}</p>}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div><label htmlFor="reset-email" className="mb-2 block text-sm font-medium text-slate-200">Email address</label><input id="reset-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-white outline-none focus:border-blue-400" /></div>
            <div><label htmlFor="reset-otp" className="mb-2 block text-sm font-medium text-slate-200">Recovery code</label><input id="reset-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit code" className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 font-mono tracking-[0.3em] text-white outline-none focus:border-blue-400" /></div>
            <div><label htmlFor="new-password" className="mb-2 block text-sm font-medium text-slate-200">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-white outline-none focus:border-blue-400" /></div>
            <div><label htmlFor="confirm-new-password" className="mb-2 block text-sm font-medium text-slate-200">Confirm new password</label><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-white outline-none focus:border-blue-400" /></div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-60">{loading ? 'Updating password…' : 'Update password'}</button>
          </form>
          <p className="mt-5 text-center text-sm text-slate-400"><Link to="/login" className="text-blue-400 hover:text-blue-300">Back to sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
