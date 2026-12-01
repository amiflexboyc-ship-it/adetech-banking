function BankingPageShell({ title, description, children }) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="border-b border-blue-900/50 pb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
          AdeTech Banking
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">{description}</p>
      </header>
      {children}
    </div>
  );
}

export default BankingPageShell;
