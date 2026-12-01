import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function AccountSecurity() {
  return (
    <BankingPageShell title="Account Security" description="Review the security options available for your AdeTech account.">
      <section className="grid gap-4 sm:grid-cols-2">
        <Link to="/dashboard/transaction-pin" className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 transition hover:border-blue-600">
          <h2 className="font-bold text-white">Transaction PIN</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Open transaction PIN settings.</p>
        </Link>
        <Link to="/dashboard/devices" className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 transition hover:border-blue-600">
          <h2 className="font-bold text-white">Manage devices</h2>
          <p className="mt-2 text-sm leading-6 text-slate-400">Review device and session controls.</p>
        </Link>
        <div className="sm:col-span-2 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-xs leading-6 text-slate-400">
          Account security controls require a connected security service. Never share your password or transaction PIN.
        </div>
      </section>
    </BankingPageShell>
  );
}

export default AccountSecurity;
