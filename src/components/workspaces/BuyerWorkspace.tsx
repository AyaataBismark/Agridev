"use client";

import { useState } from "react";
import {
  Apple,
  ChevronDown,
  Package,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Sprout,
  Wheat,
  ShoppingBag,
  Zap,
  ShieldCheck,
  Volume2,
  MapPin,
  CheckCircle2,
  KeyRound,
  Bike,
  ExternalLink,
  MessageCircle,
  Phone,
  Send,
  X,
  Mic,
  PhoneCall,
  PhoneOff,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { ClimateReceiptCard } from "@/components/DashboardCards";
import { CropMiniBadge, TomatoesArtwork } from "@/components/Artwork";
import { computePerishability, formatHoursLabel, speakText } from "@/lib/fao";
import { computeArrheniusDecay, matchFlashBids } from "@/lib/advancedEngine";

const buyerCategories = [
  { label: "Vegetables", icon: Sprout, color: "bg-emerald-50 text-emerald-700" },
  { label: "Tubers & Roots", icon: Wheat, color: "bg-amber-50 text-amber-700" },
  { label: "Fruits", icon: Apple, color: "bg-yellow-50 text-yellow-700" },
  { label: "Grains & Legumes", icon: Package, color: "bg-orange-50 text-orange-700" },
];

const buyerCropImages: Record<string, string> = {
  tomatoes: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=800&q=85",
  plantains: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=800&q=85",
  onions: "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=800&q=85",
  peppers: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=800&q=85",
  mangoes: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=800&q=85",
  pineapples: "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=800&q=85",
  garden_eggs: "https://upload.wikimedia.org/wikipedia/commons/a/a4/Garden_Egg%28Fresh%29.jpg",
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
  const { state, buyRescueDeal } = useAgriDev();
  const [search, setSearch] = useState("");
  const [pin] = useState("GM-045-8921");
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItemIds, setCartItemIds] = useState<string[]>(() => state.listings.slice(0, 3).map((item) => item.id));
  const [chatFarmer, setChatFarmer] = useState<{ name: string; crop: string } | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<string[]>([]);
  const [callFarmer, setCallFarmer] = useState<{ name: string; crop: string } | null>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const listings = state.listings.filter((l) => l.status !== "rescued" && l.status !== "diverted" && l.status !== "sold");
  const visibleListings = listings.filter((item) => `${item.cropName} ${item.marketLocation} ${item.originRegion}`.toLowerCase().includes(search.toLowerCase()));
  const cartListings = listings.filter((item) => cartItemIds.includes(item.id));
  const cartTotal = cartListings.reduce((total, item) => total + computePerishability(item, state.clockOffsetHours).effectivePriceGhs, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center gap-2.5"><MapPin className="h-5 w-5 text-slate-700" /><div><div className="flex items-center gap-1 text-sm font-extrabold text-slate-900">Hub: Madina Market, Accra <ChevronDown className="h-4 w-4 text-slate-500" /></div><span className="mt-0.5 inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">Synced · Online</span></div></div>
        <button type="button" onClick={() => setCartOpen(true)} className="relative rounded-xl p-2 text-slate-700 hover:bg-emerald-50" aria-label="Open cart"><ShoppingCart className="h-6 w-6" />{cartItemIds.length > 0 && <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{cartItemIds.length}</span>}</button>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm"><Search className="h-5 w-5 shrink-0 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search crops, farms, or hubs..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400" /><button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Filter harvests"><SlidersHorizontal className="h-5 w-5" /></button></div>

      <section className="relative min-h-[185px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#E6F4EA] via-[#E8F5E9] to-[#CFE8D5] p-5 shadow-sm sm:p-7"><div className="relative z-10 max-w-[56%]"><div className="flex items-center gap-2 text-emerald-800"><Sprout className="h-5 w-5" /><span className="text-xs font-extrabold tracking-wide">AGRIDEV</span></div><h2 className="mt-2 text-2xl font-extrabold leading-tight text-[#164E3B]">Surplus Rescue Market</h2><p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-sm">Connecting rural farms to urban markets · Direct sourcing & fair pricing</p><button type="button" onClick={() => document.getElementById("buyer-harvests")?.scrollIntoView({ behavior: "smooth" })} className="mt-4 flex h-8 w-8 items-center justify-center rounded-full bg-[#35A66F] text-lg font-bold text-white">›</button></div><div className="absolute -right-1 bottom-0 opacity-90"><TomatoesArtwork className="h-32 w-40 sm:h-40 sm:w-48" /></div></section>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">{buyerCategories.map(({ label, icon: Icon, color }) => <button key={label} type="button" onClick={() => setSearch(label.split(" ")[0])} className="rounded-xl bg-white p-2 text-center hover:shadow-sm sm:p-3"><span className={`mx-auto flex h-14 w-14 items-center justify-center rounded-xl ${color}`}><Icon className="h-7 w-7" /></span><span className="mt-2 block text-[10px] font-bold leading-tight text-slate-800 sm:text-xs">{label}</span></button>)}</div>

      {cartOpen && <div className="fixed inset-0 z-[95] flex h-[100dvh] w-full flex-col bg-slate-50"><header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 pt-[max(1rem,env(safe-area-inset-top))] shadow-sm sm:px-6"><button type="button" onClick={() => setCartOpen(false)} className="rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Close cart"><X className="h-5 w-5" /></button><div><h2 className="text-lg font-extrabold text-slate-900">Your cart</h2><p className="text-xs text-slate-500">{cartListings.length} harvest{cartListings.length === 1 ? "" : "s"} selected</p></div></header><main className="flex-1 overflow-y-auto px-4 py-5 sm:px-8"><div className="mx-auto max-w-2xl space-y-3">{cartListings.length === 0 ? <div className="rounded-2xl bg-white p-8 text-center shadow-sm"><ShoppingCart className="mx-auto h-10 w-10 text-emerald-600" /><h3 className="mt-3 text-base font-extrabold text-slate-900">Your cart is empty</h3><p className="mt-1 text-sm text-slate-500">Tap the green + button on a harvest to add it here.</p><button type="button" onClick={() => setCartOpen(false)} className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white">Browse harvests</button></div> : cartListings.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm"><div className="h-16 w-16 shrink-0 rounded-xl bg-cover bg-center" role="img" aria-label={item.cropName} style={{ backgroundImage: `url(${buyerCropImages[item.cropKey] ?? buyerCropImages.tomatoes})` }} /><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-slate-900">{item.cropName}</h3><p className="text-xs text-slate-500">{item.weightKg} kg · {item.marketLocation}</p><p className="mt-1 text-sm font-extrabold text-emerald-700">GH₵ {computePerishability(item, state.clockOffsetHours).effectivePriceGhs.toFixed(2)}</p></div><button type="button" onClick={() => setCartItemIds((ids) => ids.filter((id) => id !== item.id))} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Remove ${item.cropName}`}><X className="h-4 w-4" /></button></div>)}</div></main>{cartListings.length > 0 && <footer className="border-t border-slate-200 bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8"><div className="mx-auto flex max-w-2xl items-center justify-between gap-4"><div><p className="text-xs text-slate-500">Estimated total</p><p className="text-xl font-extrabold text-slate-900">GH₵ {cartTotal.toFixed(2)}</p></div><button type="button" onClick={() => { buyRescueDeal(cartListings[0].id, pin); setCartOpen(false); }} className="rounded-xl bg-emerald-600 px-5 py-3 text-xs font-extrabold text-white hover:bg-emerald-700">Checkout</button></div></footer>}</div>}

      {callFarmer && <div className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-between bg-[#0B241B] px-6 py-10 text-white"><div className="w-full pt-[env(safe-area-inset-top)]"><button type="button" onClick={() => setCallFarmer(null)} className="rounded-full p-2 text-emerald-200 hover:bg-white/10" aria-label="Minimize call"><X className="h-5 w-5" /></button></div><div className="flex flex-col items-center text-center"><div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-emerald-300/40 bg-emerald-500 text-5xl font-extrabold shadow-2xl">{callFarmer.name.charAt(0)}</div><h2 className="mt-6 text-2xl font-extrabold">{callFarmer.name}</h2><p className="mt-2 text-sm text-emerald-200"><PhoneCall className="mr-1 inline h-4 w-4 animate-pulse" />Connected in AGRIDEV</p><p className="mt-1 text-xs text-emerald-300/80">Discussing {callFarmer.crop}</p></div><div className="w-full max-w-sm pb-[env(safe-area-inset-bottom)]"><div className="mb-6 flex justify-center gap-5"><button type="button" onClick={() => setCallMuted((value) => !value)} className={`flex h-14 w-14 items-center justify-center rounded-full ${callMuted ? "bg-white text-slate-900" : "bg-white/15 text-white"}`} aria-label={callMuted ? "Unmute microphone" : "Mute microphone"}><Mic className="h-5 w-5" /></button><button type="button" onClick={() => setSpeakerOn((value) => !value)} className={`flex h-14 w-14 items-center justify-center rounded-full ${speakerOn ? "bg-white text-slate-900" : "bg-white/15 text-white"}`} aria-label={speakerOn ? "Turn speaker off" : "Turn speaker on"}><Volume2 className="h-5 w-5" /></button></div><button type="button" onClick={() => setCallFarmer(null)} className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg hover:bg-rose-600" aria-label="End call"><PhoneOff className="h-6 w-6" /></button><p className="mt-3 text-center text-xs text-emerald-200/70">AGRIDEV in-app call</p></div></div>}
      {chatFarmer && !callFarmer && <button type="button" onClick={() => { setCallFarmer(chatFarmer); setCallMuted(false); setSpeakerOn(false); }} className="fixed bottom-24 left-4 z-[90] inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-xl hover:bg-emerald-700"><PhoneCall className="h-4 w-4" />Start in-app call</button>}

      <section id="buyer-harvests" className="rounded-2xl bg-white p-4 shadow-sm sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-xl font-extrabold text-slate-900">Available Harvests</h2><p className="mt-0.5 text-xs text-slate-500">Fresh lots from verified farms and hubs</p></div><button type="button" onClick={() => setSearch("")} className="text-xs font-bold text-emerald-700 hover:underline">See All</button></div><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{visibleListings.slice(0, 3).map((item) => { const snap = computePerishability(item, state.clockOffsetHours); return <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="h-28 bg-slate-100 bg-cover bg-center" role="img" aria-label={item.cropName} style={{ backgroundImage: `url(${buyerCropImages[item.cropKey] ?? buyerCropImages.tomatoes})` }} /><div className="p-3"><div className="flex items-start justify-between gap-2"><h3 className="text-sm font-extrabold text-slate-900">{item.cropName.replace(/ \(.+\)/, "")}</h3><CropMiniBadge cropKey={item.cropKey} /></div><p className="mt-1 text-[11px] text-slate-500">{item.weightKg} kg · {item.marketLocation}</p><p className="mt-1.5 text-sm font-extrabold text-slate-900">GH₵ {snap.effectivePriceGhs.toFixed(2)}</p><p className="mt-1 text-[11px] font-semibold text-slate-600">Farmer: {item.farmerName}</p><div className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className={`rounded-md px-2 py-1 text-[10px] font-bold ${snap.isRescueTier ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-700"}`}>{snap.isRescueTier ? "Rescue Soon" : "Harvested Today"}</span><div className="flex items-center gap-1.5"><button type="button" onClick={() => setChatFarmer({ name: item.farmerName, crop: item.cropName })} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[10px] font-bold text-emerald-700" aria-label={`Chat with ${item.farmerName}`}><MessageCircle className="h-3.5 w-3.5" />Chat</button><button type="button" onClick={() => buyRescueDeal(item.id, pin)} className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold text-white hover:bg-emerald-700" aria-label={`Add ${item.cropName}`}>+</button></div></div></div></div>; })}</div>{visibleListings.length === 0 && <div className="mt-4 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">No harvests match your search.</div>}</section>

      {chatFarmer && <div className="fixed inset-0 z-[80] flex h-[100dvh] w-full flex-col bg-white" role="dialog" aria-modal="true" aria-label={`Chat with ${chatFarmer.name}`}><header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] shadow-sm sm:px-6"><button type="button" onClick={() => setChatFarmer(null)} className="rounded-full p-2 text-slate-600 hover:bg-slate-100" aria-label="Close chat"><X className="h-5 w-5" /></button><div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-lg font-extrabold text-emerald-700">{chatFarmer.name.charAt(0)}</div><div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-slate-900">{chatFarmer.name}</h3><p className="truncate text-[11px] text-emerald-700">Farmer · {chatFarmer.crop}</p></div><a href={`tel:${farmerPhoneByName[chatFarmer.name] ?? "+233200000100"}`} className="rounded-full bg-emerald-100 p-2.5 text-emerald-700" aria-label="Call farmer"><Phone className="h-5 w-5" /></a></header><main className="flex-1 overflow-y-auto bg-[#F4F8F5] px-4 py-5 sm:px-8"><div className="mx-auto flex min-h-full max-w-2xl flex-col justify-end gap-3"><div className="mx-auto mb-2 rounded-full bg-white px-3 py-1 text-center text-[10px] font-semibold text-slate-500 shadow-sm">AGRIDEV secure chat · Today</div>{chatMessages.length === 0 ? <div className="mx-auto max-w-xs rounded-2xl rounded-bl-md bg-white px-4 py-3 text-center text-xs text-slate-500 shadow-sm">Ask {chatFarmer.name} about price, availability, harvest time, or pickup details.</div> : chatMessages.map((message, index) => <div key={`${message}-${index}`} className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-emerald-600 px-4 py-3 text-sm text-white shadow-sm">{message}</div>)}</div></main><div className="border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8"><div className="mx-auto max-w-2xl"><div className="mb-2 flex gap-2"><a href={`tel:${farmerPhoneByName[chatFarmer.name] ?? "+233200000100"}`} className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"><Phone className="h-3.5 w-3.5" />Call</a><a href={`https://wa.me/${(farmerPhoneByName[chatFarmer.name] ?? "+233200000100").replace("+", "")}?text=${encodeURIComponent(`Hello ${chatFarmer.name}, I am interested in your ${chatFarmer.crop} on AGRIDEV.`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"><ExternalLink className="h-3.5 w-3.5" />WhatsApp</a></div><form onSubmit={(event) => { event.preventDefault(); if (!chatInput.trim()) return; setChatMessages((messages) => [...messages, chatInput.trim()]); setChatInput(""); }} className="flex items-center gap-2"><input autoFocus value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder="Message farmer..." className="min-w-0 flex-1 rounded-full border border-slate-300 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-emerald-400 focus:bg-white" /><button type="submit" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white hover:bg-emerald-700" aria-label="Send message"><Send className="h-4 w-4" /></button></form></div></div></div>}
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
        <div className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
          <ShoppingBag className="h-10 w-10 text-[#1D56D8]" />
          <h2 className="mt-4 text-xl font-extrabold text-[#0F1E36]">Buyer standby mode</h2>
          <p className="mt-2 text-sm text-slate-600">No order or shipment is active. Your private self-location remains available for pickup and doorstep planning.</p>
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
      {/* Buyer Hero Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0F1E36] via-[#1D56D8] to-[#2563EB] p-5 text-white shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
            <ShoppingBag className="h-6 w-6 text-white" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200">
              Buyer & Kitchen Procurement Portal
            </p>
            <h2 className="text-xl font-extrabold tracking-tight">
              East Legon Bulk Buyer & Hostel Kitchens
            </h2>
            <p className="text-xs text-blue-100">
              GhanaPostGPS: GM-045-8921 &bull; Pre-spoilage Flash-Bids, -30% Rescue Deals & Doorstep OTP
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
          Replay OTP & Deals
        </button>
      </div>

      {/* Doorstep Delivery OTP + Milk-Run Bundling + Climate Receipt */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-7">
          {/* Doorstep OTP & Milk-Run Card */}
          <div className="rounded-2xl border border-blue-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#1D56D8]" />
                  <h3 className="text-sm font-extrabold text-[#0F1E36]">
                    Doorstep Handover & 4-Digit OTP ({activeShipment.trackingCode})
                  </h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Pin: <span className="font-mono font-bold text-slate-800">{activeShipment.destinationPostalCode}</span>{" "}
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F1E36]">
                  <Zap className="h-4 w-4 text-amber-500" />
                  Pre-Spoilage Flash-Bids & Rescue Deals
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
                const topBid = matchFlashBids(item.cropKey, item.weightKg, item.basePriceGhs)[0];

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
                        Arrhenius: {formatHoursLabel(decay.remainingHours)} ({decay.thermalMultiplier}x)
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-extrabold text-[#0F1E36]">
                          GH₵{snap.effectivePriceGhs.toFixed(0)}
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
                              acceptFlashBid(item.id, topBid, topBid.matchedKg, topBid.totalGhs)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-[#1D56D8] hover:bg-blue-100"
                          >
                            <Zap className="h-3 w-3" />
                            Flash-Bid GH₵{topBid.totalGhs.toFixed(0)}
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
