import BankingPageShell from './BankingPageShell';

function ManageDevices() {
  return (
    <BankingPageShell title="Manage Devices" description="Review devices associated with your account.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Signed-in devices</h2>
        <div className="mt-4 rounded-xl border border-dashed border-blue-800/70 bg-[#071527] p-6 text-center">
          <p className="font-semibold text-slate-200">Device history is not available</p>
          <p className="mt-2 text-sm text-slate-400">Device history and session controls will appear when device management is connected.</p>
        </div>
      </section>
    </BankingPageShell>
  );
}

export default ManageDevices;
