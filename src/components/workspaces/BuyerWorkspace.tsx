"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Ban,
  Bike,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Flag,
  Globe2,
  Heart,
  ImagePlus,
  KeyRound,
  Leaf,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Package,
  PhoneCall,
  PhoneIncoming,
  PhoneOff,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
  Video,
  VideoOff,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { ClimateReceiptCard } from "@/components/DashboardCards";
import { CropMiniBadge } from "@/components/Artwork";
import { ShelfLifeMeter } from "@/components/ShelfLifeMeter";
import { AGRI_PHOTOS, getCropPhoto } from "@/lib/agriPhotos";
import {
  RTC_CONFIG,
  publishCommsSignal,
  subscribeCommsSignals,
  type CommsSignal,
} from "@/lib/commsChannel";
import { computePerishability, formatHoursLabel, speakText } from "@/lib/fao";
import { computeArrheniusDecay, matchFlashBids } from "@/lib/advancedEngine";
import type { ProduceGrade, ProduceListing } from "@/types/agridev";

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

function getFarmerAvatar(farmerName: string): string {
  const lower = farmerName.toLowerCase();
  if (
    lower.includes("adwoa") ||
    lower.includes("akua") ||
    lower.includes("esi") ||
    lower.includes("abiba") ||
    lower.includes("ama")
  ) {
    return AGRI_PHOTOS.farmerAdwoa;
  }
  return AGRI_PHOTOS.farmerHero;
}

