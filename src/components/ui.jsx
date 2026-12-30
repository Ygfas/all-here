export function GlassCard({ children, className = "", ...props }) {
  return (
    <section className={`glass p-5 sm:p-7 ${className}`} {...props}>
      {children}
    </section>
  );
}

export function NeuButton({ children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`neu-btn px-3.5 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

export function PrimaryButton({ children, className = "", ...props }) {
  return (
    <button
      type="button"
      {...props}
      className={`btn-primary px-4 py-2.5 text-sm font-semibold transition hover:brightness-105 disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-200/80 text-slate-700",
    indigo: "bg-indigo-100 text-indigo-700",
    cyan: "bg-cyan-100 text-cyan-800",
    green: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-700",
  };
  return <span className={`chip ${tones[tone] ?? tones.slate}`}>{children}</span>;
}

export function PanelTitle({ children, hint }) {
  return (
    <header className="mb-5">
      <h2 className="text-lg font-bold tracking-tight text-slate-900">{children}</h2>
      {hint && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">{hint}</p>}
    </header>
  );
}

export function Notice({ children, tone = "error", className = "" }) {
  const cls =
    tone === "error"
      ? "bg-red-50 text-red-700 ring-red-200"
      : "bg-cyan-50 text-cyan-900 ring-cyan-200";
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-3 py-2 text-sm ring-1 ${cls} ${className}`}>
      {children}
    </p>
  );
}
