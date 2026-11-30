import { Eye, ShieldCheck, Activity, Boxes } from "lucide-react";
import LoginForm from "./form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen overflow-hidden bg-[#05070f] lg:grid-cols-2">
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="drift pointer-events-none absolute -left-32 -top-32 h-[36rem] w-[36rem] rounded-full bg-violet-600/40 blur-[130px]" />
      <div className="drift pointer-events-none absolute -bottom-40 right-0 h-[32rem] w-[32rem] rounded-full bg-cyan-500/30 blur-[130px] [animation-delay:-6s]" />

      <section className="relative hidden flex-col justify-between p-14 lg:flex">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-brand to-cyan text-slate-950 shadow-lg shadow-brand/40">
            <Eye size={22} strokeWidth={2.5} />
          </div>
          <span className="text-xl font-semibold tracking-tight">GodEye</span>
        </div>
        <div>
          <p className="mb-4 font-mono text-xs uppercase tracking-[.3em] text-cyan">Steamatic operations</p>
          <h1 className="max-w-lg text-5xl font-semibold leading-[1.05] tracking-tight">
            Every job. Every site.
            <span className="bg-gradient-to-r from-brand to-cyan bg-clip-text text-transparent"> One view.</span>
          </h1>
          <div className="mt-10 grid max-w-md gap-4 text-sm text-muted">
            {[
              [Activity, "Live job data synced from PSA"],
              [Boxes, "Inventory and equipment across working sites"],
              [ShieldCheck, "Role-based access, module by module"],
            ].map(([Icon, t], i) => {
              const I = Icon as typeof Eye;
              return (
                <div key={i} className="flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-lg border border-line bg-white/5 text-cyan">
                    <I size={16} />
                  </span>
                  {t as string}
                </div>
              );
            })}
          </div>
        </div>
        <p className="font-mono text-xs text-muted">© Steamatic / Akab Informatique</p>
      </section>

      <section className="relative grid place-items-center px-5 py-12">
        <div className="glow fade-up w-full max-w-md rounded-3xl bg-white/[.05] p-9 shadow-2xl backdrop-blur-2xl">
          <h2 className="mb-1 text-2xl font-semibold">Welcome back</h2>
          <p className="mb-7 text-sm text-muted">Sign in to your workspace.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
