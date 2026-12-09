import { Link } from 'react-router-dom';

function AccountSecurity() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Account Security
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Review the security options available for your AdeTech account.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <Link to="/dashboard/transaction-pin" className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 transition hover:border-blue-600">
          <h2 className="font-bold text-white">Transaction PIN</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Open transaction PIN settings.</p>
        </Link>
        <Link to="/dashboard/profile" className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 transition hover:border-blue-600">
          <h2 className="font-bold text-white">Profile & Security</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Review account verification and security status.</p>
        </Link>
        <div className="sm:col-span-2 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-xs leading-6 text-slate-400">
          Account security controls require a connected security service. Never share your password or transaction PIN.
        </div>
      </section>
    </div>
  );
}

export default AccountSecurity;
