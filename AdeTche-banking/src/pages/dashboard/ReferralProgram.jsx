import BankingPageShell from './BankingPageShell';

function ReferralProgram() {
  return (
    <BankingPageShell title="Referral Program" description="Invite others to discover AdeTech Banking.">
      <section className="rounded-2xl border border-blue-900/50 bg-[#0a1d36]/90 p-6 sm:p-8">
        <h2 className="text-base font-bold text-white">Your invitations</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Referral links, eligibility details, and reward tracking will be displayed when the referral service is connected.</p>
        <div className="mt-5 rounded-xl border border-blue-900/50 bg-[#071527] p-4 text-sm text-slate-400">No referral activity to display.</div>
      </section>
    </BankingPageShell>
  );
}

export default ReferralProgram;
