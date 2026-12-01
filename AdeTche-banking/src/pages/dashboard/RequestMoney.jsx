import BankingPageShell from './BankingPageShell';

function RequestMoney() {
  return (
    <BankingPageShell title="Request Money" description="Prepare and track requests for money from other people.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Create a money request</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-slate-300">
            Request from
            <input disabled placeholder="Name or account number" className="mt-2 w-full rounded-xl border border-blue-900/60 bg-[#071527] px-4 py-3 text-sm text-white placeholder:text-slate-500 disabled:opacity-60" />
          </label>
          <label className="text-xs font-semibold text-slate-300">
            Amount
            <input disabled type="number" min="0" placeholder="₦0.00" className="mt-2 w-full rounded-xl border border-blue-900/60 bg-[#071527] px-4 py-3 text-sm text-white placeholder:text-slate-500 disabled:opacity-60" />
          </label>
        </div>
        <button type="button" disabled className="mt-5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50">
          Request service unavailable
        </button>
        <p className="mt-3 text-xs text-slate-400">Request creation and tracking require a connected money-request service.</p>
      </section>
    </BankingPageShell>
  );
}

export default RequestMoney;
