import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import BankingPageShell from './BankingPageShell';

function Logout() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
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
    <BankingPageShell title="Logout" description="End your AdeTech Banking session securely.">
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
    </BankingPageShell>
  );
}

export default Logout;
