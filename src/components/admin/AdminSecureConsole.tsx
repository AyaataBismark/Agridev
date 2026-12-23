"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Shield,
  LogOut,
  KeyRound,
  FileJson,
  Database,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

interface AuditRow {
  id: string;
  admin_id: string;
  action: string;
  target_id: string;
  ip: string;
  timestamp: string;
}

interface OverviewData {
  admin: {
    id: string;
    email: string;
    authMode: string;
    stepUpVerified: boolean;
  };
  supabaseConnected: boolean;
  counts: {
    listings: number;
    shipments: number;
    impactLedger: number;
    pools: number;
  };
  auditLogs: AuditRow[];
}

const EARTH_PRIZE_BUDGET = [
  { item: "Solar Micro-Cooling & 200 Ventilated Crates", amount: 3200, color: "bg-emerald-500" },
  { item: "SMS / USSD Gateway (*713#) & Offline Sync", amount: 2400, color: "bg-[#1D56D8]" },
  { item: "Last-Mile Doorstep & Milk-Run Incentives", amount: 2000, color: "bg-amber-500" },
  { item: "Cloud Hosting, Mapping & Paystack Escrow", amount: 1400, color: "bg-[#7C3AED]" },
  { item: "Farmer & Market Queen Training Workshops", amount: 1000, color: "bg-[#0F1E36]" },
];

export function AdminSecureConsole({
  adminEmail,
  authMode,
}: {
  adminEmail: string;
  authMode: string;
}) {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [stepCode, setStepCode] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setErrorMsg(null);
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 403) {
      window.location.reload();
      return;
    }
    if (!res.ok) {
      setErrorMsg("Unable to load overview.");
      return;
    }
    const json = (await res.json()) as OverviewData;
    setOverview(json);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadOverview();
  }, [loadOverview]);

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.reload();
  };

  const handleStepUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const res = await fetch("/api/admin/step-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: stepCode }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setErrorMsg(data.error || "Verification failed.");
      return;
    }
    setStepCode("");
    setStepUpOpen(false);
    setStatusMsg("Step-up MFA verified for 5 minutes.");
    await loadOverview();
  };

  const handleExportEvidence = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = await fetch("/api/admin/export", { method: "POST" });
    if (res.status === 401) {
      setStepUpOpen(true);
      setErrorMsg("Step-up MFA verification is required before exporting.");
      return;
    }
    if (!res.ok) {
      setErrorMsg("Export denied.");
      return;
    }
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agridev-admin-evidence-pack.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Evidence pack exported and logged to audit trail.");
    await loadOverview();
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0F1E36] via-[#4C1D95] to-[#6D28D9] p-5 text-white shadow-sm">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-purple-200">
                Hardened Admin Control Room &bull; noindex
              </p>
              <h1 className="text-xl font-extrabold">AGRIDEV Operations</h1>
              <p className="text-xs text-purple-100">
                {adminEmail} &bull; Auth: {authMode.toUpperCase()} &bull; Idle timeout: 15 min
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setStepUpOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold hover:bg-white/25"
            >
              <KeyRound className="h-4 w-4" />
              {overview?.admin.stepUpVerified ? "MFA Active" : "Step-Up MFA"}
            </button>
            <button
              type="button"
              onClick={handleExportEvidence}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#4C1D95] hover:bg-purple-50"
            >
              <FileJson className="h-4 w-4" />
              Export Evidence
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-800">
            <AlertTriangle className="h-4 w-4" />
            {errorMsg}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Listings (DB)</p>
            <p className="mt-1 text-2xl font-extrabold text-[#0F1E36]">
              {overview?.counts.listings ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Shipments (DB)</p>
            <p className="mt-1 text-2xl font-extrabold text-[#1D56D8]">
              {overview?.counts.shipments ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-semibold text-slate-500">Impact Ledger</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {overview?.counts.impactLedger ?? "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Database className="h-3.5 w-3.5" /> Backend
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900">
              {overview?.supabaseConnected ? "Supabase RLS" : "Env Passkey Mode"}
            </p>
          </div>
        </div>

        {/* Step-Up MFA Panel */}
        {stepUpOpen && (
          <form
            onSubmit={handleStepUp}
            className="rounded-2xl border border-purple-300 bg-white p-5 shadow-sm"
          >
            <h2 className="text-sm font-extrabold text-[#0F1E36]">
              Step-Up MFA Verification (Required for Exports & Deletes)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enter your secondary admin verification code to unlock privileged
              actions for 5 minutes.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="password"
                required
                value={stepCode}
                onChange={(e) => setStepCode(e.target.value)}
                placeholder="Secondary MFA / step-up code"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white hover:bg-purple-700"
              >
                Verify
              </button>
              <button
                type="button"
                onClick={() => setStepUpOpen(false)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Budget + Audit Log */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
            <h2 className="text-sm font-extrabold text-[#0F1E36]">
              Earth Prize 2027 — $10,000 Budget
            </h2>
            <div className="mt-4 space-y-3">
              {EARTH_PRIZE_BUDGET.map((b) => {
                const pct = Math.round((b.amount / 10000) * 100);
                return (
                  <div key={b.item}>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">{b.item}</span>
                      <span className="font-extrabold text-slate-900">
                        ${b.amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${b.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0F1E36]">
                Server Audit Log (`admin_audit_log`)
              </h2>
              <button
                type="button"
                onClick={() => void loadOverview()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className="h-3 w-3" /> Refresh
              </button>
            </div>
            <div className="mt-3 max-h-[300px] overflow-x-auto overflow-y-auto">
              <table className="w-full min-w-[520px] text-left text-[11px]">
                <thead className="border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="py-2 pr-3">Action</th>
                    <th className="py-2 pr-3">Admin</th>
                    <th className="py-2 pr-3">Target</th>
                    <th className="py-2 pr-3">IP</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(overview?.auditLogs ?? []).map((row) => (
                    <tr key={row.id}>
                      <td className="py-2 pr-3 font-mono font-bold text-[#4C1D95]">
                        {row.action}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-600">
                        {row.admin_id}
                      </td>
                      <td className="py-2 pr-3 text-slate-700">{row.target_id}</td>
                      <td className="py-2 pr-3 font-mono text-slate-500">{row.ip}</td>
                      <td className="py-2 text-slate-500">
                        {new Date(row.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                  {(overview?.auditLogs ?? []).length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-400">
                        No audit entries yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
