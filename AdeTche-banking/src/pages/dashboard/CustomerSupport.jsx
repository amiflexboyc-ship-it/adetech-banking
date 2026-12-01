import BankingPageShell from './BankingPageShell';
import { Link } from 'react-router-dom';

function CustomerSupport() {
  return (
    <BankingPageShell title="Customer Support" description="Find help with your AdeTech account and banking services.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">How can we help?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">Support case tracking is not connected yet. For now, you can use the public contact page.</p>
        <Link to="/#contact" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
          Go to contact page
        </Link>
      </section>
    </BankingPageShell>
  );
}

export default CustomerSupport;
