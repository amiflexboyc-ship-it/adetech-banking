import { Link } from 'react-router-dom';

function CustomerSupport() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Customer Support
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Find help with your AdeTech account and banking services.
        </p>
      </header>

      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">How can we help?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Support case tracking is not connected yet. For now, you can return to your overview or reach us on the main page.
        </p>
        <Link to="/dashboard/overview" className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
          Back to overview
        </Link>
      </section>
    </div>
  );
}

export default CustomerSupport;
