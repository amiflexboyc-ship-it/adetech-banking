import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function Loans() {
  return (
    <BankingPageShell title="Loans" description="Review loan options and manage your borrowing journey.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Loan services</h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
          Loan eligibility, terms, and applications are not available until the lending service is connected.
        </p>
        <div className="mt-5 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-sm text-slate-400">
          There are no loan applications to display.
        </div>
        <Link to="/dashboard/support" className="mt-5 inline-flex rounded-lg border border-blue-700 px-4 py-2.5 text-sm font-semibold text-blue-200 hover:bg-blue-950/50">
          Contact customer support
        </Link>
      </section>
    </BankingPageShell>
  );
}

export default Loans;
