import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { sendEmailVerification } from 'firebase/auth';
import { auth } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, loading: authLoading, refreshUser } = useAuth();

  const [email, setEmail] = useState(location.state?.email || '');
  const [error, setError] = useState(
    location.state?.verificationEmailFailed
      ? 'Account created, but the verification email could not be dispatched automatically. Click "Resend verification email" below.'
      : ''
  );
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const activeEmail = user?.email || auth.currentUser?.email;
    if (activeEmail && !email) {
      setEmail(activeEmail);
    }
  }, [user, email]);

  async function verify(event) {
    event.preventDefault();

    setError('');
    setMessage('');
    setLoading(true);

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        setError('Your session has expired. Please sign in again.');
        return;
      }

      const refreshedUser = await refreshUser();

      if (refreshedUser?.emailVerified) {
        navigate('/login', {
          replace: true,
          state: {
            email: refreshedUser.email,
            verified: true
          }
        });
      } else {
        setError(
          'Your email has not been verified yet. Open the verification link in your email, then try again.'
        );
      }
    } catch (err) {
      const errorMessages = {
        'auth/too-many-requests':
          'Too many verification checks. Please wait a moment and try again.',
        'auth/network-request-failed':
          'Network error. Check your internet connection.'
      };
      setError(errorMessages[err.code] || err.message || 'Unable to check email verification.');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError('');
    setMessage('');
    setLoading(true);

    try {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        setError('Please sign in again before requesting another verification email.');
        return;
      }

      await sendEmailVerification(currentUser);

      setMessage('A new verification link has been sent. Please check your inbox and spam folder.');
    } catch (err) {
      if (err.code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait before requesting another email.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Network error. Check your internet connection.');
      } else {
        setError(err.message || 'Unable to resend verification email.');
      }
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return (
      <main className="min-h-screen bg-[#071527] flex items-center justify-center text-white">
        Checking your account...
      </main>
    );
  }

  const hasActiveSession = Boolean(user || auth.currentUser);

  return (
    <main className="min-h-screen bg-[#071527] px-4 py-12 text-white flex items-center justify-center">
      <section className="w-full max-w-md">

        <Link to="/" className="mb-8 block text-center text-2xl font-bold">
          Ade<span className="text-blue-400">Tech</span> Banking
        </Link>

        <div className="rounded-3xl border border-blue-900/70 bg-[#0a1d36] p-6 shadow-2xl sm:p-8">

          <h1 className="text-2xl font-bold">
            Verify your email
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            We have sent a verification link to your email address.
            Open the email and click the link to verify your account.
          </p>

          <div className="mt-5">
            <label className="mb-2 block text-sm">
              Email address
            </label>

            <input
              type="email"
              value={email}
              readOnly
              className="w-full rounded-xl border border-blue-900 bg-[#071527] px-4 py-3 text-slate-300 outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-950/50 p-3 text-sm text-red-300"
            >
              {error}
            </p>
          )}

          {message && (
            <p
              role="status"
              className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-950/50 p-3 text-sm text-emerald-300"
            >
              {message}
            </p>
          )}

          <form onSubmit={verify} className="mt-6">
            <button
              type="submit"
              disabled={loading || !hasActiveSession}
              className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold hover:bg-blue-500 disabled:opacity-60"
            >
              {loading ? 'Checking...' : "I've verified my email"}
            </button>
          </form>

          <button
            type="button"
            onClick={resend}
            disabled={loading || !hasActiveSession}
            className="mt-5 w-full text-sm font-medium text-blue-400 disabled:opacity-50"
          >
            Resend verification email
          </button>

          <p className="mt-5 text-center text-sm">
            <Link to="/login" className="text-blue-400">
              Back to sign in
            </Link>
          </p>

        </div>
      </section>
    </main>
  );
}
