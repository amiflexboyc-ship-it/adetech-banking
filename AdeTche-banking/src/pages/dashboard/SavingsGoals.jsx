import BankingPageShell from './BankingPageShell';

function SavingsGoals() {
  return (
    <BankingPageShell title="Savings Goals" description="Plan for upcoming expenses and track your savings targets.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Your goals</h2>
        <div className="mt-4 rounded-xl border border-dashed border-blue-800/70 bg-[#071527] p-6 text-center">
          <p className="font-semibold text-slate-200">No savings goals to show</p>
          <p className="mt-2 text-sm text-slate-400">Goal creation and progress tracking will be available when savings services are connected.</p>
        </div>
        <button type="button" disabled className="mt-5 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50">Create a goal</button>
      </section>
    </BankingPageShell>
  );
}

export default SavingsGoals;
