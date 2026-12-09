import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../../firebase/config';
import api from '../../api';

function Logout() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
      await api.auth.logout();
      navigate('/login', { replace: true });
    } catch (logoutError) {
      const message = logoutError.message || 'The server could not confirm logout. Your local session has been cleared.';
      navigate('/login', { replace: true, state: { logoutError: message } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Logout
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          End your AdeTech Banking session securely.
        </p>
      </header>

      <section className="max-w-xl rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Are you sure you want to log out?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">You will need to sign in again to access your banking dashboard.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={handleLogout} disabled={loading} className="rounded-lg bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-600 disabled:opacity-60">
            {loading ? 'Logging out...' : 'Confirm logout'}
          </button>
          <button type="button" onClick={() => navigate('/dashboard/overview')} className="rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-200 hover:bg-blue-950/50">
            Stay signed in
          </button>
        </div>
      </section>
    </div>
  );
}

export default Logout;
