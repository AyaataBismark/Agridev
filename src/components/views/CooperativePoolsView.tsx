"use client";

import { useState } from "react";
import { Users, Plus, Truck, Bike, CheckCircle2, X } from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { WoodenCrateArtwork } from "@/components/Artwork";

export function CooperativePoolsView() {
  const { state, joinPool, createPool } = useAgriDev();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("Somanya Feeder Mango Express");
  const [poolType, setPoolType] = useState<"truckload" | "milk_run">("truckload");
  const [corridor, setCorridor] = useState("Somanya -> Tema -> Madina");
  const [cropName, setCropName] = useState("Mangoes");
  const [cratesTarget, setCratesTarget] = useState(20);
  const [pickupWindow, setPickupWindow] = useState("Tomorrow 06:00 GMT");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createPool({
      title,
      poolType,
      corridor,
      cropName,
      cratesTarget: Number(cratesTarget) || 20,
      pickupWindow,
    });
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F1E36]">
            Cooperative Harvest Pooling & Milk-Run Bundling
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Virtual truckload manifests for smallholder farmers plus 2 km /
            15-minute neighborhood Aboboyaa & okada delivery bundles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D56D8] px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700"
        >
          <Plus className="h-3.5 w-3.5" />
          Create Pool
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              New Cooperative Harvest Pool
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-semibold text-slate-700">
              Pool Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Pool Type
              <select
                value={poolType}
                onChange={(e) =>
                  setPoolType(e.target.value as "truckload" | "milk_run")
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
              >
                <option value="truckload">Virtual Truckload Manifest</option>
                <option value="milk_run">2 km Milk-Run Bundle (15-min)</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Corridor
              <input
                value={corridor}
                onChange={(e) => setCorridor(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Crop
              <input
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Target Crates
              <input
                type="number"
                min={6}
                value={cratesTarget}
                onChange={(e) => setCratesTarget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Pickup Window
              <input
                value={pickupWindow}
                onChange={(e) => setPickupWindow(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#1D56D8] px-4 py-2 text-xs font-bold text-white hover:bg-blue-700"
            >
              Launch Pool
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {state.pools.map((pool) => {
          const pct = Math.min(
            100,
            Math.round((pool.cratesFilled / pool.cratesTarget) * 100)
          );
          const isFull = pool.cratesFilled >= pool.cratesTarget;
          return (
            <div
              key={pool.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[#1D56D8]">
                      {pool.poolCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        pool.poolType === "milk_run"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-blue-50 text-[#1D56D8]"
                      }`}
                    >
                      {pool.poolType === "milk_run" ? (
                        <Bike className="h-3 w-3" />
                      ) : (
                        <Truck className="h-3 w-3" />
                      )}
                      {pool.poolType === "milk_run"
                        ? `${pool.radiusKm} km Milk-Run`
                        : "Truckload"}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-slate-900">
                    {pool.title}
                  </h3>
                  <p className="text-xs text-slate-500">{pool.corridor}</p>
                </div>
                <WoodenCrateArtwork className="h-14 w-16 shrink-0" />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-[11px]">
                <div>
                  <span className="text-slate-500">Crop</span>
                  <p className="font-bold text-slate-900">{pool.cropName}</p>
                </div>
                <div>
                  <span className="text-slate-500">Pickup</span>
                  <p className="font-bold text-slate-900">{pool.pickupWindow}</p>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-slate-700">
                    <Users className="h-3.5 w-3.5 text-slate-500" />
                    {pool.cratesFilled} / {pool.cratesTarget} Crates (
                    {pool.contributorCount} farmers)
                  </span>
                  <span className="font-bold text-[#1D56D8]">{pct}%</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isFull ? "bg-[#059669]" : "bg-[#1D56D8]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              <div className="mt-4">
                {isFull ? (
                  <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-50 py-2 text-xs font-bold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Manifest Full · Ready to Dispatch
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => joinPool(pool.id, 2)}
                      className="flex-1 rounded-lg bg-[#1D56D8] px-3 py-2 text-xs font-bold text-white hover:bg-blue-700"
                    >
                      +2 Crates
                    </button>
                    <button
                      type="button"
                      onClick={() => joinPool(pool.id, 4)}
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-[#1D56D8] hover:bg-blue-100"
                    >
                      +4 Crates
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
