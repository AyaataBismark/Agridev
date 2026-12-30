"use client";

import { useState } from "react";
import {
  Star,
  Recycle,
  Truck,
  ArrowUpRight,
  Gift,
  ShieldCheck,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { CircularSproutArtwork } from "@/components/Artwork";
import { AGRI_PHOTOS } from "@/lib/agriPhotos";

export function CircularCreditsView() {
  const {
    state,
    kpis,
    divertToCircular,
    verifyPendingCredit,
    redeemCircularCredits,
    reserveBackhaul,
  } = useAgriDev();

  // #13 Contamination / Intake Gate checks
  const [noPlastic, setNoPlastic] = useState(true);
  const [noMetal, setNoMetal] = useState(true);
  const [dryContainment, setDryContainment] = useState(true);
  const [moistureOk, setMoistureOk] = useState(true);

  const [ledgerTab, setLedgerTab] = useState<
    "ALL" | "pending" | "verified" | "redeemed"
  >("ALL");

  const gatePassed = noPlastic && noMetal && dryContainment && moistureOk;

  const gradeCBatches = state.listings.filter(
    (l) => l.grade === "Grade-C" && l.status !== "diverted" && l.status !== "rescued"
  );

  const filteredCredits = state.creditEntries.filter((c) => {
    if (ledgerTab === "ALL") return true;
    return (c.status ?? "verified") === ledgerTab;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F1E36]">
            Circular &ldquo;Grade-C&rdquo; Diversion & Ledger-Backed Points
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Zero-landfill fallback with 4-point intake contamination gate,
            Pending/Verified/Redeemed credit ledger, and return-leg backhaul
            for crates, inputs & circular compost.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {kpis.pendingCredits > 0 && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-right">
              <p className="text-[10px] font-bold uppercase text-[#1D56D8]">
                Pending
              </p>
              <p className="text-sm font-extrabold text-[#0F1E36]">
                +{kpis.pendingCredits} pts
              </p>
            </div>
          )}
          <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2">
            <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-800">
                Verified Balance
              </p>
              <p className="text-lg font-extrabold leading-tight text-amber-900">
                {kpis.creditBalance} pts
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Top Row: Contamination Gate + Reward Redemption */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs lg:col-span-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <CircularSproutArtwork className="h-24 w-28 shrink-0" />
            <div className="flex-1">
              <h3 className="text-base font-extrabold text-[#0F1E36]">
                BSF / Compost Intake & Contamination Gate
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                All 4 checks must pass before awarding <strong>+50 Circular Points</strong>.
              </p>
            </div>
          </div>

          {/* 4-Point Intake Gate (#13) */}
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {[
              [noPlastic, setNoPlastic, "No plastic bags / polythene"],
              [noMetal, setNoMetal, "No wire, glass or metal"],
              [dryContainment, setDryContainment, "Sealed crate (no leachate)"],
              [moistureOk, setMoistureOk, "Moisture & spoilage grade logged"],
            ].map(([checked, setter, label]) => (
              <button
                key={label as string}
                type="button"
                onClick={() =>
                  (setter as (fn: (v: boolean) => boolean) => void)((v) => !v)
                }
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-semibold ${
                  checked
                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${
                    checked ? "text-emerald-600" : "text-rose-400"
                  }`}
                />
                <span>{label as string}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => divertToCircular(undefined, gatePassed)}
            className={`mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-white ${
              gatePassed
                ? "bg-[#059669] hover:bg-emerald-700"
                : "bg-rose-600 hover:bg-rose-700"
            }`}
          >
            <Recycle className="h-4 w-4" />
            {gatePassed
              ? "Pass Gate & Divert (+50 Pending pts)"
              : "Gate Failed — Cannot Mint Points"}
          </button>

          {gradeCBatches.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Active Grade-C Lots Ready for Diversion
              </p>
              {gradeCBatches.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl bg-emerald-50/60 px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      {b.cropName} ({b.weightKg} kg)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {b.batchCode} &bull; {b.marketLocation}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => divertToCircular(b.id, gatePassed)}
                    className="rounded-lg bg-[#059669] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                  >
                    Divert (+50)
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Redeemable Input Rewards */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-amber-600" />
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Redeem Verified Credits for Farm &amp; Post-Harvest Inputs
            </h3>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              {
                title: "2x Subsidized Ventilated Plastic Crates",
                pts: 50,
                desc: "Reduces afternoon transit bruising by up to 60%",
                photo: AGRI_PHOTOS.cratesStack,
              },
              {
                title: "Solar Micro-Cooling Bay (48h Pass)",
                pts: 100,
                desc: "Reserve space at Madina or Tamale solar cold bay",
                photo: AGRI_PHOTOS.solarCooling,
              },
              {
                title: "Organic BSF Compost Fertilizer (25 kg)",
                pts: 150,
                desc: "Closed-loop soil nutrient return to partner farms",
                photo: AGRI_PHOTOS.compostSoil,
              },
            ].map((reward) => (
              <div
                key={reward.title}
                className="flex flex-col justify-between gap-2.5 rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5]/70 p-3.5"
              >
                <div className="flex items-start gap-2.5">
                  <div
                    role="img"
                    aria-label={reward.title}
                    className="h-14 w-16 shrink-0 rounded-xl bg-slate-200 bg-cover bg-center shadow-xs"
                    style={{ backgroundImage: `url('${reward.photo}')` }}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#17251E]">
                      {reward.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#718078]">
                      {reward.desc}
                    </p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      redeemCircularCredits(reward.pts, `Redeemed: ${reward.title}`)
                    }
                    className="rounded-full border border-amber-300 bg-amber-100/80 px-3 py-1 text-xs font-extrabold text-amber-900 hover:bg-amber-200"
                  >
                    {reward.pts} pts
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
            <div>
              <p className="font-extrabold text-[#0F172A]">Earn More Points</p>
              <p className="text-[11px] text-slate-600">
                Divert bruised Grade-C lots or reserve return backhauls to earn +50 pts.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Return-Leg Backhaul Matching (#8) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Truck className="h-5 w-5 text-[#1D56D8]" />
          <div>
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Return-Leg Backhaul Matching (Crates, Farm Inputs & Compost)
            </h3>
            <p className="text-xs text-slate-500">
              Empty northbound trucks carry pooled ventilated crates, seeds, and
              BSF compost fertilizer back to northern farms.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {state.backhaulLoads.map((bh) => {
            const pct = Math.round((bh.cratesReserved / bh.crateCapacity) * 100);
            return (
              <div
                key={bh.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">
                      {bh.carrierName}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-[#1D56D8]">
                      {bh.route}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Departs: {bh.departureWindow} &bull; Crates + Circular Inputs
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    -{bh.discountPct}% rate
                  </span>
                </div>
                <div className="mt-3">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                    <span>
                      {bh.cratesReserved} / {bh.crateCapacity} slots
                    </span>
                    <span>{pct}% full</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#1D56D8]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={bh.cratesReserved >= bh.crateCapacity}
                  onClick={() => reserveBackhaul(bh.id, 10)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#1D56D8] px-3 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:bg-slate-400"
                >
                  {bh.cratesReserved >= bh.crateCapacity
                    ? "Backhaul Full"
                    : "Reserve 10 Return Slots"}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ledger-Backed Circular Points Audit Trail (#14) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-[#0F1E36]">
            Ledger-Backed Circular Points Audit Trail
          </h3>
          <div className="flex items-center gap-1">
            {(["ALL", "pending", "verified", "redeemed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLedgerTab(tab)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize ${
                  ledgerTab === tab
                    ? "border-[#0F1E36] bg-[#0F1E36] text-white"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 divide-y divide-slate-100">
          {filteredCredits.map((c) => {
            const status = c.status ?? "verified";
            return (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        status === "pending"
                          ? "bg-blue-50 text-[#1D56D8]"
                          : status === "redeemed"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {status === "pending" ? (
                        <Clock className="h-3 w-3" />
                      ) : (
                        <ShieldCheck className="h-3 w-3" />
                      )}
                      {status}
                    </span>
                    <p className="font-bold text-slate-900">{c.description}</p>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {c.partnerFacility} &bull;{" "}
                    {new Date(c.timestamp).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {status === "pending" && (
                    <button
                      type="button"
                      onClick={() => verifyPendingCredit(c.id)}
                      className="rounded-lg bg-[#059669] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      Verify Intake
                    </button>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-extrabold ${
                      c.points > 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {c.points > 0 ? `+${c.points}` : c.points} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
