import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function ScheduledPayments() {
  return (
    <BankingPageShell title="Scheduled Payments" description="Review and organize payments you plan to make later.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Upcoming payments</h2>
        <div className="mt-4 rounded-xl border border-dashed border-blue-800/70 bg-[#071527] p-6 text-center">
          <p className="font-semibold text-slate-200">No scheduled payments</p>
          <p className="mt-2 text-sm text-slate-400">Scheduling, editing, and cancellation will be available after the payment scheduler is connected.</p>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/dashboard/transfer" className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">Send money</Link>
          <Link to="/dashboard/bills" className="rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-200 hover:bg-blue-950/50">Pay a bill</Link>
        </div>
      </section>
    </BankingPageShell>
  );
}

export default ScheduledPayments;
