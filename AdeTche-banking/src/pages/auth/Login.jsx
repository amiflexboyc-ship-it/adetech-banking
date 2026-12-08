
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut
} from 'firebase/auth';

import { auth } from '../../firebase/config';

  export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState(location.state?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(location.state?.logoutError || '');
  const [loading, setLoading] = useState(false);

  async function finishLogin(user) {
    // Email must be verified before accessing the banking dashboard.
    if (!user.emailVerified) {
      navigate('/verify-email', {
        replace: true,
        state: { email: user.email }
      });
      return;
    }

    const destination =
      location.state?.from?.pathname || '/dashboard/overview';

    navigate(
      destination === '/' || destination === '/dashboard'
        ? '/dashboard/overview'
        : destination,
      { replace: true }
    );
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await finishLogin(result.user);
    } catch (err) {
      const messages = {
        'auth/invalid-credential': 'Incorrect email or password.',
        'auth/user-not-found': 'No account was found with this email.',
        'auth/wrong-password': 'Incorrect email or password.',
        'auth/too-many-requests':
          'Too many attempts. Please try again later.',
        'auth/network-request-failed':
          'Network error. Check your internet connection.'
      };

      setError(
        messages[err.code] ||
        err.message ||
        'Unable to sign in. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function googleLogin() {
    setError('');
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();

      const result = await signInWithPopup(auth, provider);

      await finishLogin(result.user);
    } catch (err) {
      setError(
        err.message || 'Google sign-in failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#071527] px-4 py-12 text-white flex items-center justify-center">
      <section className="w-full max-w-md">

        <Link
          to="/"
          className="mb-8 block text-center text-2xl font-bold"
        >
          Ade<span className="text-blue-400">Tech</span> Banking
        </Link>

        <div className="rounded-3xl border border-blue-900/70 bg-[#0a1d36] p-6 shadow-2xl sm:p-8">

          <h1 className="text-2xl font-bold">
            Welcome back
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Sign in securely to your AdeTech account.
          </p>

          {location.state?.registered && (
            <p className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-950/50 p-3 text-sm text-emerald-300">
              Email verified. You can now sign in.
            </p>
          )}

          {location.state?.passwordReset && (
            <p className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-950/50 p-3 text-sm text-emerald-300">
              Password updated. Sign in with your new password.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          <form onSubmit={submit} className="mt-6 space-y-5">

            <div>
              <label
                htmlFor="login-email"
                className="mb-2 block text-sm"
              >
                Email address
              </label>

              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 outline-none focus:border-blue-400"
              />
            </div>

            <div>
              <div className="mb-2 flex justify-between">
                <label
                  htmlFor="login-password"
                  className="text-sm"
                >
                  Password
                </label>
              </div>

              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 outline-none focus:border-blue-400"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>

          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-blue-900"></div>
            <span className="text-xs text-slate-400">
              OR
            </span>
            <div className="h-px flex-1 bg-blue-900"></div>
          </div>

          <button
            type="button"
            onClick={googleLogin}
            disabled={loading}
            className="w-full rounded-xl border border-blue-900 px-4 py-3 font-semibold hover:bg-[#102744] disabled:opacity-60"
          >
            Continue with Google
          </button>

          <p className="mt-6 text-center text-sm text-slate-400">
            New to AdeTech?{' '}
            <Link
              to="/register"
              className="font-semibold text-blue-400"
            >
              Create an account
            </Link>
          </p>

        </div>
      </section>
    </main>
  );
}
