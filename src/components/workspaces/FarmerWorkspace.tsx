"use client";

import { useState } from "react";
import {
  Search,
  Package,
  ShoppingCart,
  ChevronRight,
  Leaf,
  ArrowRight,
  MapPin,
  MoreVertical,
  BarChart3,
  Plus,
  X,
  Volume2,
  Clock,
  Recycle,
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

export function FarmerWorkspace() {
  const {
    state,
    kpis,
    addListing,
    divertToCircular,
    joinPool,
    advanceClock,
    setActiveSection,
  } = useAgriDev();

  const [searchQuery, setSearchQuery] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Add New Produce form state
  const [cropKey, setCropKey] = useState<CropKey>("tomatoes");
  const [grade, setGrade] = useState<ProduceGrade>("Grade-A");
  const [crateCount, setCrateCount] = useState(5);
  const [weightKg, setWeightKg] = useState(100);
  const [ghanaPostGps, setGhanaPostGps] = useState("NT-015-9902");
  const [imageUrl, setImageUrl] = useState<string | undefined>();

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

  const filteredProduce = state.listings.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.cropName.toLowerCase().includes(q) ||
      item.marketLocation.toLowerCase().includes(q) ||
      item.originRegion.toLowerCase().includes(q)
    );
  });

  const handleQuickLog = (e: React.FormEvent) => {
    e.preventDefault();
    const factor = CROP_FAO_FACTORS[cropKey];
    addListing({
      cropName: `${factor.label} (${grade})`,
      cropKey,
      grade,
      marketLocation: state.currentUser?.region || "Accra, Ghana",
      originRegion: "Northern (Tamale)",
      farmerName: state.currentUser?.fullName || "Ama Mensah",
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
      `Welcome ${state.currentUser?.fullName ?? "Ama"}. You have ${activeLots.length} products listed totaling ${totalCratesReady} crates. ` +
        `Your Circular Credits balance is ${kpis.creditBalance} points. ` +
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
      {/* Hero Banner — "Your farm, your marketplace." */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F3D24] via-[#165B33] to-[#1F7A44] p-4 text-white shadow-sm sm:p-6">
        {/* Right-side Farmer Photo with seamless gradient blend */}
        <div
          role="img"
          aria-label="Farmer holding a wooden crate of fresh produce"
          className="pointer-events-none absolute inset-y-0 right-0 w-[46%] bg-cover bg-top opacity-95 sm:w-[42%]"
          style={{ backgroundImage: "url('/images/farmer-hero.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-gradient-to-r from-[#165B33] via-[#165B33]/35 to-transparent sm:w-[44%]" />

        <div className="relative z-10 max-w-[65%] sm:max-w-[58%]">
          <h2 className="text-2xl font-extrabold leading-[1.12] tracking-tight sm:text-3xl">
            Your farm,
            <span className="block text-[#6EE755]">your marketplace.</span>
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
            Sell your harvest directly to consumers. Grow your business with AgriDev.
          </p>

          {/* Embedded Pill Search Input */}
          <div className="mt-3.5 flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-slate-800 shadow-sm sm:mt-4 sm:max-w-sm">
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search produce, orders..."
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
            />
          </div>
        </div>
      </section>

      {/* 2-Column Stat Cards: Products Listed & Orders Received */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => setActiveSection("listings")}
          className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 text-left shadow-xs transition-all hover:border-emerald-300 hover:shadow-sm sm:gap-3.5 sm:p-4"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D] sm:h-12 sm:w-12">
            <Package className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-slate-600 sm:text-xs">
              Products Listed
            </p>
            <p className="mt-0.5 text-xl font-extrabold leading-none text-[#0F172A] sm:text-2xl">
              {String(activeLots.length).padStart(2, "0")}
            </p>
            <p className="mt-1 truncate text-[10px] font-bold text-[#16A34A] sm:text-xs">
              &uarr; +20% this month
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("pools")}
          className="flex items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 text-left shadow-xs transition-all hover:border-amber-300 hover:shadow-sm sm:gap-3.5 sm:p-4"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309] sm:h-12 sm:w-12">
            <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-slate-600 sm:text-xs">
              Orders Received
            </p>
            <p className="mt-0.5 text-xl font-extrabold leading-none text-[#0F172A] sm:text-2xl">
              {String(ordersReceivedCount).padStart(2, "0")}
            </p>
            <p className="mt-1 truncate text-[10px] font-bold text-[#16A34A] sm:text-xs">
              &uarr; +33% this month
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
        </button>
      </section>

      {/* "Your Produce" Section */}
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
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline sm:text-sm"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="space-y-2.5">
          {filteredProduce.slice(0, 5).map((item) => {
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
                className="relative rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs transition-all hover:border-emerald-200 sm:p-3.5"
              >
                <div className="flex items-center gap-3">
                  {/* Crop Thumbnail */}
                  <div
                    role="img"
                    aria-label={item.cropName}
                    className="h-16 w-20 shrink-0 rounded-xl bg-slate-100 bg-cover bg-center sm:h-[72px] sm:w-24"
                    style={{ backgroundImage: `url('${thumbUrl}')` }}
                  />

                  {/* Produce Details */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="truncate text-sm font-extrabold text-[#0F172A] sm:text-base">
                        {item.cropName.replace(/ \(.+\)/, "")}
                      </h4>

                      {/* Status Pill + Menu */}
                      <div className="flex shrink-0 items-center gap-1">
                        {done ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
                            <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            Diverted
                          </span>
                        ) : snap.isRescueTier ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Rescue -{snap.discountAppliedPct}%
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                            <span className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
                            Listed
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuId((cur) => (cur === item.id ? null : item.id))
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          aria-label={`Actions for ${item.cropName}`}
                        >
                          <MoreVertical className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 sm:text-xs">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                        {item.marketLocation}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3 w-3 shrink-0 text-slate-400" />
                        {item.weightKg} kg available
                      </span>
                    </p>

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold text-[#15803D] sm:text-base">
                        GH&#x20B5; {pricePerKg}/kg
                      </p>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {item.crateCount} crates &bull; {item.grade}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expandable Quick Action Drawer (Shelf Life + BSF Divert) */}
                {openMenuId === item.id && (
                  <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                    <ShelfLifeMeter
                      cropName={item.cropName}
                      baseShelfLifeHours={item.shelfLifeTotalHours}
                      elapsedHours={snap.elapsedHours}
                      avgTempC={item.avgTempC}
                      excursionCount={item.excursionCount}
                      compact
                    />
                    {!done && (
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            divertToCircular(item.id);
                            setOpenMenuId(null);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <Recycle className="h-3.5 w-3.5" />
                          Divert to BSF (+50 pts)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {filteredProduce.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              No produce matches &ldquo;{searchQuery}&rdquo;.
            </div>
          )}
        </div>
      </section>

      {/* "Ready to sell more?" CTA Banner */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-gradient-to-r from-[#DDF3DC] via-[#E5F6E4] to-[#D4EFD3] p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/75 text-[#14532D] shadow-xs">
            <BarChart3 className="h-6 w-6" />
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

      {/* Secondary Farmer Tools: Pickup Pool, BSF & Voice Controls */}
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
                {kpis.creditBalance} pts &bull; GH&#x20B5;{kpis.totalRevenueProtectedGhs.toLocaleString()} saved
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
            <button
              type="button"
              onClick={() => advanceClock(4)}
              className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <Clock className="h-3.5 w-3.5" />
              +4h
            </button>
          </div>
        </div>
      </section>

      {/* Live Map showing approaching Pickup Trucks & Nearby Buyers */}
      <LiveShipmentMap compact />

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
