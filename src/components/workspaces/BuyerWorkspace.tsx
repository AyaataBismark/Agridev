"use client";

import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Heart,
  KeyRound,
  Leaf,
  MapPin,
  Mic,
  Phone,
  PhoneCall,
  PhoneOff,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Star,
  Tag,
  Users,
  Volume2,
  X,
  Zap,
  Bike,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { ClimateReceiptCard } from "@/components/DashboardCards";
import { CropMiniBadge } from "@/components/Artwork";
import { computePerishability, formatHoursLabel, speakText } from "@/lib/fao";
import { computeArrheniusDecay, matchFlashBids } from "@/lib/advancedEngine";

const SHOP_CATEGORIES = [
  {
    id: "vegetables",
    label: "Vegetables",
    keywords: ["tomato", "pepper", "onion", "garden"],
    image:
      "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "fruits",
    label: "Fruits",
    keywords: ["mango", "pineapple", "plantain"],
    image:
      "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "cereals",
    label: "Cereals",
    keywords: ["maize", "corn", "rice", "millet"],
    image:
      "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "tubers",
    label: "Tubers",
    keywords: ["yam", "cassava", "plantain"],
    image:
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "legumes",
    label: "Legumes",
    keywords: ["bean", "cowpea", "groundnut"],
    image:
      "https://images.unsplash.com/photo-1515543904379-3d757afe72e4?auto=format&fit=crop&w=400&q=80",
  },
  {
    id: "greens",
    label: "Leafy Greens",
    keywords: ["kontomire", "spinach", "lettuce", "pepper"],
    image:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80",
  },
];

const TRUSTED_FARMERS = [
  {
    id: "kwame",
    farmName: "Kwame's Farm",
    farmerName: "Kwame Fuseini",
    crop: "Fresh Tomatoes & Peppers",
    rating: "4.8",
    sales: 120,
    distance: "2.5 km",
    photo: "/images/farmer-hero.jpg",
  },
  {
    id: "adwoa",
    farmName: "Adwoa Farms",
    farmerName: "Adwoa Sarfo",
    crop: "Leafy Greens & Garden Eggs",
    rating: "4.9",
    sales: 95,
    distance: "3.1 km",
    photo: "/images/farmer-adwoa.jpg",
  },
  {
    id: "mensah",
    farmName: "Mensah Agri",
    farmerName: "Ama Mensah",
    crop: "Plantains & Yellow Maize",
    rating: "4.7",
    sales: 87,
    distance: "4.0 km",
    photo: "/images/farmer-hero.jpg",
  },
];

const buyerCropImages: Record<string, string> = {
  tomatoes:
    "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=85",
  plantains:
    "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85",
  onions:
    "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=85",
  peppers:
    "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=800&q=85",
  mangoes:
    "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=85",
  pineapples:
    "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=85",
  garden_eggs:
    "https://upload.wikimedia.org/wikipedia/commons/a/a4/Garden_Egg%28Fresh%29.jpg",
};

const farmerPhoneByName: Record<string, string> = {
  "Ama Mensah": "+233200000101",
  "Kwame Fuseini": "+233200000102",
  "Akua Boateng": "+233200000103",
  "Kofi Osei": "+233200000104",
  "Esi Takyi": "+233200000105",
  "Yaw Agbenyega": "+233200000106",
  "Ibrahim Alhassan": "+233200000107",
  "Adwoa Sarfo": "+233200000108",
};

