import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api.auth.forgotPassword(email.trim());
      navigate('/reset-password', { state: { email: email.trim(), message: result.message } });
    } catch (err) {
      setError(err.message || 'Unable to request a password reset. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071527] px-4 py-12 text-white flex items-center justify-center">
      <section className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center text-2xl font-bold tracking-tight">Ade<span className="text-blue-400">Tech</span> Banking</Link>
        <div className="rounded-3xl border border-blue-900/70 bg-[#0a1d36] p-6 shadow-2xl sm:p-8">
          <h1 className="text-2xl font-bold">Reset your password</h1>
          <p className="mt-2 text-sm text-slate-400">Enter your account email and we’ll send you a recovery code.</p>
          {error && <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-sm text-red-300">{error}</p>}
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div><label htmlFor="forgot-email" className="mb-2 block text-sm font-medium text-slate-200">Email address</label><input id="forgot-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-500/30" /></div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold transition hover:bg-blue-500 disabled:opacity-60">{loading ? 'Sending code…' : 'Send recovery code'}</button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-400"><Link to="/login" className="text-blue-400 hover:text-blue-300">Back to sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
