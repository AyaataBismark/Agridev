"use client";

import { useState } from "react";
import {
  X,
  UserPlus,
  LogIn,
  Tractor,
  ShoppingBag,
  Navigation,
  CheckCircle2,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { TwinLeafLogo } from "@/components/Artwork";
import { AGRI_PHOTOS } from "@/lib/agriPhotos";
import type { UserRole } from "@/types/agridev";

const ROLE_CARDS: {
  role: UserRole;
  title: string;
  desc: string;
  icon: typeof Tractor;
  accent: string;
}[] = [
  {
    role: "Farmer",
    title: "Farmer",
    desc: "Log harvest crates & join pools",
    icon: Tractor,
    accent: "border-emerald-500 bg-emerald-50 text-emerald-800",
  },
  {
    role: "Buyer",
    title: "Buyer",
    desc: "Flash-Bids, Rescue deals & OTP",
    icon: ShoppingBag,
    accent: "border-amber-500 bg-amber-50 text-amber-800",
  },
  {
    role: "Driver",
    title: "Driver",
    desc: "Live route HUD & *713# USSD",
    icon: Navigation,
    accent: "border-sky-500 bg-sky-50 text-sky-800",
  },
];

export function AuthModal({ asGate = false }: { asGate?: boolean }) {
  const {
    authModalMode,
    setAuthModalMode,
    registerAccount,
    loginAccount,
    loginDemoAccount,
  } = useAgriDev();

  const [gateTab, setGateTab] = useState<"register" | "login">("register");

  // Register state
  const [role, setRole] = useState<UserRole>("Farmer");
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [region, setRegion] = useState("Madina Market");
  const [ghanaPostGps, setGhanaPostGps] = useState("GM-045-8921");
  const [password, setPassword] = useState("");

  // Login state
  const [loginContact, setLoginContact] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!asGate && authModalMode === "closed") return null;

  const isRegister = asGate ? gateTab === "register" : authModalMode === "register";

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await registerAccount({
      fullName,
      role,
      contact,
      region,
      ghanaPostGps,
      password,
    });
    if (!res.ok) setError(res.message);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await loginAccount({
      contact: loginContact,
      password: loginPassword,
    });
    if (!res.ok) setError(res.message);
  };

  const handleQuickDemoLogin = (demoRole: UserRole) => {
    loginDemoAccount(demoRole);
  };

  return (
    <div
      className={
        asGate
          ? "relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-gradient-to-br from-[#071B20] via-[#047A43] to-[#079B50] p-3 sm:p-4"
          : "fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      }
    >
      {asGate && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-20 mix-blend-luminosity"
          style={{ backgroundImage: `url('${AGRI_PHOTOS.farmFieldBanner}')` }}
        />
      )}
      {!asGate && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setAuthModalMode("closed")}
        />
      )}

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-[#E2EAE5] bg-white shadow-2xl">
        {/* Photographic Emerald Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] px-5 py-4 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-32 bg-cover bg-top opacity-45"
            style={{ backgroundImage: `url('${AGRI_PHOTOS.farmerHero}')` }}
          />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-36 bg-gradient-to-r from-[#047A43] via-[#047A43]/60 to-transparent" />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TwinLeafLogo className="h-9 w-9 shrink-0" />
              <div>
                <h2 className="text-sm font-extrabold tracking-tight">
                  {asGate
                    ? "Sign In or Register to AGRIDEV"
                    : isRegister
                      ? "Create AGRIDEV Account"
                      : "Sign In to AGRIDEV"}
                </h2>
                <p className="text-[11px] text-emerald-100/90">
                  Grow &bull; Trade &bull; Deliver &bull; Thrive
                </p>
              </div>
            </div>
            {!asGate && (
              <button
                type="button"
                onClick={() => setAuthModalMode("closed")}
                className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/15"
                aria-label="Close auth modal"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-[#E2EAE5] bg-[#F3F7F5] p-1.5">
          <button
            type="button"
            onClick={() => {
              if (asGate) setGateTab("register");
              else setAuthModalMode("register");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-all ${
              isRegister
                ? "bg-gradient-to-r from-[#047A43] to-[#079B50] text-white shadow-xs"
                : "text-[#718078] hover:text-[#17251E]"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              if (asGate) setGateTab("login");
              else setAuthModalMode("login");
              setError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition-all ${
              !isRegister
                ? "bg-gradient-to-r from-[#047A43] to-[#079B50] text-white shadow-xs"
                : "text-[#718078] hover:text-[#17251E]"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Login
          </button>
        </div>

        <div className="max-h-[calc(100dvh-7.5rem)] overflow-y-auto p-4 sm:p-5">
          {isRegister ? (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <p className="text-xs font-bold text-slate-700">
                  1. Choose Your Account Type
                </p>
                <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                  Roles are permanently locked after registration and cannot be switched later.
                </p>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ROLE_CARDS.map((rc) => {
                    const Icon = rc.icon;
                    const active = role === rc.role;
                    return (
                      <button
                        key={rc.role}
                        type="button"
                        onClick={() => setRole(rc.role)}
                        className={`flex items-start gap-2 rounded-xl border p-2.5 text-left transition-all ${
                          active
                            ? `${rc.accent} ring-1 ring-current`
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold">{rc.title}</p>
                          <p className="text-[10px] leading-tight opacity-80">
                            {rc.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                  Full Name
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ama Mensah"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                  Phone Number or Email
                  <input
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+233 24 000 0000 or name@email.com"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  Market / Hub
                  <input
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    placeholder="Madina Market"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700">
                  GhanaPostGPS Pin
                  <input
                    value={ghanaPostGps}
                    onChange={(e) => setGhanaPostGps(e.target.value)}
                    placeholder="GM-045-8921"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>

                <label className="text-xs font-semibold text-slate-700 sm:col-span-2">
                  Password
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 4 characters"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#059669] py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Register as {role}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleLogin} className="space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number or Email
                  <input
                    required
                    value={loginContact}
                    onChange={(e) => setLoginContact(e.target.value)}
                    placeholder="+233 24 000 0000 or name@email.com"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Password
                  <input
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#1D56D8] focus:outline-none"
                  />
                </label>

                {error && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#047A43] to-[#079B50] py-2.5 text-xs font-extrabold text-white shadow-sm hover:from-[#036135] hover:to-[#047A43]"
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </button>
              </form>

              {/* 1-Tap Demo Sign-In */}
              <div className="border-t border-slate-100 pt-3">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  Quick 1-Tap Demo Accounts
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin("Farmer")}
                    className="rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                  >
                    Farmer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin("Buyer")}
                    className="rounded-xl border border-amber-200 bg-amber-50 py-2 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Buyer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickDemoLogin("Driver")}
                    className="rounded-xl border border-sky-200 bg-sky-50 py-2 text-[11px] font-bold text-sky-800 hover:bg-sky-100"
                  >
                    Driver
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
