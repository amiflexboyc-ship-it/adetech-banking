import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function SpendingAnalytics() {
  return (
    <BankingPageShell title="Spending Analytics" description="Understand your spending with a clear view of your account activity.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">Spending overview</h2>
          <span className="rounded-lg border border-blue-900/60 bg-[#071527] px-3 py-1.5 text-xs text-slate-400">Analytics not connected</span>
        </div>
        <div className="mt-5 flex min-h-48 items-center justify-center rounded-xl border border-dashed border-blue-800/70 bg-[#071527] p-6 text-center">
          <p className="max-w-md text-sm leading-6 text-slate-400">Category totals and spending trends will appear here when analytics are connected to your transaction history.</p>
        </div>
        <Link to="/dashboard/transactions" className="mt-5 inline-flex text-sm font-semibold text-blue-300 hover:text-blue-200">Review transactions</Link>
      </section>
    </BankingPageShell>
  );
}

export default SpendingAnalytics;
