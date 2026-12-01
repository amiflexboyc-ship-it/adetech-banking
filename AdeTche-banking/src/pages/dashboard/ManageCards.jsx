import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function ManageCards() {
  return (
    <BankingPageShell title="Manage Cards" description="Review your AdeTech cards and available card controls.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Card controls</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Your current cards and card-management options are available on the virtual cards page.</p>
        <Link to="/dashboard/cards" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
          View virtual cards
        </Link>
      </section>
    </BankingPageShell>
  );
}

export default ManageCards;
