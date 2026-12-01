import BankingPageShell from './BankingPageShell';

function AirtimeData() {
  return (
    <BankingPageShell title="Airtime & Data" description="Manage airtime top-ups and mobile data bundles.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-5 sm:p-7">
        <h2 className="text-base font-bold text-white">Choose a service</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {['Airtime', 'Data bundles'].map((service) => (
            <div key={service} className="rounded-xl border border-blue-900/60 bg-[#071527] p-5">
              <h3 className="font-semibold text-white">{service}</h3>
              <p className="mt-2 text-xs leading-5 text-slate-400">Network selection and purchase options will appear when the mobile top-up service is connected.</p>
              <button type="button" disabled className="mt-4 rounded-lg bg-blue-900/50 px-4 py-2 text-xs font-semibold text-blue-200 opacity-60">
                Service unavailable
              </button>
            </div>
          ))}
        </div>
      </section>
    </BankingPageShell>
  );
}

export default AirtimeData;
