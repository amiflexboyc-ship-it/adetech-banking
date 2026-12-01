import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function WithdrawMoney() {
  return (
    <BankingPageShell title="Withdraw Money" description="Review withdrawal options for your AdeTech account.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Withdrawal destination</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Choose a linked bank account and confirm the amount after withdrawal services are enabled.
        </p>
        <div className="mt-5 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-sm text-slate-400">
          No withdrawal destination is available yet.
        </div>
        <p className="mt-4 text-xs text-slate-400">No withdrawal can be submitted from this page yet.</p>
        <Link to="/dashboard/transactions" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
          View transaction history
        </Link>
      </section>
    </BankingPageShell>
  );
}

export default WithdrawMoney;
