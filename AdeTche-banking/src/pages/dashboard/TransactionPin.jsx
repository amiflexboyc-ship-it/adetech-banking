function TransactionPin() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          Transaction PIN
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
          Manage the PIN used to authorize eligible transactions.
        </p>
      </header>

      <section className="max-w-2xl rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">PIN settings</h2>
        <p className="mt-2 text-sm leading-6 text-slate-300">PIN setup and changes must be handled by the secure transaction service.</p>
        <label className="mt-5 block text-xs font-semibold text-slate-300">
          New transaction PIN
          <input disabled type="password" inputMode="numeric" autoComplete="new-password" placeholder="Service unavailable" className="mt-2 w-full rounded-xl border border-blue-900/60 bg-[#071527] px-4 py-3 text-sm text-white placeholder:text-slate-500 disabled:opacity-60" />
        </label>
        <button type="button" disabled className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50">PIN service unavailable</button>
        <p className="mt-4 text-xs text-slate-400">Do not enter or share a PIN on this page.</p>
      </section>
    </div>
  );
}

export default TransactionPin;
