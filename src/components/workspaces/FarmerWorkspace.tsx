"use client";

import { useState } from "react";
import {
  Sprout,
  ShoppingCart,
  Coins,
  Recycle,
  MapPin,
  ArrowRight,
  Leaf,
  MoreHorizontal,
  Plus,
  X,
  Volume2,
  CheckCircle2,
  Truck,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { CircularSproutArtwork, WoodenCrateArtwork } from "@/components/Artwork";
import { ShelfLifeMeter } from "@/components/ShelfLifeMeter";
import {
  CROP_FAO_FACTORS,
  computePerishability,
  speakText,
} from "@/lib/fao";
import type { CropKey, ProduceGrade } from "@/types/agridev";

const FARMER_CROP_IMAGES: Record<string, string> = {
  tomatoes:
    "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=600&q=80",
  plantains:
    "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80",
  onions:
    "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=600&q=80",
  peppers:
    "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=600&q=80",
  mangoes:
    "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=600&q=80",
  pineapples:
    "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=600&q=80",
  garden_eggs:
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Garden_Egg%28Fresh%29.jpg",
};

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return "Good morning,";
  if (hr < 17) return "Good afternoon,";
  return "Good evening,";
}

export function FarmerWorkspace() {
  const {
    state,
    kpis,
    addListing,
    divertToCircular,
    joinPool,
    respondToEnquiry,
    setActiveSection,
  } = useAgriDev();

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Add New Produce form state
  const [cropKey, setCropKey] = useState<CropKey>("tomatoes");
  const [grade, setGrade] = useState<ProduceGrade>("Grade-A");
  const [crateCount, setCrateCount] = useState(5);
  const [weightKg, setWeightKg] = useState(100);
  const [ghanaPostGps, setGhanaPostGps] = useState("NT-015-9902");
  const [imageUrl, setImageUrl] = useState<string | undefined>();

  const farmerName = state.currentUser?.fullName || "Ama Mensah";
  const activeLots = state.listings.filter(
    (l) => l.status !== "rescued" && l.status !== "diverted" && l.status !== "sold"
  );
  const ordersReceivedCount =
    state.listings.filter((l) => l.status === "rescued" || l.status === "sold").length +
    state.shipments.length;

  const totalCratesReady = activeLots.reduce((s, l) => s + l.crateCount, 0);
  const myPool = state.pools[0];
  const poolPct = myPool
    ? Math.min(100, Math.round((myPool.cratesFilled / myPool.cratesTarget) * 100))
    : 0;

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    const factor = CROP_FAO_FACTORS[cropKey];
    addListing({
      cropName: `${factor.label} (${grade})`,
      cropKey,
      grade,
      marketLocation: state.currentUser?.region || "Tamale Central",
      originRegion: "Northern (Tamale)",
      farmerName,
      weightKg,
      crateCount,
      basePriceGhs: Math.round(weightKg * factor.defaultPricePerKgGhs),
      shelfLifeTotalHours: factor.defaultShelfLifeHours,
      ghanaPostGps: ghanaPostGps.toUpperCase() || "NT-015-9902",
      imageUrl,
    });
    setAddModalOpen(false);
    setImageUrl(undefined);
  };

  const handleVoiceBrief = () => {
    speakText(
      `Welcome ${farmerName}. You have ${activeLots.length} products listed totaling ${totalCratesReady} crates. ` +
        `Total sales protected is ${kpis.totalRevenueProtectedGhs} Ghana cedis, and ${kpis.wasteDivertedTons.toFixed(1)} tons of food diverted. ` +
        `Pickup pool is ${poolPct} percent full.`
    );
  };

  const handlePhotoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () =>
      setImageUrl(typeof reader.result === "string" ? reader.result : undefined);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {/* Greeting Hero Banner */}
      <section className="relative min-h-[152px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F3D24] via-[#165B33] to-[#1F7A44] p-4 text-white shadow-sm sm:min-h-[172px] sm:p-6">
        <div
          role="img"
          aria-label="Farmer holding a wooden crate of fresh produce"
          className="pointer-events-none absolute inset-y-0 right-0 w-[44%] bg-cover bg-top opacity-95 sm:w-[40%]"
          style={{ backgroundImage: "url('/images/buyer-hero.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[46%] bg-gradient-to-r from-[#165B33] via-[#165B33]/35 to-transparent sm:w-[42%]" />

        <div className="relative z-10 max-w-[65%] sm:max-w-[60%]">
          <h2 className="text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">
            {getGreeting()}
            <span className="block text-[#6EE755]">{farmerName}! &#x1F44B;</span>
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
            Your farm, your marketplace. Let&apos;s grow together.
          </p>
        </div>
      </section>

      {/* 4 Compact KPI Cards */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        <button
          type="button"
          onClick={() => setActiveSection("listings")}
          className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-left shadow-xs transition-all hover:border-emerald-400 sm:p-3.5"
        >
          <div className="flex items-center gap-2">
            <Sprout className="h-5 w-5 shrink-0 text-[#15803D]" />
            <span className="text-xl font-extrabold leading-none text-[#0F172A] sm:text-2xl">
              {activeLots.length}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-700 sm:text-xs">
            Products Listed
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#16A34A]">&uarr; +20%</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("pools")}
          className="rounded-2xl border border-[#FDE68A] bg-[#FEF3C7]/65 p-3 text-left shadow-xs transition-all hover:border-amber-400 sm:p-3.5"
        >
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 shrink-0 text-[#B45309]" />
            <span className="text-xl font-extrabold leading-none text-[#0F172A] sm:text-2xl">
              {ordersReceivedCount}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-700 sm:text-xs">
            Orders Received
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#16A34A]">&uarr; +33%</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("impact")}
          className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-left shadow-xs transition-all hover:border-emerald-400 sm:p-3.5"
        >
          <div className="flex items-center gap-1.5">
            <Coins className="h-5 w-5 shrink-0 text-[#15803D]" />
            <span className="truncate text-lg font-extrabold leading-none text-[#0F172A] sm:text-xl">
              GH&#x20B5; {kpis.totalRevenueProtectedGhs.toLocaleString()}
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-700 sm:text-xs">
            Total Sales
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#16A34A]">&uarr; +42%</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("circular")}
          className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-3 text-left shadow-xs transition-all hover:border-blue-400 sm:p-3.5"
        >
          <div className="flex items-center gap-2">
            <Recycle className="h-5 w-5 shrink-0 text-[#0284C7]" />
            <span className="text-xl font-extrabold leading-none text-[#0F172A] sm:text-2xl">
              {kpis.wasteDivertedTons.toFixed(1)} t
            </span>
          </div>
          <p className="mt-1.5 truncate text-[11px] font-semibold text-slate-700 sm:text-xs">
            Food Diverted
          </p>
          <p className="mt-0.5 text-[11px] font-bold text-[#16A34A]">&uarr; +18%</p>
        </button>
      </section>

      {/* Live Pickup & Delivery Tracker */}
      <section className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#16A34A] sm:h-5 sm:w-5" />
            <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
              Live Pickup &amp; Delivery Tracker
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("pools")}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
          >
            <span>View Full Map</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <LiveShipmentMap compact />
      </section>

      {/* Your Produce Horizontal Card Row */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#16A34A] sm:h-5 sm:w-5" />
            <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
              Your Produce
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("listings")}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
          >
            <span>Manage Products</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar grid auto-cols-[62%] grid-flow-col gap-3 overflow-x-auto pb-1 sm:grid-flow-row sm:grid-cols-3 sm:overflow-visible">
          {state.listings.slice(0, 6).map((item) => {
            const snap = computePerishability(item, state.clockOffsetHours);
            const done =
              item.status === "rescued" ||
              item.status === "diverted" ||
              item.status === "sold";
            const pricePerKg = Math.max(
              1,
              Math.round(snap.effectivePriceGhs / Math.max(1, item.weightKg))
            );
            const thumbUrl =
              item.imageUrl ??
              FARMER_CROP_IMAGES[item.cropKey] ??
              FARMER_CROP_IMAGES.tomatoes;

            return (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-xs"
              >
                <div className="relative h-24 w-full overflow-hidden rounded-xl bg-slate-100 sm:h-28">
                  <div
                    role="img"
                    aria-label={item.cropName}
                    className="h-full w-full bg-cover bg-center"
                    style={{ backgroundImage: `url('${thumbUrl}')` }}
                  />
                  {done ? (
                    <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-slate-800/85 px-2 py-0.5 text-[10px] font-bold text-white">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      Diverted
                    </span>
                  ) : snap.isRescueTier ? (
                    <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      Rescue -{snap.discountAppliedPct}%
                    </span>
                  ) : (
                    <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      <CheckCircle2 className="h-3 w-3" />
                      Listed
                    </span>
                  )}
                </div>

                <div className="mt-2">
                  <h4 className="truncate text-sm font-extrabold text-[#0F172A]">
                    {item.cropName.replace(/ \(.+\)/, "")}
                  </h4>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500">
                    {item.weightKg} kg available
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#15803D]">
                      GH&#x20B5; {pricePerKg}/kg
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMenuId((cur) => (cur === item.id ? null : item.id))
                      }
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      aria-label={`More options for ${item.cropName}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {openMenuId === item.id && (
                  <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5">
                    <ShelfLifeMeter
                      cropName={item.cropName}
                      baseShelfLifeHours={item.shelfLifeTotalHours}
                      elapsedHours={snap.elapsedHours}
                      avgTempC={item.avgTempC}
                      excursionCount={item.excursionCount}
                      compact
                    />
                    {!done && (
                      <button
                        type="button"
                        onClick={() => {
                          divertToCircular(item.id);
                          setOpenMenuId(null);
                        }}
                        className="inline-flex w-full items-center justify-center gap-1 rounded-xl bg-[#059669] py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <Recycle className="h-3.5 w-3.5" />
                        Divert to BSF (+50 pts)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* "Ready to sell more?" CTA Banner */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-gradient-to-r from-[#DDF3DC] via-[#E5F6E4] to-[#D4EFD3] p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#14532D] shadow-xs">
            <Sprout className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#0F172A]">
              Ready to sell more?
            </h3>
            <p className="text-xs text-slate-700">
              List your harvest and reach more consumers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#14532D] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#0F3D24] sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          Add New Produce
        </button>
      </section>

      {/* Secondary Farmer Tools: Pickup Pool, Circular Credits & Voice */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Pickup Pool &bull; Next Truck 17:30 GMT
              </h4>
              <p className="mt-1 text-lg font-extrabold text-[#1D56D8]">
                {myPool?.cratesFilled ?? 14}/{myPool?.cratesTarget ?? 20} crates
              </p>
            </div>
            <WoodenCrateArtwork className="h-10 w-12" />
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1D56D8]"
              style={{ width: `${poolPct}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Truck className="h-3.5 w-3.5 text-[#1D56D8]" />
              Kofi Asante &bull; #AG-482
            </span>
            <button
              type="button"
              onClick={() => (myPool ? joinPool(myPool.id, 2) : setActiveSection("pools"))}
              className="rounded-lg bg-[#1D56D8] px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700"
            >
              Add +2 Crates
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
                Circular Credits &amp; Voice
              </h4>
              <p className="mt-1 text-lg font-extrabold text-[#15803D]">
                {kpis.creditBalance} pts &bull; {totalCratesReady} crates ready
              </p>
            </div>
            <CircularSproutArtwork className="h-10 w-12" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => divertToCircular()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#059669] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              <Recycle className="h-3.5 w-3.5" />
              BSF (+50 pts)
            </button>
            <button
              type="button"
              onClick={handleVoiceBrief}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Volume2 className="h-3.5 w-3.5 text-[#15803D]" />
              Listen
            </button>
          </div>
        </div>
      </section>

      {/* Incoming Buyer Purchase Enquiries */}
      {(state.enquiries ?? []).length > 0 && (
        <section className="rounded-2xl border border-[#E2EAE5] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#17251E]">
              Buyer Purchase Enquiries ({(state.enquiries ?? []).length})
            </h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-[#047A43]">
              Live Marketplace
            </span>
          </div>
          <div className="mt-3 space-y-2.5">
            {(state.enquiries ?? []).map((enq) => (
              <div
                key={enq.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2EAE5] bg-[#F3F7F5]/60 p-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-[#17251E]">
                    {enq.buyerName} &rarr; {enq.cropName}
                  </p>
                  <p className="text-[11px] text-[#718078]">
                    {enq.quantityKg} kg &bull; Proposed GH&#x20B5;{enq.proposedPriceGhs} &bull; {enq.createdAt}
                  </p>
                  {enq.note && (
                    <p className="mt-0.5 italic text-[11px] text-[#17251E]/80">
                      &ldquo;{enq.note}&rdquo;
                    </p>
                  )}
                </div>
                {enq.status === "pending" ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => respondToEnquiry(enq.id, "accepted")}
                      className="rounded-full bg-[#047A43] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#079B50]"
                    >
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => respondToEnquiry(enq.id, "declined")}
                      className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                    >
                      Decline
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      enq.status === "accepted"
                        ? "bg-emerald-100 text-[#047A43]"
                        : "bg-rose-100 text-rose-700"
                    }`}
                  >
                    {enq.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Add New Produce Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add New Produce"
        >
          <div
            className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs"
            onClick={() => setAddModalOpen(false)}
          />
          <form
            onSubmit={handleQuickLog}
            className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-slate-200 bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Add New Produce
                </h3>
                <p className="text-[11px] text-slate-500">
                  Works offline — saves locally when signal drops
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="col-span-2 text-xs font-semibold text-slate-700">
                Select Crop
                <select
                  value={cropKey}
                  onChange={(e) => setCropKey(e.target.value as CropKey)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold"
                >
                  {Object.entries(CROP_FAO_FACTORS).map(([key, v]) => (
                    <option key={key} value={key}>
                      {v.label} ({v.defaultShelfLifeHours}h shelf life)
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Grade
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as ProduceGrade)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold"
                >
                  <option value="Grade-A">Grade-A (Fresh)</option>
                  <option value="Grade-B">Grade-B (Rescue)</option>
                  <option value="Grade-C">Grade-C (BSF)</option>
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Crates
                <input
                  type="number"
                  min={1}
                  value={crateCount}
                  onChange={(e) => {
                    const c = Number(e.target.value) || 1;
                    setCrateCount(c);
                    setWeightKg(c * 20);
                  }}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold"
                />
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Est. Weight (kg)
                <input
                  type="number"
                  min={10}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value) || 10)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold"
                />
              </label>

              <label className="text-xs font-semibold text-slate-700">
                Farm GPS Pin
                <input
                  value={ghanaPostGps}
                  onChange={(e) => setGhanaPostGps(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-mono text-xs"
                />
              </label>

              <label className="col-span-2 text-xs font-semibold text-slate-700">
                Product photo (optional)
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs"
                />
              </label>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-full bg-[#14532D] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#0F3D24]"
            >
              Publish Harvest Batch {state.isOfflineMode ? "(Save Offline)" : ""}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
