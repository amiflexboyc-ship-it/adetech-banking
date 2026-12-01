import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  function change(event) { setForm(current => ({ ...current, [event.target.name]: event.target.value })); }
  async function submit(event) {
    event.preventDefault(); setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match.');
    if (form.password.length < 8) return setError('Use a password with at least 8 characters.');
    setLoading(true);
    try { const data = await api.auth.register({ name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim(), password: form.password }); navigate('/verify-email', { replace: true, state: { email: form.email.trim(), devOtp: data.devOtp || null } }); }
    catch (err) { setError(err.message || 'Unable to create your account. Please try again.'); }
    finally { setLoading(false); }
  }
  const input = 'w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-white outline-none focus:border-blue-400';
  return <main className="min-h-screen bg-[#071527] px-4 py-10 text-white flex items-center justify-center"><section className="w-full max-w-lg"><Link to="/" className="mb-7 block text-center text-2xl font-bold">Ade<span className="text-blue-400">Tech</span> Banking</Link><div className="rounded-3xl border border-blue-900/70 bg-[#0a1d36] p-6 shadow-2xl sm:p-8"><h1 className="text-2xl font-bold">Create your account</h1><p className="mt-2 text-sm text-slate-400">Get started with secure digital banking.</p>{error && <p role="alert" className="mt-5 rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-sm text-red-300">{error}</p>}<form onSubmit={submit} className="mt-6 space-y-4"><div><label htmlFor="register-name" className="mb-2 block text-sm">Full name</label><input id="register-name" name="name" autoComplete="name" required maxLength={100} value={form.name} onChange={change} className={input} /></div><div><label htmlFor="register-email" className="mb-2 block text-sm">Email address</label><input id="register-email" name="email" type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={change} className={input} /></div><div><label htmlFor="register-phone" className="mb-2 block text-sm">Phone number <span className="text-slate-500">(optional)</span></label><input id="register-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={change} className={input} /></div><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="register-password" className="mb-2 block text-sm">Password</label><input id="register-password" name="password" type="password" autoComplete="new-password" minLength={8} required value={form.password} onChange={change} className={input} /></div><div><label htmlFor="register-confirm" className="mb-2 block text-sm">Confirm password</label><input id="register-confirm" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required value={form.confirmPassword} onChange={change} className={input} /></div></div><button disabled={loading} className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500 disabled:opacity-60">{loading ? 'Creating account…' : 'Create account'}</button></form><p className="mt-6 text-center text-sm text-slate-400">Already have an account? <Link to="/login" className="font-semibold text-blue-400">Sign in</Link></p></div></section></main>;
}