function BuyerMarketHome() {
  const { state, setActiveSection } = useAgriDev();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItemIds, setCartItemIds] = useState<string[]>(() =>
    state.listings.slice(0, 2).map((item) => item.id)
  );
  const [chatFarmer, setChatFarmer] = useState<{ name: string; crop: string } | null>(
    null
  );
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<string[]>([]);
  const [callFarmer, setCallFarmer] = useState<{ name: string; crop: string } | null>(
    null
  );
  const [callMuted, setCallMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);

  const listings = state.listings.filter(
    (l) => l.status !== "rescued" && l.status !== "diverted" && l.status !== "sold"
  );

  const visibleListings = listings.filter((item) => {
    const matchesSearch =
      !search.trim() ||
      `${item.cropName} ${item.farmerName} ${item.marketLocation} ${item.originRegion}`
        .toLowerCase()
        .includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (!selectedCategory) return true;
    const cat = SHOP_CATEGORIES.find((c) => c.id === selectedCategory);
    if (!cat) return true;
    const hay = `${item.cropName} ${item.cropKey}`.toLowerCase();
    return cat.keywords.some((kw) => hay.includes(kw));
  });

  const cartListings = listings.filter((item) => cartItemIds.includes(item.id));

  const toggleCart = (id: string) => {
    setCartItemIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
    );
  };

  const toggleWishlist = (id: string) => {
    setWishlistIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Search & Filter Bar + Cart Trigger */}
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
          <Search className="h-4 w-4 shrink-0 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search fresh produce, farmers..."
            className="min-w-0 flex-1 bg-transparent text-xs font-medium text-slate-800 outline-none placeholder:text-slate-400 sm:text-sm"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedCategory(null);
            setSearch("");
          }}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-[#E8F5E9] text-[#15803D] hover:bg-[#DCFCE7]"
          aria-label="Reset filters"
          title="Reset filters"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs hover:bg-emerald-50"
          aria-label="Open cart"
        >
          <ShoppingCart className="h-4 w-4" />
          {cartItemIds.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {cartItemIds.length}
            </span>
          )}
        </button>
      </div>

      {/* Hero Banner — "Get Fresh Produce Directly from Farmers" */}
      <section className="relative min-h-[178px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F3D24] via-[#165B33] to-[#1F7A44] p-4 text-white shadow-sm sm:min-h-[200px] sm:p-6">
        <div
          role="img"
          aria-label="Smiling farmer holding a basket of fresh vegetables"
          className="pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-cover bg-top opacity-95 sm:w-[44%]"
          style={{ backgroundImage: "url('/images/buyer-hero.jpg')" }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[50%] bg-gradient-to-r from-[#165B33] via-[#165B33]/30 to-transparent sm:w-[46%]" />

        <div className="relative z-10 max-w-[64%] sm:max-w-[58%]">
          <h2 className="text-lg font-extrabold leading-[1.15] tracking-tight sm:text-2xl">
            Get Fresh Produce
            <span className="block">
              Directly from <span className="text-[#6EE755]">Farmers</span>
            </span>
          </h2>
          <p className="mt-2 text-[11px] leading-relaxed text-emerald-50/90 sm:text-sm">
            Support local farmers and help achieve food security.
          </p>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("buyer-products")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-[#15803D] px-4 py-2 text-xs font-extrabold text-white shadow-sm ring-1 ring-white/25 transition-colors hover:bg-[#166534] sm:px-5 sm:py-2.5"
          >
            <span>Shop Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Floating Fresh Local Affordable Badge */}
        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden rounded-2xl bg-[#16A34A]/95 px-3 py-2 text-center shadow-lg ring-1 ring-white/25 sm:block">
          <Leaf className="mx-auto h-3.5 w-3.5 text-[#BBF7D0]" />
          <p className="mt-0.5 text-[10px] font-extrabold leading-tight text-white">
            Fresh
            <br />
            Local
            <br />
            Affordable
          </p>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#16A34A]" />
            <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
              Shop by Category
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-6 sm:overflow-visible">
          {SHOP_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  setSelectedCategory((cur) => (cur === cat.id ? null : cat.id))
                }
                className={`flex w-[86px] shrink-0 flex-col items-center rounded-2xl border p-2 text-center transition-all sm:w-auto ${
                  active
                    ? "border-[#16A34A] bg-[#DCFCE7]/50 shadow-xs"
                    : "border-slate-200/80 bg-white hover:border-emerald-200"
                }`}
              >
                <div
                  role="img"
                  aria-label={cat.label}
                  className="h-14 w-full rounded-xl bg-slate-50 bg-cover bg-center sm:h-16"
                  style={{ backgroundImage: `url('${cat.image}')` }}
                />
                <span className="mt-1.5 truncate text-[11px] font-bold text-[#0F172A]">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trusted Farmers Near You */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#16A34A]" />
            <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
              Trusted Farmers Near You
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700">
              <MapPin className="h-3 w-3 text-[#16A34A]" />
              Accra, Ghana
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </span>
          </div>
        </div>

        <div className="no-scrollbar grid auto-cols-[68%] grid-flow-col gap-3 overflow-x-auto pb-1 sm:grid-flow-row sm:grid-cols-3 sm:overflow-visible">
          {TRUSTED_FARMERS.map((farmer) => (
            <div
              key={farmer.id}
              className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-2.5 shadow-xs"
            >
              <div className="relative h-24 w-full overflow-hidden rounded-xl bg-slate-100 sm:h-28">
                <div
                  role="img"
                  aria-label={farmer.farmName}
                  className="h-full w-full bg-cover bg-top"
                  style={{ backgroundImage: `url('${farmer.photo}')` }}
                />
                <span
                  className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm ring-2 ring-white"
                  title="Verified farmer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </span>
              </div>
              <div className="mt-2">
                <h4 className="truncate text-sm font-extrabold text-[#0F172A]">
                  {farmer.farmName}
                </h4>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-slate-600">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span>{farmer.rating}</span>
                  <span className="text-slate-400">({farmer.sales} sales)</span>
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  {farmer.distance}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setChatFarmer({ name: farmer.farmerName, crop: farmer.crop })
                  }
                  className="mt-2.5 w-full rounded-full border border-[#16A34A] py-1.5 text-xs font-bold text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
                >
                  View Profile
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Products */}
      <section id="buyer-products" className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#16A34A]" />
            <h3 className="text-base font-extrabold tracking-tight text-[#0F172A] sm:text-lg">
              Popular Products
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("listings")}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="no-scrollbar grid auto-cols-[62%] grid-flow-col gap-3 overflow-x-auto pb-1 sm:grid-flow-row sm:grid-cols-3 sm:overflow-visible">
          {visibleListings.slice(0, 6).map((item, idx) => {
            const snap = computePerishability(item, state.clockOffsetHours);
            const pricePerKg = Math.max(
              1,
              Math.round(snap.effectivePriceGhs / Math.max(1, item.weightKg))
            );
            const inCart = cartItemIds.includes(item.id);
            const wished = wishlistIds.includes(item.id);
            const badgeText = snap.isRescueTier
              ? `Rescue -${snap.discountAppliedPct}%`
              : idx === 0
                ? "Top Rated"
                : idx === 1
                  ? "Best Seller"
                  : "Fresh";
            const badgeStyle = snap.isRescueTier
              ? "bg-amber-500 text-white"
              : idx === 1
                ? "bg-amber-500 text-white"
                : "bg-[#16A34A] text-white";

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
                    style={{
                      backgroundImage: `url('${
                        item.imageUrl ??
                        buyerCropImages[item.cropKey] ??
                        buyerCropImages.tomatoes
                      }')`,
                    }}
                  />
                  <span
                    className={`absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-xs ${badgeStyle}`}
                  >
                    {badgeText}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(item.id)}
                    aria-label={`Save ${item.cropName} to wishlist`}
                    className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-xs hover:text-rose-500"
                  >
                    <Heart
                      className={`h-3.5 w-3.5 ${
                        wished ? "fill-rose-500 text-rose-500" : ""
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-2">
                  <h4 className="truncate text-sm font-extrabold text-[#0F172A]">
                    {item.cropName.replace(/ \(.+\)/, "")}
                  </h4>
                  <p className="mt-0.5 text-sm font-extrabold text-[#15803D]">
                    GH&#x20B5; {pricePerKg}/kg
                  </p>
                  <button
                    type="button"
                    onClick={() => toggleCart(item.id)}
                    className={`mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition-colors ${
                      inCart
                        ? "bg-emerald-100 text-[#15803D]"
                        : "bg-[#14532D] text-white hover:bg-[#0F3D24]"
                    }`}
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    <span>{inCart ? "In Cart" : "Add to Cart"}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {visibleListings.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No harvests match your search or category filter.
          </div>
        )}
      </section>

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-[95] flex h-[100dvh] w-full flex-col bg-slate-50">
          <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 pt-[max(1rem,env(safe-area-inset-top))] shadow-sm sm:px-6">
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Close cart"
            >
              <X className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Your Cart</h2>
              <p className="text-xs text-slate-500">
                {cartListings.length} harvest{cartListings.length === 1 ? "" : "s"} selected
              </p>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-8">
            <div className="mx-auto max-w-2xl space-y-3">
              {cartListings.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                  <ShoppingCart className="mx-auto h-10 w-10 text-emerald-600" />
                  <h3 className="mt-3 text-base font-extrabold text-slate-900">
                    Your cart is empty
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">
                    Tap Add to Cart on any produce card to save it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    Browse harvests
                  </button>
                </div>
              ) : (
                cartListings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm"
                  >
                    <div
                      className="h-16 w-16 shrink-0 rounded-xl bg-cover bg-center"
                      role="img"
                      aria-label={item.cropName}
                      style={{
                        backgroundImage: `url(${
                          item.imageUrl ??
                          buyerCropImages[item.cropKey] ??
                          buyerCropImages.tomatoes
                        })`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-extrabold text-slate-900">
                        {item.cropName}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {item.weightKg} kg &bull; {item.marketLocation}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        Contact {item.farmerName} to finalize pickup
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCart(item.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Remove ${item.cropName}`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </main>
          {cartListings.length > 0 && (
            <footer className="border-t border-slate-200 bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
              <div className="mx-auto max-w-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setChatFarmer({
                      name: cartListings[0].farmerName,
                      crop: cartListings[0].cropName,
                    });
                    setCartOpen(false);
                  }}
                  className="w-full rounded-full bg-[#14532D] px-5 py-3 text-xs font-extrabold text-white hover:bg-[#0F3D24]"
                >
                  Contact farmer about this order
                </button>
              </div>
            </footer>
          )}
        </div>
      )}

      {/* In-App Call Overlay */}
      {callFarmer && (
        <div className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-between bg-[#0B241B] px-6 py-10 text-white">
          <div className="w-full pt-[env(safe-area-inset-top)]">
            <button
              type="button"
              onClick={() => setCallFarmer(null)}
              className="rounded-full p-2 text-emerald-200 hover:bg-white/10"
              aria-label="Minimize call"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex flex-col items-center text-center">
            <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-emerald-300/40 bg-emerald-500 text-5xl font-extrabold shadow-2xl">
              {callFarmer.name.charAt(0)}
            </div>
            <h2 className="mt-6 text-2xl font-extrabold">{callFarmer.name}</h2>
            <p className="mt-2 text-sm text-emerald-200">
              <PhoneCall className="mr-1 inline h-4 w-4 animate-pulse" />
              Connected in AGRIDEV
            </p>
            <p className="mt-1 text-xs text-emerald-300/80">
              Discussing {callFarmer.crop}
            </p>
          </div>
          <div className="w-full max-w-sm pb-[env(safe-area-inset-bottom)]">
            <div className="mb-6 flex justify-center gap-5">
              <button
                type="button"
                onClick={() => setCallMuted((value) => !value)}
                className={`flex h-14 w-14 items-center justify-center rounded-full ${
                  callMuted ? "bg-white text-slate-900" : "bg-white/15 text-white"
                }`}
                aria-label={callMuted ? "Unmute microphone" : "Mute microphone"}
              >
                <Mic className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setSpeakerOn((value) => !value)}
                className={`flex h-14 w-14 items-center justify-center rounded-full ${
                  speakerOn ? "bg-white text-slate-900" : "bg-white/15 text-white"
                }`}
                aria-label={speakerOn ? "Turn speaker off" : "Turn speaker on"}
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCallFarmer(null)}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg hover:bg-rose-600"
              aria-label="End call"
            >
              <PhoneOff className="h-6 w-6" />
            </button>
            <p className="mt-3 text-center text-xs text-emerald-200/70">
              AGRIDEV in-app call
            </p>
          </div>
        </div>
      )}

      {/* Farmer Chat Drawer */}
      {chatFarmer && (
        <div
          className="fixed inset-0 z-[80] flex h-[100dvh] w-full flex-col bg-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Chat with ${chatFarmer.name}`}
        >
          <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-sm sm:px-6">
            <button
              type="button"
              onClick={() => setChatFarmer(null)}
              className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Close chat"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-lg font-extrabold text-emerald-700">
              {chatFarmer.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-extrabold text-slate-900">
                {chatFarmer.name}
              </h3>
              <p className="truncate text-[11px] text-emerald-700">
                Farmer &bull; {chatFarmer.crop}
              </p>
            </div>
            <a
              href={`tel:${farmerPhoneByName[chatFarmer.name] ?? "+233200000100"}`}
              className="rounded-full bg-emerald-100 p-2.5 text-emerald-700"
              aria-label="Call farmer"
            >
              <Phone className="h-5 w-5" />
            </a>
          </header>
          <main className="flex-1 overflow-y-auto bg-[#F4F8F5] px-4 py-5 sm:px-8">
            <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-end gap-3">
              <div className="mx-auto mb-2 rounded-full bg-white px-3 py-1 text-center text-[10px] font-semibold text-slate-500 shadow-sm">
                AGRIDEV secure chat &bull; Today
              </div>
              {chatMessages.length === 0 ? (
                <div className="mx-auto max-w-xs rounded-2xl rounded-bl-md bg-white px-4 py-3 text-center text-xs text-slate-500 shadow-sm">
                  Ask {chatFarmer.name} about price, availability, harvest time, or pickup details.
                </div>
              ) : (
                chatMessages.map((message, index) => (
                  <div
                    key={`${message}-${index}`}
                    className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-emerald-600 px-4 py-3 text-sm text-white shadow-sm"
                  >
                    {message}
                  </div>
                ))
              )}
            </div>
          </main>
          <div className="border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
            <div className="mx-auto max-w-2xl">
              <div className="mb-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCallFarmer(chatFarmer);
                    setCallMuted(false);
                    setSpeakerOn(false);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-bold text-white hover:bg-emerald-700"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  In-app Call
                </button>
                <a
                  href={`tel:${farmerPhoneByName[chatFarmer.name] ?? "+233200000100"}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Phone
                </a>
                <a
                  href={`https://wa.me/${(
                    farmerPhoneByName[chatFarmer.name] ?? "+233200000100"
                  ).replace("+", "")}?text=${encodeURIComponent(
                    `Hello ${chatFarmer.name}, I am interested in your ${chatFarmer.crop} on AGRIDEV.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  WhatsApp
                </a>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!chatInput.trim()) return;
                  setChatMessages((messages) => [...messages, chatInput.trim()]);
                  setChatInput("");
                }}
                className="flex items-center gap-2"
              >
                <input
                  autoFocus
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  placeholder="Message farmer..."
                  className="min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:bg-white"
                />
                <button
                  type="submit"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function BuyerWorkspace() {
  const {
    state,
    activeShipment,
    buyRescueDeal,
    acceptFlashBid,
    verifyDoorstepOtp,
  } = useAgriDev();

  const [doorstepPin, setDoorstepPin] = useState("GM-045-8921");
  const [otpInput, setOtpInput] = useState(activeShipment?.doorstepOtp ?? "4829");
  const [otpStatus, setOtpStatus] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  if (!activeShipment) {
    return (
      <div className="space-y-4">
        <BuyerMarketHome />
        <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-sm sm:p-5">
          <ShoppingBag className="h-9 w-9 text-[#1D56D8]" />
          <h2 className="mt-3 text-lg font-extrabold text-[#0F1E36] sm:text-xl">
            Buyer standby mode
          </h2>
          <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
            No order or shipment is active. Your private self-location remains available for pickup and doorstep planning.
          </p>
        </div>
        <LiveShipmentMap compact />
      </div>
    );
  }

  const openListings = state.listings.filter(
    (l) => l.status !== "rescued" && l.status !== "diverted" && l.status !== "sold"
  );

  const handleOtpVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpStatus(verifyDoorstepOtp(activeShipment.id, otpInput));
  };

  return (
    <div className="space-y-4">
      <BuyerMarketHome />

      {/* Buyer Procurement & OTP Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#0F1E36] via-[#1D56D8] to-[#2563EB] p-4 text-white shadow-sm sm:p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ShoppingBag className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200 sm:text-[11px]">
              Buyer &amp; Kitchen Procurement Portal
            </p>
            <h2 className="text-base font-extrabold tracking-tight sm:text-xl">
              East Legon Bulk Buyer &amp; Hostel Kitchens
            </h2>
            <p className="text-[11px] text-blue-100 sm:text-xs">
              GhanaPostGPS: GM-045-8921 &bull; Flash-Bids, -30% Rescue &amp; Doorstep OTP
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            speakText(
              `Buyer portal active. ${openListings.length} produce lots available. ` +
                `Your doorstep delivery OTP for shipment ${activeShipment.trackingCode} is ` +
                `${(activeShipment.doorstepOtp ?? "4829").split("").join(" ")}.`
            )
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25"
        >
          <Volume2 className="h-4 w-4" />
          Replay OTP &amp; Deals
        </button>
      </div>

      {/* Doorstep Delivery OTP + Milk-Run Bundling + Climate Receipt */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {/* Doorstep OTP & Milk-Run Card */}
          <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#1D56D8]" />
                  <h3 className="text-sm font-extrabold text-[#0F1E36]">
                    Doorstep Handover &amp; 4-Digit OTP ({activeShipment.trackingCode})
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Pin:{" "}
                  <span className="font-mono font-bold text-slate-800">
                    {activeShipment.destinationPostalCode}
                  </span>{" "}
                  &bull; {activeShipment.landmarkNote}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <Bike className="h-3.5 w-3.5" />
                Milk-Run Bundle: {activeShipment.milkRunStopCount ?? 4} stops
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5">
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  Your Buyer Delivery OTP (share with driver at gate)
                </p>
                <p className="font-mono text-2xl font-extrabold tracking-[0.25em] text-[#1D56D8]">
                  {activeShipment.doorstepOtp ?? "4829"}
                </p>
              </div>

              <form onSubmit={handleOtpVerify} className="flex items-center gap-2">
                <input
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  maxLength={4}
                  placeholder="4-digit OTP"
                  className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-xs font-bold"
                />
                <button
                  type="submit"
                  disabled={activeShipment.otpVerified}
                  className="rounded-lg bg-[#059669] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:bg-slate-400"
                >
                  {activeShipment.otpVerified ? "Escrow Released" : "Confirm Delivery"}
                </button>
              </form>
            </div>
            {otpStatus && (
              <p
                className={`mt-2 text-xs font-semibold ${
                  otpStatus.ok ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {otpStatus.message}
              </p>
            )}
          </div>

          {/* Pre-Spoilage Flash-Bid & Rescue Deals */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F1E36]">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Pre-Spoilage Flash-Bids &amp; Rescue Deals
                </h3>
                <p className="text-xs text-slate-500">
                  Lock in kitchen/processor Flash-Bids early or claim -30% Rescue crates.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <MapPin className="h-3.5 w-3.5 text-[#1D56D8]" />
                <input
                  value={doorstepPin}
                  onChange={(e) => setDoorstepPin(e.target.value)}
                  className="w-28 rounded-lg border border-slate-200 px-2 py-1 font-mono text-[11px]"
                  aria-label="Buyer doorstep GPS"
                />
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {openListings.slice(0, 4).map((item) => {
                const snap = computePerishability(item, state.clockOffsetHours);
                const decay = computeArrheniusDecay({
                  baseShelfLifeHours: item.shelfLifeTotalHours,
                  elapsedHours: snap.elapsedHours,
                  transitDurationHours: 2.5,
                  avgTempC: item.avgTempC ?? 24,
                  delayHours: 0,
                  excursionCount: item.excursionCount ?? 0,
                });
                const topBid = matchFlashBids(
                  item.cropKey,
                  item.weightKg,
                  item.basePriceGhs
                )[0];

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-3.5 hover:border-blue-200"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CropMiniBadge cropKey={item.cropKey} />
                        <span className="text-xs font-extrabold text-slate-900">
                          {item.cropName}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {item.weightKg} kg &bull; {item.marketLocation}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          decay.riskBand === "CRITICAL" || decay.riskBand === "RESCUE"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        Arrhenius: {formatHoursLabel(decay.remainingHours)} (
                        {decay.thermalMultiplier}x)
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-extrabold text-[#0F1E36]">
                          GH&#x20B5;{snap.effectivePriceGhs.toFixed(0)}
                        </span>
                        {snap.discountAppliedPct > 0 && (
                          <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            -{snap.discountAppliedPct}%
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {topBid && (
                          <button
                            type="button"
                            onClick={() =>
                              acceptFlashBid(
                                item.id,
                                topBid,
                                topBid.matchedKg,
                                topBid.totalGhs
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#1D56D8] hover:bg-blue-100"
                          >
                            <Zap className="h-3 w-3" />
                            Flash-Bid GH&#x20B5;{topBid.totalGhs.toFixed(0)}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => buyRescueDeal(item.id, doorstepPin)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#1D56D8] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-blue-700"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
              {openListings.length === 0 && (
                <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 py-4 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  All active lots claimed!
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Lineage QR Climate Receipt */}
        <div className="xl:col-span-5">
          <ClimateReceiptCard />
        </div>
      </div>
    </div>
  );
}
