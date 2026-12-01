import BankingPageShell from './BankingPageShell';

function AddMoney() {
  return (
    <BankingPageShell title="Add Money" description="Choose a secure way to fund your AdeTech account.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Funding methods</h2>
        <p className="mt-2 text-sm text-slate-300">Select a method to see its funding instructions when available.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {['Bank transfer', 'Debit card'].map((method) => (
            <button key={method} type="button" disabled className="rounded-xl border border-blue-900/60 bg-[#071527] p-5 text-left opacity-70">
              <span className="block font-semibold text-white">{method}</span>
              <span className="mt-2 block text-xs text-slate-400">Funding service connection required</span>
            </button>
          ))}
        </div>
        <p className="mt-5 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-xs leading-6 text-slate-400">
          Funding is not available from this screen until a payment provider is connected.
        </p>
      </section>
    </BankingPageShell>
  );
}

export default AddMoney;
