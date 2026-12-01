import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function MySavings() {
  return (
    <BankingPageShell title="My Savings" description="View and manage your savings with AdeTech.">
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5">
          <p className="text-xs text-slate-400">Savings balance</p>
          <p className="mt-2 text-2xl font-bold text-white">Not available</p>
          <p className="mt-2 text-xs text-slate-400">Savings account connection required.</p>
        </div>
        <div className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5">
          <p className="text-xs text-slate-400">Savings goals</p>
          <p className="mt-2 text-2xl font-bold text-white">Plan ahead</p>
          <Link to="/dashboard/savings-goals" className="mt-3 inline-block text-sm font-semibold text-blue-300 hover:text-blue-200">View savings goals</Link>
        </div>
      </section>
    </BankingPageShell>
  );
}

export default MySavings;
