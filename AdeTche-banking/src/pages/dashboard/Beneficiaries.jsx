import { Link } from 'react-router-dom';
import BankingPageShell from './BankingPageShell';

function Beneficiaries() {
  return (
    <BankingPageShell title="Beneficiaries" description="Keep trusted payment recipients organized for future transfers.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 text-center sm:p-10">
        <h2 className="text-lg font-bold text-white">Your saved beneficiaries will appear here</h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-300">
          Beneficiary management is not connected yet. You can still send a transfer by entering recipient details.
        </p>
        <Link to="/dashboard/transfer" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
          Send money
        </Link>
      </section>
    </BankingPageShell>
  );
}

export default Beneficiaries;
