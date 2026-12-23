"use client";

import { useState } from "react";
import { Shield, Lock, Loader2 } from "lucide-react";

export function AdminGateLogin() {
  const [email, setEmail] = useState("");
  const [passkey, setPasskey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passkey }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Invalid credentials.");
        setSubmitting(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Authentication request failed.");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0F1E36] p-4 text-white">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#152847] p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/20 text-purple-300">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight">
              Restricted Access
            </h1>
            <p className="text-[11px] text-slate-300">
              Server-verified session required
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <label className="block text-xs font-semibold text-slate-200">
            Email
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-purple-400 focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold text-slate-200">
            Password / Passkey
            <input
              type="password"
              required
              autoComplete="current-password"
              value={passkey}
              onChange={(e) => setPasskey(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-purple-400 focus:outline-none"
            />
          </label>

          {error && (
            <p className="rounded-lg border border-rose-400/30 bg-rose-500/20 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#7C3AED] py-2.5 text-sm font-bold text-white hover:bg-purple-600 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            Sign In Securely
          </button>
        </form>
      </div>
    </div>
  );
}
