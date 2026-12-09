import { Link } from 'react-router-dom';

function Loans() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Loans
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Review loan options and manage your borrowing journey.
        </p>
      </header>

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
    </div>
  );
}

export default Loans;
