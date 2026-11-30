"use client";
import { useActionState } from "react";
import { Mail, Lock } from "lucide-react";
import { login } from "@/lib/actions-auth";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, null);
  const wrap = "relative";
  const icon = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted";
  return (
    <form action={action} className="space-y-4">
      <div className={wrap}>
        <Mail size={16} className={icon} />
        <input name="email" type="email" required autoComplete="username" placeholder="Email" className="input !py-3 !pl-10" />
      </div>
      <div className={wrap}>
        <Lock size={16} className={icon} />
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Password"
          className="input !py-3 !pl-10"
        />
      </div>
      {state?.error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-300">{state.error}</p>}
      <button disabled={pending} className="btn w-full !py-3">
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
