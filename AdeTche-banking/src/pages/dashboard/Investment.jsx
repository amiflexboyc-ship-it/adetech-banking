function Investment() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Investment
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Explore investment options and review portfolio activity.
        </p>
      </header>

      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Investment products</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Investment products and account information will be displayed here after the investment service is connected.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {['Portfolio', 'Product information'].map((item) => (
            <div key={item} className="rounded-xl border border-blue-900/60 bg-[#071527] p-5">
              <h3 className="font-semibold text-white">{item}</h3>
              <p className="mt-2 text-xs text-slate-400">No investment data is available yet.</p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-xs leading-5 text-slate-400">No investment offer or return is represented on this page.</p>
      </section>
    </div>
  );
}

export default Investment;
