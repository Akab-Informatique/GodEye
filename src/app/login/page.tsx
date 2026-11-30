import { Eye } from "lucide-react";
import LoginForm from "./form";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-slate-950 px-4">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-indigo-600/40 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[34rem] w-[34rem] rounded-full bg-cyan-500/30 blur-[120px]" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-white/[.06] p-8 shadow-2xl backdrop-blur-xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-lg">
            <Eye size={22} />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">GodEye</h1>
            <p className="text-sm text-slate-400">Steamatic operations platform</p>
          </div>
        </div>
        <h2 className="mb-1 text-2xl font-semibold text-white">Welcome back</h2>
        <p className="mb-6 text-sm text-slate-400">Sign in to continue.</p>
        <LoginForm />
      </div>
    </main>
  );
}