function getConvId(farmerName: string): string {
  return `conv-${farmerName.toLowerCase().replace(/[^a-z0-9]/g, "-")}`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function BuyerWorkspace() {
  const {
    state,
    activeShipment,
    buyRescueDeal,
    acceptFlashBid,
    verifyDoorstepOtp,
    sendMarketplaceMessage,
    markConversationRead,
    submitPurchaseEnquiry,
    blockUser,
    logCallRecord,
    setActiveSection,
  } = useAgriDev();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [gradeFilter, setGradeFilter] = useState<"ALL" | ProduceGrade>("ALL");
  const [sortBy, setSortBy] = useState<
    "urgent" | "price_asc" | "price_desc" | "qty_desc"
  >("urgent");

  const [selectedProduct, setSelectedProduct] = useState<ProduceListing | null>(
    null
  );
  const [selectedFarmerName, setSelectedFarmerName] = useState<string | null>(null);
  const [enquiryTarget, setEnquiryTarget] = useState<ProduceListing | null>(null);
  const [enquiryQty, setEnquiryQty] = useState(50);
  const [enquiryPrice, setEnquiryPrice] = useState(250);
  const [enquiryNote, setEnquiryNote] = useState("");

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartItemIds, setCartItemIds] = useState<string[]>(() =>
    state.listings.slice(0, 2).map((item) => item.id)
  );

  // In-app messaging state
  const [chatFarmer, setChatFarmer] = useState<{
    name: string;
    crop: string;
    listingId?: string;
  } | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [peerTyping, setPeerTyping] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading produce quality");

  // WebRTC Voice & Video Calling state
  const [callState, setCallState] = useState<{
    callId: string;
    peerName: string;
    crop: string;
    mode: "voice" | "video";
    status: "outgoing" | "incoming" | "connected";
    offerSdp?: RTCSessionDescriptionInit;
  } | null>(null);
  const [callMuted, setCallMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [cameraOff, setCameraOff] = useState(false);
  const [callSeconds, setCallSeconds] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const [doorstepPin, setDoorstepPin] = useState("GM-045-8921");
  const [otpInput, setOtpInput] = useState(activeShipment?.doorstepOtp ?? "4829");
  const [otpStatus, setOtpStatus] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const myId = state.currentUser?.id ?? "usr-demo-buyer";
  const myName = state.currentUser?.fullName ?? "Buyer";
  const blocked = useMemo(() => state.blockedUsers ?? [], [state.blockedUsers]);

  // Live farmer-published listings from state.listings (no hardcoded sample products)
  const listings = state.listings.filter(
    (l) =>
      l.status !== "rescued" &&
      l.status !== "diverted" &&
      l.status !== "sold" &&
      !blocked.includes(l.farmerName)
  );

  const visibleListings = listings
    .filter((item) => {
      const matchesSearch =
        !search.trim() ||
        `${item.cropName} ${item.farmerName} ${item.marketLocation} ${item.originRegion}`
          .toLowerCase()
          .includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (gradeFilter !== "ALL" && item.grade !== gradeFilter) return false;
      if (!selectedCategory) return true;
      const cat = SHOP_CATEGORIES.find((c) => c.id === selectedCategory);
      if (!cat) return true;
      const hay = `${item.cropName} ${item.cropKey}`.toLowerCase();
      return cat.keywords.some((kw) => hay.includes(kw));
    })
    .sort((a, b) => {
      const sa = computePerishability(a, state.clockOffsetHours);
      const sb = computePerishability(b, state.clockOffsetHours);
      if (sortBy === "price_asc") {
        return sa.effectivePriceGhs / a.weightKg - sb.effectivePriceGhs / b.weightKg;
      }
      if (sortBy === "price_desc") {
        return sb.effectivePriceGhs / b.weightKg - sa.effectivePriceGhs / a.weightKg;
      }
      if (sortBy === "qty_desc") {
        return b.weightKg - a.weightKg;
      }
      return sa.remainingHours - sb.remainingHours;
    });

  const cartListings = listings.filter((item) => cartItemIds.includes(item.id));

  const cleanupCallMedia = useCallback(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setCallSeconds(0);
    setMediaNotice(null);
  }, []);

  const endActiveCall = useCallback(
    (logStatus: "ended" | "missed" | "declined" = "ended") => {
      if (callState) {
        publishCommsSignal({
          kind: logStatus === "declined" ? "rtc_decline" : "rtc_end",
          callId: callState.callId,
          fromId: myId,
        });
        logCallRecord({
          peerName: callState.peerName,
          cropName: callState.crop,
          mode: callState.mode,
          direction: callState.status === "incoming" ? "incoming" : "outgoing",
          status:
            callState.status !== "connected" && logStatus === "ended"
              ? "missed"
              : logStatus,
          durationSec: callSeconds,
        });
      }
      cleanupCallMedia();
      setCallState(null);
    },
    [callSeconds, callState, cleanupCallMedia, logCallRecord, myId]
  );

  // Call duration timer
  useEffect(() => {
    if (!callState || callState.status !== "connected") return;
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  // Subscribe to typing + WebRTC signaling
  useEffect(() => {
    return subscribeCommsSignals((signal: CommsSignal) => {
      if (signal.kind === "typing") {
        if (
          chatFarmer &&
          signal.conversationId === getConvId(chatFarmer.name) &&
          signal.senderId !== myId
        ) {
          setPeerTyping(signal.isTyping);
        }
        return;
      }

      if (signal.kind === "rtc_offer" && signal.fromId !== myId) {
        if (blocked.includes(signal.fromName)) return;
        setCallState({
          callId: signal.callId,
          peerName: signal.fromName,
          crop: signal.cropName ?? "Produce Enquiry",
          mode: signal.mode,
          status: "incoming",
          offerSdp: signal.sdp,
        });
        return;
      }

      if (
        signal.kind === "rtc_answer" &&
        callState &&
        signal.callId === callState.callId &&
        signal.fromId !== myId &&
        pcRef.current
      ) {
        void pcRef.current.setRemoteDescription(
          new RTCSessionDescription(signal.sdp)
        );
        setCallState((prev) =>
          prev ? { ...prev, status: "connected" } : prev
        );
        return;
      }

      if (
        signal.kind === "rtc_ice" &&
        callState &&
        signal.callId === callState.callId &&
        signal.fromId !== myId &&
        pcRef.current
      ) {
        void pcRef.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
        return;
      }

      if (
        (signal.kind === "rtc_end" || signal.kind === "rtc_decline") &&
        callState &&
        signal.callId === callState.callId &&
        signal.fromId !== myId
      ) {
        cleanupCallMedia();
        setCallState(null);
      }
    });
  }, [blocked, callState, chatFarmer, cleanupCallMedia, myId]);

  const startWebRtcCall = async (
    peerName: string,
    crop: string,
    mode: "voice" | "video"
  ) => {
    const callId = `call-${Date.now()}`;
    setCallMuted(false);
    setCameraOff(mode === "voice");
    setCallSeconds(0);
    setMediaNotice(null);
    setCallState({
      callId,
      peerName,
      crop,
      mode,
      status: "outgoing",
    });

    try {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: mode === "video",
          });
          localStreamRef.current = stream;
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          if (localVideoRef.current && mode === "video") {
            localVideoRef.current.srcObject = stream;
          }
        } catch {
          setMediaNotice(
            "Microphone/camera permission unavailable in this browser — signaling active."
          );
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          publishCommsSignal({
            kind: "rtc_ice",
            callId,
            fromId: myId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        if (remoteVideoRef.current && ev.streams[0]) {
          remoteVideoRef.current.srcObject = ev.streams[0];
        }
      };

      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: mode === "video",
      });
      await pc.setLocalDescription(offer);

      publishCommsSignal({
        kind: "rtc_offer",
        callId,
        fromId: myId,
        fromName: myName,
        toName: peerName,
        mode,
        cropName: crop,
        sdp: offer,
      });
    } catch {
      setMediaNotice("WebRTC signaling initialized; waiting for peer connection.");
    }
  };

  const acceptIncomingCall = async () => {
    if (!callState || !callState.offerSdp) return;
    try {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;

      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: callState.mode === "video",
          });
          localStreamRef.current = stream;
          stream.getTracks().forEach((track) => pc.addTrack(track, stream));
          if (localVideoRef.current && callState.mode === "video") {
            localVideoRef.current.srcObject = stream;
          }
        } catch {
          setMediaNotice("Connected without local camera/mic permission.");
        }
      }

      pc.onicecandidate = (ev) => {
        if (ev.candidate) {
          publishCommsSignal({
            kind: "rtc_ice",
            callId: callState.callId,
            fromId: myId,
            candidate: ev.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (ev) => {
        if (remoteVideoRef.current && ev.streams[0]) {
          remoteVideoRef.current.srcObject = ev.streams[0];
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(callState.offerSdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      publishCommsSignal({
        kind: "rtc_answer",
        callId: callState.callId,
        fromId: myId,
        sdp: answer,
      });

      setCallState((prev) => (prev ? { ...prev, status: "connected" } : prev));
    } catch {
      setCallState((prev) => (prev ? { ...prev, status: "connected" } : prev));
    }
  };

  const toggleMicMute = () => {
    const next = !callMuted;
    setCallMuted(next);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const toggleCamera = () => {
    const next = !cameraOff;
    setCameraOff(next);
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
  };

  const openChatWithFarmer = (name: string, crop: string, listingId?: string) => {
    setChatFarmer({ name, crop, listingId });
    markConversationRead(getConvId(name));
  };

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

  const handleOtpVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;
    setOtpStatus(verifyDoorstepOtp(activeShipment.id, otpInput));
  };

  const handleChatImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !chatFarmer) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        sendMarketplaceMessage({
          conversationId: getConvId(chatFarmer.name),
          recipientName: chatFarmer.name,
          text: `Shared photo (${file.name})`,
          imageUrl: reader.result,
          listingId: chatFarmer.listingId,
          cropName: chatFarmer.crop,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const activeChatMessages = chatFarmer
    ? (state.messages ?? []).filter(
        (m) => m.conversationId === getConvId(chatFarmer.name)
      )
    : [];

  const unreadMsgCount = (state.messages ?? []).filter(
    (m) => m.senderId !== myId && m.status !== "read"
  ).length;

  const farmerListings = selectedFarmerName
    ? listings.filter((l) => l.farmerName === selectedFarmerName)
    : [];

  const deliverySteps = [
    {
      label: "Order Confirmed",
      time: "10:15 AM",
      done: true,
      active: false,
    },
    {
      label: "Out for Delivery",
      time: "10:40 AM",
      done: (activeShipment?.stageIndex ?? 0) >= 2,
      active: (activeShipment?.stageIndex ?? 0) === 1,
    },
    {
      label: "On the Way",
      time: activeShipment ? `ETA: ${activeShipment.etaHours}h` : "Standby",
      done: (activeShipment?.stageIndex ?? 0) >= 4,
      active:
        Boolean(activeShipment) &&
        (activeShipment?.stageIndex ?? 0) >= 2 &&
        activeShipment?.status !== "delivered",
    },
    {
      label: "Delivered",
      time: activeShipment?.status === "delivered" ? "Completed" : "Pending",
      done: activeShipment?.status === "delivered",
      active: false,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Hero Banner — "Get Fresh Produce Directly from Farmers" */}
      <section className="relative min-h-[168px] overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] p-4 text-white shadow-sm sm:min-h-[192px] sm:p-6">
        <div
          role="img"
          aria-label="Smiling farmer holding a basket of fresh vegetables"
          className="pointer-events-none absolute inset-y-0 right-0 w-[46%] bg-cover bg-top opacity-95 sm:w-[42%]"
          style={{ backgroundImage: `url('${AGRI_PHOTOS.buyerHero}')` }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[48%] bg-gradient-to-r from-[#047A43] via-[#047A43]/30 to-transparent sm:w-[44%]" />

        <div className="relative z-10 max-w-[64%] sm:max-w-[58%]">
          <h2 className="text-lg font-extrabold leading-[1.15] tracking-tight sm:text-2xl">
            Get Fresh Produce
            <span className="block">
              Directly from <span className="text-[#A3E635]">Farmers</span>
            </span>
          </h2>
          <p className="mt-1.5 text-[11px] leading-relaxed text-emerald-50/90 sm:text-sm">
            Healthy food. Direct farmer chat, calls &amp; verified pricing.
          </p>
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("buyer-products")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#A3E635] px-4 py-2 text-xs font-extrabold text-[#071B20] shadow-sm transition-colors hover:bg-[#bef264] sm:px-5 sm:py-2.5"
          >
            <span>Shop Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 z-10 hidden rounded-2xl bg-[#047A43]/95 px-3 py-2 text-center shadow-lg ring-1 ring-white/25 sm:block">
          <Leaf className="mx-auto h-3.5 w-3.5 text-[#A3E635]" />
          <p className="mt-0.5 text-[10px] font-extrabold leading-tight text-white">
            Fresh
            <br />
            &amp; Local
          </p>
        </div>
      </section>

      {/* Search, Unread Messages & Cart Pill */}
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#E2EAE5] bg-white px-4 py-2.5 shadow-xs">
          <Search className="h-4 w-4 shrink-0 text-[#718078]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search produce, farmers, markets..."
            className="min-w-0 flex-1 bg-transparent text-xs font-medium text-[#17251E] outline-none placeholder:text-[#718078] sm:text-sm"
          />
        </div>
        {unreadMsgCount > 0 && (
          <button
            type="button"
            onClick={() => {
              const latest = (state.messages ?? []).find((m) => m.senderId !== myId);
              if (latest) {
                openChatWithFarmer(
                  latest.senderName,
                  latest.cropName ?? "Produce",
                  latest.listingId
                );
              }
            }}
            className="relative flex h-10 shrink-0 items-center gap-1 rounded-full border border-[#E2EAE5] bg-white px-3 text-xs font-bold text-[#047A43] shadow-xs hover:bg-emerald-50"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="rounded-full bg-rose-500 px-1.5 text-[10px] text-white">
              {unreadMsgCount}
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex h-10 min-w-[54px] shrink-0 items-center justify-center rounded-full bg-[#047A43] px-4 text-white shadow-sm hover:bg-[#079B50]"
          aria-label="Open cart"
        >
          <ShoppingCart className="h-4 w-4" />
          {cartItemIds.length > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {cartItemIds.length}
            </span>
          )}
        </button>
      </div>

      {/* Shop by Category */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Leaf className="h-4 w-4 text-[#079B50]" />
            <h3 className="text-base font-extrabold tracking-tight text-[#17251E] sm:text-lg">
              Shop by Category
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null);
              setGradeFilter("ALL");
              setSearch("");
            }}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#047A43] hover:underline"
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
                    ? "border-[#079B50] bg-emerald-50 shadow-xs"
                    : "border-[#E2EAE5] bg-white hover:border-emerald-200"
                }`}
              >
                <div
                  role="img"
                  aria-label={cat.label}
                  className="h-14 w-full rounded-xl bg-slate-50 bg-cover bg-center sm:h-16"
                  style={{ backgroundImage: `url('${cat.image}')` }}
                />
                <span className="mt-1.5 truncate text-[11px] font-bold text-[#17251E]">
                  {cat.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Buyers Marketplace — All Actual Farmer-Published Listings */}
      <section id="buyer-products" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <h3 className="text-base font-extrabold tracking-tight text-[#17251E] sm:text-lg">
              Farmer Marketplace ({visibleListings.length} Available)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["ALL", "Grade-A", "Grade-B", "Grade-C"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  gradeFilter === g
                    ? "border-[#047A43] bg-[#047A43] text-white"
                    : "border-[#E2EAE5] bg-white text-[#718078] hover:text-[#17251E]"
                }`}
              >
                {g === "ALL" ? "All Grades" : g}
              </button>
            ))}

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "urgent" | "price_asc" | "price_desc" | "qty_desc"
                )
              }
              aria-label="Sort produce"
              className="rounded-full border border-[#E2EAE5] bg-white px-3 py-1 text-[11px] font-bold text-[#17251E] outline-none"
            >
              <option value="urgent">Sort: Most Urgent</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="qty_desc">Quantity: High to Low</option>
            </select>
          </div>
        </div>

        {visibleListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E2EAE5] bg-white p-8 text-center">
            <ShoppingBag className="mx-auto h-9 w-9 text-[#718078]" />
            <p className="mt-2 text-sm font-extrabold text-[#17251E]">
              No matching farmer listings available
            </p>
            <p className="mt-1 text-xs text-[#718078]">
              Try clearing your search or category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visibleListings.map((item) => {
              const snap = computePerishability(item, state.clockOffsetHours);
              const pricePerKg = Math.max(
                1,
                Math.round(snap.effectivePriceGhs / Math.max(1, item.weightKg))
              );
              const inCart = cartItemIds.includes(item.id);
              const wished = wishlistIds.includes(item.id);
              const freshnessPct = Math.round(snap.remainingPct);

              return (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-[#DDE9E1] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#079B50] hover:shadow-lg"
                >
                  {/* Product Image (click opens Product Details) */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(item)}
                      className="h-full w-full text-left"
                      aria-label={`View details for ${item.cropName}`}
                    >
                      <div
                        role="img"
                        aria-label={item.cropName}
                        className="h-full w-full bg-cover bg-center transition-transform duration-500 group-hover:scale-105"
                        style={{
                          backgroundImage: `url('${getCropPhoto(item.cropKey, item.imageUrl)}')`,
                        }}
                      />
                    </button>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#071B20]/70 to-transparent" />

                    {/* Availability Status Badge */}
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold shadow-sm ${
                        snap.isRescueTier
                          ? "bg-rose-600 text-white"
                          : "bg-[#079B50] text-white"
                      }`}
                    >
                      {snap.isRescueTier
                        ? `Rescue -${snap.discountAppliedPct}%`
                        : "Listed"}
                    </span>

                    {/* Grade Badge */}
                    <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#17251E] shadow-sm backdrop-blur-xs">
                      {item.grade}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(item.id)}
                      aria-label={`Save ${item.cropName} to wishlist`}
                      className="absolute left-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-slate-600 shadow-sm transition hover:text-rose-500"
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${
                          wished ? "fill-rose-500 text-rose-500" : ""
                        }`}
                      />
                    </button>
                  </div>

                  {/* Product Info */}
                  <div className="flex flex-1 flex-col px-4 pb-4 pt-4">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(item)}
                        className="min-w-0 text-left"
                      >
                        <h4 className="truncate text-base font-extrabold text-[#17251E] hover:text-[#047A43]">
                          {item.cropName}
                        </h4>
                        <p className="mt-1 flex items-center gap-1 truncate text-[11px] font-medium text-[#718078]">
                          <MapPin className="h-3 w-3 shrink-0 text-[#079B50]" />
                          {item.marketLocation}
                        </p>
                      </button>

                      <div className="shrink-0 text-right">
                        <p className="text-base font-extrabold text-[#047A43]">
                          GH&#x20B5; {Math.round(snap.effectivePriceGhs).toLocaleString()}
                        </p>
                        <p className="text-[10px] font-bold text-[#718078]">
                          GH&#x20B5; {pricePerKg}/kg
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-[#F3F7F5] px-2.5 py-1 text-[10px] font-bold text-[#17251E]">
                        {item.weightKg} kg available
                      </span>
                      <span className="rounded-full bg-[#F3F7F5] px-2.5 py-1 text-[10px] font-bold text-[#17251E]">
                        {item.crateCount} crates
                      </span>
                    </div>

                    {/* Freshness Strip */}
                    <div className="mt-3 rounded-xl border border-[#E2EAE5] bg-white px-3 py-2.5">
                      <div className="flex items-center justify-between text-[10px] font-bold text-[#17251E]">
                        <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#079B50]" />
                          Freshness {freshnessPct}%
                        </span>
                        <span className="text-[#718078]">{formatHoursLabel(snap.remainingHours)} left</span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${snap.isRescueTier ? "bg-rose-500" : "bg-[#16C76A]"}`}
                          style={{ width: `${Math.max(4, Math.min(100, freshnessPct))}%` }}
                        />
                      </div>
                    </div>

                    {/* Farmer Row (Profile Picture + Name + Verified Badge) */}
                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2EAE5] pt-3">
                      <button
                        type="button"
                        onClick={() => setSelectedFarmerName(item.farmerName)}
                        className="flex min-w-0 items-center gap-2 text-left hover:opacity-80"
                      >
                        <div
                          role="img"
                          aria-label={item.farmerName}
                          className="h-7 w-7 shrink-0 rounded-full bg-slate-200 bg-cover bg-top ring-1 ring-[#079B50]/40"
                          style={{
                            backgroundImage: `url('${getFarmerAvatar(item.farmerName)}')`,
                          }}
                        />
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 truncate text-[11px] font-bold text-[#17251E]">
                            <span className="truncate">{item.farmerName}</span>
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#079B50]" />
                          </p>
                          <p className="truncate text-[10px] text-[#718078]">
                            Verified farmer · {item.originRegion}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            openChatWithFarmer(item.farmerName, item.cropName, item.id)
                          }
                          aria-label={`Message ${item.farmerName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2EAE5] bg-[#F3F7F5] text-[#047A43] hover:bg-emerald-100"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCart(item.id)}
                          aria-label={
                            inCart
                              ? `Remove ${item.cropName} from cart`
                              : `Add ${item.cropName} to cart`
                          }
                          className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
                            inCart
                              ? "bg-emerald-100 text-[#047A43]"
                              : "bg-[#047A43] text-white hover:bg-[#079B50]"
                          }`}
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedProduct(item)}
                        className="rounded-xl border border-[#BFD8C9] bg-white px-3 py-2.5 text-[11px] font-extrabold text-[#047A43] transition hover:bg-emerald-50"
                      >
                        View details
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCart(item.id)}
                        className={`rounded-xl px-3 py-2.5 text-[11px] font-extrabold transition ${
                          inCart
                            ? "bg-emerald-100 text-[#047A43]"
                            : "bg-[#047A43] text-white hover:bg-[#079B50]"
                        }`}
                      >
                        {inCart ? "Added" : "Add to cart"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Track Your Delivery */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#079B50] sm:h-5 sm:w-5" />
            <h3 className="text-base font-extrabold tracking-tight text-[#17251E] sm:text-lg">
              Track Your Delivery
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection("shipments")}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#047A43] hover:underline"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {activeShipment ? (
              <LiveShipmentMap compact />
            ) : (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#BFD8C9] bg-gradient-to-br from-[#F6FBF7] to-white px-6 text-center shadow-xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-[#047A43]">
                  <Truck className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-extrabold text-[#17251E]">
                  No delivery to track yet
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#718078]">
                  Your live route map will appear here once a delivery is assigned to your account.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSection("listings")}
                  className="mt-4 rounded-full bg-[#047A43] px-4 py-2 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-[#079B50]"
                >
                  Browse produce
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E2EAE5] bg-white p-4 shadow-xs lg:col-span-4">
            <div className="space-y-2.5">
              {deliverySteps.map((step) => (
                <div
                  key={step.label}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${
                    step.active
                      ? "bg-emerald-50 font-extrabold text-[#047A43]"
                      : step.done
                        ? "bg-[#F3F7F5] font-semibold text-[#17251E]"
                        : "text-[#718078]"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        step.active
                          ? "bg-[#16C76A]"
                          : step.done
                            ? "bg-[#079B50]"
                            : "bg-slate-300"
                      }`}
                    />
                    {step.label}
                  </span>
                  <span className="text-[11px]">{step.time}</span>
                </div>
              ))}
            </div>

            {activeShipment && (
              <div className="mt-3 rounded-xl border border-[#E2EAE5] bg-[#F3F7F5] p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#047A43]">
                  <KeyRound className="h-3.5 w-3.5" />
                  Gate OTP:{" "}
                  <span className="font-mono text-sm">
                    {activeShipment.doorstepOtp ?? "4829"}
                  </span>
                </p>
                <form onSubmit={handleOtpVerify} className="mt-2 flex items-center gap-2">
                  <input
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    maxLength={4}
                    placeholder="OTP"
                    className="w-20 rounded-lg border border-[#E2EAE5] bg-white px-2 py-1.5 text-center font-mono text-xs font-bold"
                  />
                  <button
                    type="submit"
                    disabled={activeShipment.otpVerified}
                    className="flex-1 rounded-full bg-[#047A43] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#079B50] disabled:bg-slate-400"
                  >
                    {activeShipment.otpVerified ? "Escrow Released" : "Confirm"}
                  </button>
                </form>
                {otpStatus && (
                  <p
                    className={`mt-1.5 text-[11px] font-semibold ${
                      otpStatus.ok ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {otpStatus.message}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* "Together for Food Security" Impact Banner */}
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-gradient-to-r from-[#DDF3DC] via-[#E5F6E4] to-[#D4EFD3] p-4 shadow-xs sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/80 text-[#047A43] shadow-xs">
            <Globe2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-[#17251E] sm:text-base">
              Together for Food Security
            </h3>
            <p className="text-xs text-[#17251E]/80">
              Buy local. Support farmers. Reduce food waste.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveSection("impact")}
          className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#047A43] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#079B50]"
        >
          <Leaf className="h-3.5 w-3.5 text-[#A3E635]" />
          <span>View Impact</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </section>

      {/* Flash-Bids, Direct Escrow & Climate Receipt */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-2xl border border-[#E2EAE5] bg-white p-4 shadow-xs sm:p-5 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#17251E]">
                <Zap className="h-4 w-4 text-amber-500" />
                Pre-Spoilage Flash-Bids &amp; Direct Escrow
              </h3>
              <p className="text-xs text-[#718078]">
                Lock in Flash-Bids early or claim -30% Rescue crates with Milk-Run delivery.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              <MapPin className="h-3.5 w-3.5 text-[#079B50]" />
              <input
                value={doorstepPin}
                onChange={(e) => setDoorstepPin(e.target.value)}
                className="w-28 rounded-lg border border-[#E2EAE5] px-2 py-1 font-mono text-[11px]"
                aria-label="Buyer doorstep GPS"
              />
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {listings.slice(0, 3).map((item) => {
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
                  className="rounded-xl border border-[#E2EAE5] p-3.5 hover:border-[#079B50]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CropMiniBadge cropKey={item.cropKey} />
                      <span className="text-xs font-extrabold text-[#17251E]">
                        {item.cropName}
                      </span>
                      <span className="text-[11px] text-[#718078]">
                        {item.weightKg} kg &bull; {item.marketLocation}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        decay.riskBand === "CRITICAL" || decay.riskBand === "RESCUE"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-50 text-[#047A43]"
                      }`}
                    >
                      Arrhenius: {formatHoursLabel(decay.remainingHours)} (
                      {decay.thermalMultiplier}x)
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-extrabold text-[#17251E]">
                        GH&#x20B5;{snap.effectivePriceGhs.toFixed(0)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          openChatWithFarmer(item.farmerName, item.cropName, item.id)
                        }
                        className="text-[11px] font-bold text-[#047A43] hover:underline"
                      >
                        Message {item.farmerName}
                      </button>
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
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-[#047A43] hover:bg-emerald-100"
                        >
                          <Zap className="h-3 w-3" />
                          Flash-Bid GH&#x20B5;{topBid.totalGhs.toFixed(0)}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => buyRescueDeal(item.id, doorstepPin)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#047A43] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#079B50]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Buy Now
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4 xl:col-span-5">
          {activeShipment && (
            <div className="flex items-center justify-between rounded-2xl border border-[#E2EAE5] bg-white px-4 py-3 text-xs shadow-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#17251E]">
                <Bike className="h-4 w-4 text-[#079B50]" />
                Milk-Run Bundle: {activeShipment.milkRunStopCount ?? 4} stops
              </span>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    `Buyer portal active. Your doorstep delivery OTP is ${(activeShipment.doorstepOtp ?? "4829").split("").join(" ")}.`
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-[#F3F7F5] px-3 py-1 font-bold text-[#17251E] hover:bg-emerald-50"
              >
                <Volume2 className="h-3.5 w-3.5 text-[#047A43]" />
                Read OTP
              </button>
            </div>
          )}
          <ClimateReceiptCard />
        </div>
      </div>

      {/* PRODUCT DETAILS MODAL */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Product details for ${selectedProduct.cropName}`}
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setSelectedProduct(null)}
          />
          <div className="relative z-10 max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-[#E2EAE5] bg-white pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
            {(() => {
              const snap = computePerishability(
                selectedProduct,
                state.clockOffsetHours
              );
              const pricePerKg = Math.max(
                1,
                Math.round(
                  snap.effectivePriceGhs / Math.max(1, selectedProduct.weightKg)
                )
              );
              const otherFromFarmer = listings.filter(
                (l) =>
                  l.farmerName === selectedProduct.farmerName &&
                  l.id !== selectedProduct.id
              );

              return (
                <>
                  <div className="relative h-56 w-full bg-slate-100 sm:h-64">
                    <div
                      role="img"
                      aria-label={selectedProduct.cropName}
                      className="h-full w-full bg-cover bg-center"
                      style={{
                        backgroundImage: `url('${getCropPhoto(
                          selectedProduct.cropKey,
                          selectedProduct.imageUrl
                        )}')`,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedProduct(null)}
                      className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75"
                      aria-label="Close product details"
                    >
                      <X className="h-5 w-5" />
                    </button>
                    <span
                      className={`absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs font-extrabold shadow-sm ${
                        snap.isRescueTier
                          ? "bg-rose-600 text-white"
                          : "bg-[#047A43] text-white"
                      }`}
                    >
                      {snap.isRescueTier
                        ? `Rescue Tier -${snap.discountAppliedPct}%`
                        : "Fresh Harvest Listed"}
                    </span>
                  </div>

                  <div className="space-y-4 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <span className="rounded-full bg-[#F3F7F5] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#047A43]">
                          {selectedProduct.batchCode} &bull; {selectedProduct.grade}
                        </span>
                        <h2 className="mt-1.5 text-xl font-extrabold text-[#17251E]">
                          {selectedProduct.cropName}
                        </h2>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#718078]">
                          <MapPin className="h-3.5 w-3.5 text-[#079B50]" />
                          {selectedProduct.marketLocation} &bull; Origin:{" "}
                          {selectedProduct.originRegion}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-2xl font-extrabold text-[#047A43]">
                          GH&#x20B5; {pricePerKg}/kg
                        </p>
                        <p className="text-xs font-semibold text-[#718078]">
                          Total lot: GH&#x20B5;{snap.effectivePriceGhs.toFixed(0)} (
                          {selectedProduct.weightKg} kg / {selectedProduct.crateCount}{" "}
                          crates)
                        </p>
                      </div>
                    </div>

                    <ShelfLifeMeter
                      cropName={selectedProduct.cropName}
                      baseShelfLifeHours={selectedProduct.shelfLifeTotalHours}
                      elapsedHours={snap.elapsedHours}
                      avgTempC={selectedProduct.avgTempC}
                      excursionCount={selectedProduct.excursionCount}
                    />

                    {/* Farmer Card */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5] p-3.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFarmerName(selectedProduct.farmerName);
                          setSelectedProduct(null);
                        }}
                        className="flex items-center gap-3 text-left"
                      >
                        <div
                          role="img"
                          aria-label={selectedProduct.farmerName}
                          className="h-12 w-12 shrink-0 rounded-full bg-cover bg-top ring-2 ring-[#079B50]"
                          style={{
                            backgroundImage: `url('${getFarmerAvatar(selectedProduct.farmerName)}')`,
                          }}
                        />
                        <div>
                          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#17251E]">
                            {selectedProduct.farmerName}
                            <CheckCircle2 className="h-4 w-4 text-[#079B50]" />
                          </p>
                          <p className="text-[11px] text-[#718078]">
                            Verified Farmer &bull; Tap to view full farm profile
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFarmerName(selectedProduct.farmerName);
                          setSelectedProduct(null);
                        }}
                        className="rounded-full border border-[#047A43] px-3.5 py-1.5 text-xs font-bold text-[#047A43] hover:bg-emerald-50"
                      >
                        Farmer Profile
                      </button>
                    </div>

                    {/* Communication & Enquiry Actions */}
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <button
                        type="button"
                        onClick={() => {
                          openChatWithFarmer(
                            selectedProduct.farmerName,
                            selectedProduct.cropName,
                            selectedProduct.id
                          );
                          setSelectedProduct(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#047A43] bg-white py-2.5 text-xs font-extrabold text-[#047A43] hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-4 w-4" />
                        Message Farmer
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void startWebRtcCall(
                            selectedProduct.farmerName,
                            selectedProduct.cropName,
                            "voice"
                          );
                          setSelectedProduct(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#047A43] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#047A43] hover:bg-emerald-100"
                      >
                        <PhoneCall className="h-4 w-4" />
                        Voice Call
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void startWebRtcCall(
                            selectedProduct.farmerName,
                            selectedProduct.cropName,
                            "video"
                          );
                          setSelectedProduct(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#047A43] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#047A43] hover:bg-emerald-100"
                      >
                        <Video className="h-4 w-4" />
                        Video Call
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEnquiryTarget(selectedProduct);
                          setEnquiryQty(Math.min(50, selectedProduct.weightKg));
                          setEnquiryPrice(
                            Math.round(snap.effectivePriceGhs * 0.5)
                          );
                          setEnquiryNote("");
                          setSelectedProduct(null);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#047A43] to-[#079B50] py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-[#036135] hover:to-[#047A43]"
                      >
                        <Package className="h-4 w-4" />
                        Make Enquiry
                      </button>
                    </div>

                    {/* Other Products from the Same Farmer */}
                    {otherFromFarmer.length > 0 && (
                      <div className="border-t border-[#E2EAE5] pt-3">
                        <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#718078]">
                          More Produce from {selectedProduct.farmerName}
                        </h4>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {otherFromFarmer.map((other) => (
                            <button
                              key={other.id}
                              type="button"
                              onClick={() => setSelectedProduct(other)}
                              className="flex items-center gap-2.5 rounded-xl border border-[#E2EAE5] p-2 text-left hover:border-[#079B50]"
                            >
                              <div
                                role="img"
                                aria-label={other.cropName}
                                className="h-12 w-14 shrink-0 rounded-lg bg-cover bg-center"
                                style={{
                                  backgroundImage: `url('${getCropPhoto(
                                    other.cropKey,
                                    other.imageUrl
                                  )}')`,
                                }}
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-extrabold text-[#17251E]">
                                  {other.cropName}
                                </p>
                                <p className="text-[11px] text-[#718078]">
                                  {other.weightKg} kg &bull; GH&#x20B5;{other.basePriceGhs}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* FARMER PROFILE MODAL */}
      {selectedFarmerName && (
        <div
          className="fixed inset-0 z-[72] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Farmer profile for ${selectedFarmerName}`}
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setSelectedFarmerName(null)}
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-[#E2EAE5] bg-white pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
            <div className="relative bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] p-5 text-white">
              <button
                type="button"
                onClick={() => setSelectedFarmerName(null)}
                className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
                aria-label="Close farmer profile"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex items-center gap-4">
                <div
                  role="img"
                  aria-label={selectedFarmerName}
                  className="h-16 w-16 shrink-0 rounded-full bg-cover bg-top ring-2 ring-[#A3E635]"
                  style={{
                    backgroundImage: `url('${getFarmerAvatar(selectedFarmerName)}')`,
                  }}
                />
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#16C76A]/25 px-2.5 py-0.5 text-[10px] font-extrabold text-[#A3E635]">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified AGRIDEV Farmer
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold">
                    {selectedFarmerName}
                  </h3>
                  <p className="text-xs text-emerald-100">
                    {farmerListings[0]?.originRegion ?? "Ghana"} &bull;{" "}
                    {farmerListings[0]?.marketLocation ?? "Regional Hub"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5] p-3">
                  <p className="text-[10px] font-bold uppercase text-[#718078]">
                    Active Listings
                  </p>
                  <p className="text-lg font-extrabold text-[#047A43]">
                    {farmerListings.length} lots
                  </p>
                </div>
                <div className="rounded-2xl border border-[#E2EAE5] bg-[#F3F7F5] p-3">
                  <p className="text-[10px] font-bold uppercase text-[#718078]">
                    Available Volume
                  </p>
                  <p className="text-lg font-extrabold text-[#17251E]">
                    {farmerListings.reduce((s, l) => s + l.weightKg, 0)} kg
                  </p>
                </div>
              </div>

              {/* Authorised Marketplace Contact Only */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    openChatWithFarmer(
                      selectedFarmerName,
                      farmerListings[0]?.cropName ?? "Farm Produce",
                      farmerListings[0]?.id
                    );
                    setSelectedFarmerName(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#047A43] py-2.5 text-xs font-extrabold text-white hover:bg-[#079B50]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Message
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void startWebRtcCall(
                      selectedFarmerName,
                      farmerListings[0]?.cropName ?? "Farm Produce",
                      "voice"
                    );
                    setSelectedFarmerName(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#047A43] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#047A43]"
                >
                  <PhoneCall className="h-3.5 w-3.5" />
                  Voice Call
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void startWebRtcCall(
                      selectedFarmerName,
                      farmerListings[0]?.cropName ?? "Farm Produce",
                      "video"
                    );
                    setSelectedFarmerName(null);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#047A43] bg-emerald-50 py-2.5 text-xs font-extrabold text-[#047A43]"
                >
                  <Video className="h-3.5 w-3.5" />
                  Video Call
                </button>
              </div>

              <div>
                <h4 className="text-xs font-extrabold uppercase tracking-wide text-[#718078]">
                  Available Produce ({farmerListings.length})
                </h4>
                <div className="mt-2 space-y-2">
                  {farmerListings.map((item) => {
                    const snap = computePerishability(item, state.clockOffsetHours);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedProduct(item);
                          setSelectedFarmerName(null);
                        }}
                        className="flex w-full items-center gap-3 rounded-2xl border border-[#E2EAE5] p-2.5 text-left hover:border-[#079B50]"
                      >
                        <div
                          role="img"
                          aria-label={item.cropName}
                          className="h-14 w-16 shrink-0 rounded-xl bg-cover bg-center"
                          style={{
                            backgroundImage: `url('${getCropPhoto(
                              item.cropKey,
                              item.imageUrl
                            )}')`,
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-extrabold text-[#17251E]">
                            {item.cropName}
                          </p>
                          <p className="text-xs text-[#718078]">
                            {item.weightKg} kg &bull; {item.grade} &bull;{" "}
                            {formatHoursLabel(snap.remainingHours)} left
                          </p>
                        </div>
                        <span className="text-sm font-extrabold text-[#047A43]">
                          GH&#x20B5;{snap.effectivePriceGhs.toFixed(0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PURCHASE ENQUIRY MODAL */}
      {enquiryTarget && (
        <div
          className="fixed inset-0 z-[75] flex items-end justify-center p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Make Purchase Enquiry"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setEnquiryTarget(null)}
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPurchaseEnquiry({
                listingId: enquiryTarget.id,
                cropName: enquiryTarget.cropName,
                farmerName: enquiryTarget.farmerName,
                quantityKg: enquiryQty,
                proposedPriceGhs: enquiryPrice,
                note: enquiryNote,
              });
              setEnquiryTarget(null);
              openChatWithFarmer(
                enquiryTarget.farmerName,
                enquiryTarget.cropName,
                enquiryTarget.id
              );
            }}
            className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#E2EAE5] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2EAE5] pb-3">
              <div>
                <h3 className="text-base font-extrabold text-[#17251E]">
                  Make Purchase Enquiry
                </h3>
                <p className="text-xs text-[#718078]">
                  {enquiryTarget.cropName} &bull; {enquiryTarget.farmerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryTarget(null)}
                className="rounded-full p-2 text-[#718078] hover:bg-slate-100"
                aria-label="Close enquiry modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <label className="block font-bold text-[#17251E]">
                Requested Quantity (kg) — Max {enquiryTarget.weightKg} kg
                <input
                  type="number"
                  min={5}
                  max={enquiryTarget.weightKg}
                  required
                  value={enquiryQty}
                  onChange={(e) => setEnquiryQty(Number(e.target.value) || 5)}
                  className="mt-1 w-full rounded-xl border border-[#E2EAE5] px-3 py-2.5 text-sm font-bold"
                />
              </label>

              <label className="block font-bold text-[#17251E]">
                Proposed Total Price (GH&#x20B5;)
                <input
                  type="number"
                  min={10}
                  required
                  value={enquiryPrice}
                  onChange={(e) => setEnquiryPrice(Number(e.target.value) || 10)}
                  className="mt-1 w-full rounded-xl border border-[#E2EAE5] px-3 py-2.5 text-sm font-bold"
                />
              </label>

              <label className="block font-bold text-[#17251E]">
                Additional Note (pickup time, crate specs)
                <textarea
                  rows={3}
                  value={enquiryNote}
                  onChange={(e) => setEnquiryNote(e.target.value)}
                  placeholder="e.g. Can collect at Madina bay before 16:00 GMT"
                  className="mt-1 w-full rounded-xl border border-[#E2EAE5] px-3 py-2 text-xs"
                />
              </label>
            </div>

            <button
              type="submit"
              className="mt-4 w-full rounded-full bg-gradient-to-r from-[#047A43] to-[#079B50] py-3 text-xs font-extrabold text-white shadow-sm hover:from-[#036135] hover:to-[#047A43]"
            >
              Send Purchase Enquiry to Farmer
            </button>
          </form>
        </div>
      )}

      {/* Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-[95] flex h-[100dvh] w-full flex-col bg-[#F3F7F5]">
          <header className="flex items-center gap-3 border-b border-[#E2EAE5] bg-white px-4 py-4 pt-[max(1rem,env(safe-area-inset-top))] shadow-sm sm:px-6">
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="rounded-full p-2 text-[#718078] hover:bg-slate-100"
              aria-label="Close cart"
            >
              <X className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-lg font-extrabold text-[#17251E]">Your Cart</h2>
              <p className="text-xs text-[#718078]">
                {cartListings.length} harvest{cartListings.length === 1 ? "" : "s"}{" "}
                selected
              </p>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-8">
            <div className="mx-auto max-w-2xl space-y-3">
              {cartListings.length === 0 ? (
                <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
                  <ShoppingBag className="mx-auto h-10 w-10 text-[#079B50]" />
                  <h3 className="mt-3 text-base font-extrabold text-[#17251E]">
                    Your cart is empty
                  </h3>
                  <p className="mt-1 text-sm text-[#718078]">
                    Tap the cart icon on any produce card to add it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="mt-4 rounded-full bg-[#047A43] px-5 py-2.5 text-xs font-bold text-white"
                  >
                    Browse harvests
                  </button>
                </div>
              ) : (
                cartListings.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#E2EAE5] bg-white p-3 shadow-xs"
                  >
                    <div
                      className="h-16 w-16 shrink-0 rounded-xl bg-cover bg-center"
                      role="img"
                      aria-label={item.cropName}
                      style={{
                        backgroundImage: `url('${getCropPhoto(
                          item.cropKey,
                          item.imageUrl
                        )}')`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-extrabold text-[#17251E]">
                        {item.cropName}
                      </h3>
                      <p className="text-xs text-[#718078]">
                        {item.weightKg} kg &bull; {item.marketLocation}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#047A43]">
                        Farmer: {item.farmerName}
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
            <footer className="border-t border-[#E2EAE5] bg-white px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
              <div className="mx-auto max-w-2xl">
                <button
                  type="button"
                  onClick={() => {
                    openChatWithFarmer(
                      cartListings[0].farmerName,
                      cartListings[0].cropName,
                      cartListings[0].id
                    );
                    setCartOpen(false);
                  }}
                  className="w-full rounded-full bg-[#047A43] px-5 py-3 text-xs font-extrabold text-white hover:bg-[#079B50]"
                >
                  Message farmer about this order
                </button>
              </div>
            </footer>
          )}
        </div>
      )}

      {/* GENUINE WEBRTC VOICE & VIDEO CALL OVERLAY */}
      {callState && (
        <div className="fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-between bg-[#071B20] px-6 py-8 text-white">
          <div className="flex w-full items-center justify-between pt-[env(safe-area-inset-top)]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#A3E635]">
              {callState.mode === "video" ? (
                <Video className="h-3.5 w-3.5" />
              ) : (
                <PhoneCall className="h-3.5 w-3.5" />
              )}
              WebRTC {callState.mode === "video" ? "Video" : "Voice"} Call
            </span>
            <button
              type="button"
              onClick={() => endActiveCall("ended")}
              className="rounded-full p-2 text-emerald-200 hover:bg-white/10"
              aria-label="Close call"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex w-full max-w-md flex-1 flex-col items-center justify-center text-center">
            {callState.mode === "video" ? (
              <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-white/15 bg-black/40 shadow-2xl sm:h-80">
                <video
                  ref={remoteVideoRef}
                  autoPlay
                  playsInline
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#071B20]/40">
                  <div
                    role="img"
                    aria-label={callState.peerName}
                    className="h-20 w-20 rounded-full bg-cover bg-top ring-4 ring-[#16C76A]/50"
                    style={{
                      backgroundImage: `url('${getFarmerAvatar(callState.peerName)}')`,
                    }}
                  />
                  <h2 className="mt-3 text-xl font-extrabold">
                    {callState.peerName}
                  </h2>
                  <p className="text-xs text-[#A3E635]">
                    {callState.status === "connected"
                      ? formatDuration(callSeconds)
                      : callState.status === "incoming"
                        ? "Incoming video call..."
                        : "Ringing via WebRTC..."}
                  </p>
                </div>
                {!cameraOff && (
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="absolute bottom-3 right-3 h-24 w-20 rounded-xl border border-white/30 bg-black object-cover shadow-lg"
                  />
                )}
              </div>
            ) : (
              <>
                <div
                  role="img"
                  aria-label={callState.peerName}
                  className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#16C76A]/50 bg-cover bg-top shadow-2xl"
                  style={{
                    backgroundImage: `url('${getFarmerAvatar(callState.peerName)}')`,
                  }}
                />
                <h2 className="mt-5 text-2xl font-extrabold">
                  {callState.peerName}
                </h2>
                <p className="mt-1.5 text-sm font-semibold text-[#A3E635]">
                  {callState.status === "connected"
                    ? `Connected · ${formatDuration(callSeconds)}`
                    : callState.status === "incoming"
                      ? "Incoming voice call..."
                      : "Calling via WebRTC..."}
                </p>
                <p className="mt-1 text-xs text-emerald-200/80">
                  Topic: {callState.crop}
                </p>
              </>
            )}

            {mediaNotice && (
              <p className="mt-3 rounded-xl bg-white/10 px-3 py-1.5 text-[11px] text-emerald-100">
                {mediaNotice}
              </p>
            )}
          </div>

          <div className="w-full max-w-sm pb-[env(safe-area-inset-bottom)]">
            {callState.status === "incoming" ? (
              <div className="flex items-center justify-center gap-8">
                <button
                  type="button"
                  onClick={() => endActiveCall("declined")}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg hover:bg-rose-600"
                  aria-label="Decline call"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() => void acceptIncomingCall()}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-[#16C76A] text-[#071B20] shadow-lg hover:bg-[#A3E635]"
                  aria-label="Accept call"
                >
                  <PhoneIncoming className="h-6 w-6" />
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5 flex justify-center gap-4">
                  <button
                    type="button"
                    onClick={toggleMicMute}
                    className={`flex h-13 w-13 items-center justify-center rounded-full ${
                      callMuted
                        ? "bg-white text-[#071B20]"
                        : "bg-white/15 text-white"
                    }`}
                    aria-label={callMuted ? "Unmute mic" : "Mute mic"}
                  >
                    {callMuted ? (
                      <MicOff className="h-5 w-5" />
                    ) : (
                      <Mic className="h-5 w-5" />
                    )}
                  </button>
                  {callState.mode === "video" && (
                    <button
                      type="button"
                      onClick={toggleCamera}
                      className={`flex h-13 w-13 items-center justify-center rounded-full ${
                        cameraOff
                          ? "bg-white text-[#071B20]"
                          : "bg-white/15 text-white"
                      }`}
                      aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                    >
                      {cameraOff ? (
                        <VideoOff className="h-5 w-5" />
                      ) : (
                        <Video className="h-5 w-5" />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSpeakerOn((v) => !v)}
                    className={`flex h-13 w-13 items-center justify-center rounded-full ${
                      speakerOn
                        ? "bg-white text-[#071B20]"
                        : "bg-white/15 text-white"
                    }`}
                    aria-label={speakerOn ? "Speaker off" : "Speaker on"}
                  >
                    <Volume2 className="h-5 w-5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => endActiveCall("ended")}
                  className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-500 text-white shadow-lg hover:bg-rose-600"
                  aria-label="End call"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* IN-APP MESSAGING DRAWER */}
      {chatFarmer && (
        <div
          className="fixed inset-0 z-[80] flex h-[100dvh] w-full flex-col bg-white"
          role="dialog"
          aria-modal="true"
          aria-label={`Chat with ${chatFarmer.name}`}
        >
          <header className="flex items-center gap-3 border-b border-[#E2EAE5] bg-gradient-to-r from-[#071B20] to-[#047A43] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white shadow-sm sm:px-6">
            <button
              type="button"
              onClick={() => setChatFarmer(null)}
              className="rounded-full p-2 text-emerald-100 hover:bg-white/15"
              aria-label="Close chat"
            >
              <X className="h-5 w-5" />
            </button>
            <div
              role="img"
              aria-label={chatFarmer.name}
              className="h-10 w-10 shrink-0 rounded-full bg-cover bg-top ring-2 ring-[#A3E635]"
              style={{
                backgroundImage: `url('${getFarmerAvatar(chatFarmer.name)}')`,
              }}
            />
            <div className="min-w-0 flex-1">
              <h3 className="flex items-center gap-1.5 truncate text-sm font-extrabold">
                {chatFarmer.name}
                <CheckCircle2 className="h-3.5 w-3.5 text-[#A3E635]" />
              </h3>
              <p className="truncate text-[11px] text-emerald-100">
                <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#16C76A]" />
                Online &bull; {chatFarmer.crop}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void startWebRtcCall(chatFarmer.name, chatFarmer.crop, "voice")
              }
              className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              aria-label="Voice call farmer"
            >
              <PhoneCall className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                void startWebRtcCall(chatFarmer.name, chatFarmer.crop, "video")
              }
              className="rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
              aria-label="Video call farmer"
            >
              <Video className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setReportModalOpen(true)}
              className="rounded-full bg-white/15 p-2 text-rose-200 hover:bg-rose-500/30"
              aria-label="Block or report farmer"
              title="Block or Report"
            >
              <Flag className="h-4 w-4" />
            </button>
          </header>

          <main className="flex-1 overflow-y-auto bg-[#F3F7F5] px-4 py-5 sm:px-8">
            <div className="mx-auto flex min-h-full max-w-2xl flex-col justify-end gap-3">
              <div className="mx-auto mb-2 rounded-full bg-white px-3 py-1 text-center text-[10px] font-semibold text-[#718078] shadow-xs">
                AGRIDEV Encrypted Marketplace Chat &bull; Product: {chatFarmer.crop}
              </div>

              {activeChatMessages.length === 0 ? (
                <div className="mx-auto max-w-xs rounded-2xl bg-white px-4 py-3 text-center text-xs text-[#718078] shadow-xs">
                  Start a conversation with {chatFarmer.name} about pricing,
                  harvest freshness, or pickup details.
                </div>
              ) : (
                activeChatMessages.map((msg) => {
                  const isMine = msg.senderId === myId;
                  return (
                    <div
                      key={msg.id}
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                        isMine
                          ? "ml-auto rounded-br-md bg-[#047A43] text-white"
                          : "mr-auto rounded-bl-md border border-[#E2EAE5] bg-white text-[#17251E]"
                      }`}
                    >
                      {msg.imageUrl && (
                        <div
                          role="img"
                          aria-label="Shared produce photo"
                          className="mb-2 h-40 w-52 rounded-xl bg-cover bg-center"
                          style={{ backgroundImage: `url('${msg.imageUrl}')` }}
                        />
                      )}
                      <p>{msg.text}</p>
                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          isMine ? "text-emerald-100" : "text-[#718078]"
                        }`}
                      >
                        <span>{msg.timestamp}</span>
                        {isMine &&
                          (msg.status === "read" ? (
                            <CheckCheck className="h-3 w-3 text-[#A3E635]" />
                          ) : (
                            <Check className="h-3 w-3" />
                          ))}
                      </div>
                    </div>
                  );
                })
              )}

              {peerTyping && (
                <div className="mr-auto rounded-2xl rounded-bl-md border border-[#E2EAE5] bg-white px-3.5 py-2 text-xs font-semibold text-[#718078]">
                  {chatFarmer.name} is typing...
                </div>
              )}
            </div>
          </main>

          <div className="border-t border-[#E2EAE5] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!chatInput.trim()) return;
                sendMarketplaceMessage({
                  conversationId: getConvId(chatFarmer.name),
                  recipientName: chatFarmer.name,
                  text: chatInput.trim(),
                  listingId: chatFarmer.listingId,
                  cropName: chatFarmer.crop,
                });
                setChatInput("");
                publishCommsSignal({
                  kind: "typing",
                  conversationId: getConvId(chatFarmer.name),
                  senderId: myId,
                  senderName: myName,
                  isTyping: false,
                });
              }}
              className="mx-auto flex max-w-2xl items-center gap-2"
            >
              <label
                className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E2EAE5] bg-[#F3F7F5] text-[#047A43] hover:bg-emerald-50"
                title="Share image"
              >
                <ImagePlus className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleChatImageUpload}
                  className="hidden"
                />
              </label>
              <input
                autoFocus
                value={chatInput}
                onChange={(event) => {
                  setChatInput(event.target.value);
                  publishCommsSignal({
                    kind: "typing",
                    conversationId: getConvId(chatFarmer.name),
                    senderId: myId,
                    senderName: myName,
                    isTyping: event.target.value.length > 0,
                  });
                }}
                placeholder="Message farmer..."
                className="min-w-0 flex-1 rounded-full border border-[#E2EAE5] bg-[#F3F7F5] px-4 py-3 text-sm outline-none focus:border-[#079B50] focus:bg-white"
              />
              <button
                type="submit"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#047A43] text-white hover:bg-[#079B50]"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* BLOCK & REPORT MODAL */}
      {reportModalOpen && chatFarmer && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Block or Report Farmer"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setReportModalOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-[#E2EAE5] bg-white p-5 shadow-2xl">
            <h3 className="flex items-center gap-2 text-base font-extrabold text-[#17251E]">
              <Ban className="h-4 w-4 text-rose-600" />
              Block or Report {chatFarmer.name}
            </h3>
            <p className="mt-1 text-xs text-[#718078]">
              Blocking hides this user&apos;s messages and prevents future calls.
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mt-3 w-full rounded-xl border border-[#E2EAE5] px-3 py-2 text-xs font-semibold"
            >
              <option>Misleading produce quality</option>
              <option>Unresponsive or missed pickup</option>
              <option>Inappropriate communication</option>
              <option>Suspected fraud</option>
            </select>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="flex-1 rounded-full border border-[#E2EAE5] py-2 text-xs font-bold text-[#718078]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  blockUser(chatFarmer.name, reportReason);
                  setReportModalOpen(false);
                  setChatFarmer(null);
                }}
                className="flex-1 rounded-full bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Block &amp; Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
