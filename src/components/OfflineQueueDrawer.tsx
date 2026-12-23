"use client";

import {
  X,
  WifiOff,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Wifi,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";

export function OfflineQueueDrawer() {
  const {
    state,
    offlineDrawerOpen,
    setOfflineDrawerOpen,
    toggleOfflineMode,
    retryOfflineAction,
    resolveOfflineConflict,
  } = useAgriDev();

  if (!offlineDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
        onClick={() => setOfflineDrawerOpen(false)}
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 bg-[#0F1E36] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {state.isOfflineMode ? (
              <WifiOff className="h-5 w-5 text-amber-400" />
            ) : (
              <Wifi className="h-5 w-5 text-emerald-400" />
            )}
            <div>
              <h2 className="text-sm font-extrabold">
                Offline Sync Queue ({state.offlineQueue.length})
              </h2>
              <p className="text-[11px] text-slate-300">
                {state.isOfflineMode
                  ? "Offline Mode Active — caching field actions"
                  : "Online — ready to flush remaining items"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOfflineDrawerOpen(false)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10"
            aria-label="Close offline queue drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">
            Network State
          </span>
          <button
            type="button"
            onClick={toggleOfflineMode}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold text-white ${
              state.isOfflineMode
                ? "bg-[#059669] hover:bg-emerald-700"
                : "bg-amber-500 hover:bg-amber-600"
            }`}
          >
            {state.isOfflineMode ? "Reconnect & Sync" : "Simulate Offline"}
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {state.offlineQueue.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-xs font-bold text-slate-900">
                All Field Actions Synced
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Switch to Offline Mode or trigger the Offline Conflict sandbox
                scenario to test per-item conflict resolution.
              </p>
            </div>
          ) : (
            state.offlineQueue.map((item) => {
              const isConflict = item.status === "conflict";
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 text-xs ${
                    isConflict
                      ? "border-rose-300 bg-rose-50/60"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        isConflict
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {isConflict ? "CONFLICT" : "PENDING"} &middot; {item.type}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {item.timestamp}
                    </span>
                  </div>
                  <p className="mt-1.5 font-bold text-slate-900">
                    {item.summary}
                  </p>
                  {item.errorNote && (
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-rose-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      {item.errorNote}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center gap-2">
                    {isConflict ? (
                      <button
                        type="button"
                        onClick={() => resolveOfflineConflict(item.id)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700"
                      >
                        Resolve Local & Merge
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => retryOfflineAction(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1D56D8] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Retry Sync
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
