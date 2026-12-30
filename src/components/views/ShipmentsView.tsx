"use client";

import { useState } from "react";
import {
  Truck,
  Ship,
  Plane,
  Radio,
  MapPin,
  CheckCircle2,
  PackagePlus,
  ShieldAlert,
  Thermometer,
  FileCheck2,
  KeyRound,
  Bike,
  AlertTriangle,
  Lock,
  Search,
} from "lucide-react";
import { useAgriDev } from "@/context/AgriDevContext";
import { LiveShipmentMap } from "@/components/LiveShipmentMap";
import { MODE_SPECS, estimateDoorstepQuote } from "@/lib/fao";
import {
  calculateDiversionDecision,
  compareDoorToDoorModes,
} from "@/lib/advancedEngine";
import { AGRI_PHOTOS } from "@/lib/agriPhotos";
import type { TransportMode } from "@/types/agridev";

export function ShipmentsView() {
  const {
    userShipments,
    setSelectedMode,
    setSelectedShipmentId,
    trackAssignedShipment,
    activeShipment,
    submitUssdCheckIn,
    createShipment,
    midRouteDivertShipment,
    recordCustodyHandoff,
    toggleExportDoc,
    verifyDoorstepOtp,
  } = useAgriDev();

  const [trackCodeInput, setTrackCodeInput] = useState("");
  const [trackLookupMsg, setTrackLookupMsg] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // USSD Dialer Simulator state
  const [ussdCode, setUssdCode] = useState("*713*AG-482*NKW#");
  const [ussdReply, setUssdReply] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  const liveDelayHours = activeShipment?.delayHours ?? 0;
  const liveTempC = activeShipment?.avgTempC ?? 26;

  // Custody Handoff Scan (#5)
  const [fromParty, setFromParty] = useState("Kofi Asante (Driver)");
  const [toParty, setToParty] = useState("Nkawkaw Cold Hub");
  const [handoffTempC, setHandoffTempC] = useState(14);
  const [excursionFlag, setExcursionFlag] = useState(false);
  const [handoffNote, setHandoffNote] = useState("Seal intact · crate vents clear");

  // 4-Digit Doorstep OTP (#9)
  const [otpInput, setOtpInput] = useState(activeShipment?.doorstepOtp ?? "4829");
  const [otpMsg, setOtpMsg] = useState<{ ok: boolean; message: string } | null>(null);

  // Doorstep delivery request state
  const [cargoTitle, setCargoTitle] = useState("Ventilated Tomato Crates (Grade-A/B)");
  const [cargoWeightKg, setCargoWeightKg] = useState(250);
  const [postalCode, setPostalCode] = useState("GM-045-8921");
  const [landmarkNote, setLandmarkNote] = useState("Near East Legon Shell Station");
  const [checkoutMode, setCheckoutMode] = useState<TransportMode>("Road");

  if (!activeShipment) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <MapPin className="mx-auto h-10 w-10 text-[#1D56D8]" />
          <h2 className="mt-3 text-lg font-extrabold text-[#0F1E36]">No active shipment</h2>
          <p className="mt-1 text-sm text-slate-600">Create or accept a shipment to unlock delivery tools. Your standby self-location remains private.</p>
        </div>
        <LiveShipmentMap compact />
      </div>
    );
  }

  const quote = estimateDoorstepQuote(postalCode, cargoWeightKg, checkoutMode);
  const doorToDoor = compareDoorToDoorModes(cargoWeightKg, quote.distanceKm);
  const diversion = calculateDiversionDecision({
    cargoWeightKg: activeShipment.cargoWeightKg,
    remainingShelfLifeHours: activeShipment.remainingShelfLifeHours,
    etaHours: activeShipment.etaHours,
    delayHours: liveDelayHours,
    avgTempC: liveTempC,
  });

  const handleUssdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitUssdCheckIn(ussdCode);
    setUssdReply(res);
  };

  const handleDeliveryRequest = (e: React.FormEvent) => {
    e.preventDefault();
    createShipment({
      mode: checkoutMode,
      cargoTitle,
      cargoWeightKg,
      postalCode,
      landmarkNote,
    });
  };

  const handleCustodySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recordCustodyHandoff(activeShipment.id, {
      fromParty,
      toParty,
      tempC: handoffTempC,
      excursionFlag,
      note: handoffNote,
    });
  };

  return (
    <div className="space-y-4">
      {/* Dark-Emerald Hero & Assigned Delivery Tracker */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#071B20] via-[#047A43] to-[#079B50] p-4 text-white shadow-sm sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[40%] bg-cover bg-center opacity-40 sm:w-[34%]"
          style={{ backgroundImage: `url('${AGRI_PHOTOS.harvestTruckBanner}')` }}
        />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-[42%] bg-gradient-to-r from-[#047A43] via-[#047A43]/60 to-transparent sm:w-[36%]" />

        <div className="relative z-10 flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-white">
                  Assigned Delivery Tracker
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#16C76A]/25 px-2.5 py-0.5 text-[11px] font-bold text-[#A3E635] ring-1 ring-[#16C76A]/40">
                  <Lock className="h-3 w-3" />
                  Assigned to You Only ({userShipments.length})
                </span>
              </div>
              <p className="mt-0.5 text-xs text-emerald-100/90">
                You can only track deliveries assigned to your account. Other users&apos; shipments remain private and blocked.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setTrackLookupMsg(trackAssignedShipment(trackCodeInput));
              }}
              className="flex w-full items-center gap-1.5 sm:w-auto"
            >
              <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-white/20 bg-white/95 px-3 py-1.5 text-[#17251E] sm:w-52">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#718078]" />
                <input
                  value={trackCodeInput}
                  onChange={(e) => setTrackCodeInput(e.target.value)}
                  placeholder="Track code (e.g. #AG-482)"
                  className="min-w-0 flex-1 bg-transparent font-mono text-xs outline-none placeholder:font-sans"
                />
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#16C76A] px-4 py-1.5 text-xs font-extrabold text-[#071B20] shadow-xs hover:bg-[#A3E635]"
              >
                Track
              </button>
            </form>
          </div>

          {trackLookupMsg && (
            <p
              className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                trackLookupMsg.ok
                  ? "bg-emerald-950/60 text-[#A3E635]"
                  : "bg-rose-950/70 text-rose-200"
              }`}
            >
              {trackLookupMsg.message}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {userShipments.map((s) => {
              const Icon = s.mode === "Sea" ? Ship : s.mode === "Air" ? Plane : Truck;
              const active = s.id === activeShipment.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedShipmentId(s.id);
                    setSelectedMode(s.mode);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                    active
                      ? "border-[#A3E635] bg-white text-[#047A43] shadow-xs"
                      : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{s.trackingCode}</span>
                  <span className={`text-[10px] ${active ? "text-[#718078]" : "text-emerald-100/80"}`}>
                    ({s.mode})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Full Interactive Map */}
      <LiveShipmentMap />

      {/* Mid-Transit Diversion Calculator (#3) + Export Readiness (#7) + Doorstep OTP (#9, #10) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Mid-Transit Diversion Calculator */}
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-xs xl:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              <h3 className="text-sm font-extrabold text-[#0F1E36]">
                Mid-Transit Diversion Calculator
              </h3>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                diversion.recommendDivert
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {diversion.recommendDivert ? "DIVERT RECOMMENDED" : "HOLD ROUTE"}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold text-slate-500">Live Delay</p>
              <p className="font-extrabold text-slate-900">{liveDelayHours}h</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <p className="text-[10px] font-semibold text-slate-500">Live Cabin Temp</p>
              <p className="font-extrabold text-slate-900">{liveTempC}°C</p>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
            <div>
              <p className="text-[10px] text-slate-500">Hold Spoilage</p>
              <p className="font-extrabold text-rose-600">
                {diversion.projectedSpoilagePctHold}% ({diversion.kgLostIfHold} kg)
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Divert Saves</p>
              <p className="font-extrabold text-emerald-700">
                {diversion.kgSavedIfDivert} kg · {diversion.co2eSavedKg} kg CO₂e
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Net Benefit</p>
              <p className="font-extrabold text-[#1D56D8]">
                +GH₵{diversion.netBenefitGhs}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => midRouteDivertShipment(activeShipment.id)}
            className="mt-3 w-full rounded-xl bg-amber-500 py-2 text-xs font-bold text-white hover:bg-amber-600"
          >
            Trigger Mid-Route Rescue Divert ({activeShipment.trackingCode})
          </button>
        </div>

        {/* Two-Party Custody Handoff Scans (#5) */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-4">
          <div className="flex items-center gap-2">
            <Thermometer className="h-5 w-5 text-[#1D56D8]" />
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Two-Party Custody Handoff Scans
            </h3>
          </div>
          <form onSubmit={handleCustodySubmit} className="mt-3 space-y-2 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <input
                value={fromParty}
                onChange={(e) => setFromParty(e.target.value)}
                placeholder="From Party"
                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
              <input
                value={toParty}
                onChange={(e) => setToParty(e.target.value)}
                placeholder="To Party"
                className="rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={handoffTempC}
                onChange={(e) => setHandoffTempC(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
              />
              <span className="text-[11px] text-slate-500">°C</span>
              <label className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                <input
                  type="checkbox"
                  checked={excursionFlag}
                  onChange={(e) => setExcursionFlag(e.target.checked)}
                />
                Excursion Flag
              </label>
            </div>
            <div className="flex gap-2">
              <input
                value={handoffNote}
                onChange={(e) => setHandoffNote(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#1D56D8] px-3 py-1.5 font-bold text-white hover:bg-blue-700"
              >
                Log Scan
              </button>
            </div>
          </form>

          <div className="mt-3 max-h-32 space-y-1.5 overflow-y-auto">
            {(activeShipment.custodyEvents ?? []).map((ev) => (
              <div
                key={ev.id}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                  ev.excursionFlag
                    ? "border-amber-200 bg-amber-50/70"
                    : "border-slate-100 bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between font-bold text-slate-800">
                  <span className="truncate">
                    {ev.fromParty} &rarr; {ev.toParty}
                  </span>
                  <span className="shrink-0">
                    {ev.tempC}°C{" "}
                    {ev.excursionFlag && (
                      <AlertTriangle className="ml-0.5 inline h-3 w-3 text-amber-600" />
                    )}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500">
                  {ev.note} &bull; {ev.timestamp}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Doorstep OTP (#9), Milk-Run Stops (#10) & Export Readiness (#7) */}
        <div className="space-y-4 xl:col-span-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F1E36]">
                <KeyRound className="h-4 w-4 text-[#1D56D8]" />
                Doorstep OTP & Milk-Run
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                <Bike className="h-3 w-3" />
                {activeShipment.milkRunStopCount ?? 4} stops
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              Pin: <span className="font-mono font-bold">{activeShipment.destinationPostalCode}</span>{" "}
              (Demo OTP: <span className="font-mono font-bold text-[#1D56D8]">{activeShipment.doorstepOtp ?? "4829"}</span>)
            </p>
            <div className="mt-2 flex gap-1.5">
              <input
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
                maxLength={4}
                className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center font-mono text-xs font-bold"
              />
              <button
                type="button"
                disabled={activeShipment.otpVerified}
                onClick={() => setOtpMsg(verifyDoorstepOtp(activeShipment.id, otpInput))}
                className="flex-1 rounded-lg bg-[#059669] py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:bg-slate-400"
              >
                {activeShipment.otpVerified ? "Verified" : "Verify OTP"}
              </button>
            </div>
            {otpMsg && (
              <p className={`mt-1.5 text-[10px] font-semibold ${otpMsg.ok ? "text-emerald-700" : "text-rose-700"}`}>
                {otpMsg.message}
              </p>
            )}
          </div>

          {activeShipment.exportDocs && (
            <div className="rounded-2xl border border-blue-200 bg-white p-4 shadow-xs">
              <h3 className="flex items-center gap-1.5 text-xs font-extrabold text-[#0F1E36]">
                <FileCheck2 className="h-4 w-4 text-[#1D56D8]" />
                {activeShipment.mode} Export Readiness
              </h3>
              <div className="mt-2 space-y-1.5">
                {activeShipment.exportDocs.map((doc) => (
                  <button
                    key={doc.code}
                    type="button"
                    onClick={() => toggleExportDoc(activeShipment.id, doc.code)}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold ${
                      doc.completed
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                        : "border-slate-200 bg-slate-50 text-slate-600"
                    }`}
                  >
                    <span className="truncate">{doc.label}</span>
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        doc.completed ? "text-emerald-600" : "text-slate-300"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

        {/* Waypoint Timeline + USSD Check-In + End-to-End Door-to-Door Delivery Request (#6) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h3 className="text-sm font-extrabold text-[#0F1E36]">
              Corridor Waypoints ({activeShipment.trackingCode})
            </h3>
            <div className="mt-3 space-y-2">
              {activeShipment.waypoints.map((wp) => (
                <div
                  key={wp.code}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full font-mono text-[9px] font-bold ${
                        wp.completed
                          ? "bg-[#1D56D8] text-white"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {wp.code}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900">{wp.label}</p>
                      <p className="text-[10px] text-slate-500">
                        {wp.completed
                          ? `${wp.checkedInAt || "Checked in"} · ${(wp.checkinSource || "gps").toUpperCase()}`
                          : "Pending arrival"}
                      </p>
                    </div>
                  </div>
                  {wp.completed && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* USSD Simulator */}
          <form
            onSubmit={handleUssdSubmit}
            className="rounded-2xl border border-blue-200 bg-[#0F1E36] p-4 text-white shadow-sm"
          >
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-emerald-400" />
              <h3 className="text-sm font-bold">
                Driver USSD Waypoint Check-In (*713#)
              </h3>
            </div>
            <p className="mt-1 text-[11px] text-slate-300">
              Non-smartphone bridge: dial{" "}
              <code className="rounded bg-white/10 px-1 py-0.5 text-emerald-300">
                *713*AG-482*NKW#
              </code>{" "}
              to log highway check-ins offline.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={ussdCode}
                onChange={(e) => setUssdCode(e.target.value)}
                className="flex-1 rounded-lg border border-white/20 bg-white/10 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-400 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#10B981] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Dial
              </button>
            </div>
            {ussdReply && (
              <p
                className={`mt-2.5 rounded-lg px-3 py-2 font-mono text-[11px] ${
                  ussdReply.ok
                    ? "bg-emerald-500/20 text-emerald-200"
                    : "bg-rose-500/20 text-rose-200"
                }`}
              >
                {ussdReply.message}
              </p>
            )}
          </form>
        </div>

        {/* End-to-End Door-to-Door CO2e & Cost Comparison (#6) */}
        <form
            onSubmit={handleDeliveryRequest}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:col-span-7"
        >
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#1D56D8]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0F1E36]">
                End-to-End Doorstep Pin & CO₂e Comparison
              </h3>
              <p className="text-xs text-slate-500">
                Includes pre-carriage (28 km), main leg, and last-mile Aboboyaa/van (14 km).
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700">
              Cargo Description
              <input
                value={cargoTitle}
                onChange={(e) => setCargoTitle(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Cargo Weight (kg)
              <input
                type="number"
                min={20}
                value={cargoWeightKg}
                onChange={(e) => setCargoWeightKg(Number(e.target.value) || 20)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              GhanaPostGPS / Postal Code
              <input
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Landmark Note
              <input
                value={landmarkNote}
                onChange={(e) => setLandmarkNote(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="font-semibold text-slate-500">Quick Pins:</span>
            {[
              ["GM-045-8921", "Road", "East Legon"],
              ["NL-3011-AA", "Sea", "Rotterdam"],
              ["SW1A-2AA", "Air", "London"],
            ].map(([pin, mode, label]) => (
              <button
                key={pin}
                type="button"
                onClick={() => {
                  setPostalCode(pin);
                  setCheckoutMode(mode as TransportMode);
                }}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1D56D8]"
              >
                {pin} ({label})
              </button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {doorToDoor.map((row) => {
              const spec = MODE_SPECS[row.mode];
              const Icon = row.mode === "Sea" ? Ship : row.mode === "Air" ? Plane : Truck;
              const active = checkoutMode === row.mode;
              return (
                <button
                  key={row.mode}
                  type="button"
                  onClick={() => setCheckoutMode(row.mode)}
                  className={`rounded-xl border p-3 text-left transition-all ${
                    active
                      ? "border-[#1D56D8] bg-blue-50/70 ring-1 ring-[#1D56D8]"
                      : "border-slate-200 bg-white hover:border-blue-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <Icon className="h-4 w-4 text-[#1D56D8]" />
                      {row.mode}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {spec.carbonIntensityKgPerTkm} kg/t·km
                    </span>
                  </div>
                  <p className="mt-2 text-lg font-extrabold text-[#0F1E36]">
                    GH₵{row.totalCostGhs.toLocaleString()}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-700">
                    ETA: {row.etaHours}h &bull; {row.totalCo2} kg CO₂e
                  </p>
                  <p className="mt-1 text-[10px] text-slate-500">
                    Pre {row.preCo2} + Main {row.mainCo2} + Last {row.lastCo2} kg
                  </p>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
            <div>
              <p className="font-bold text-slate-900">
                Selected: {quote.destinationLabel} via {checkoutMode}
              </p>
              <p className="text-slate-500">
                  4-digit Delivery OTP auto-generated &bull; Delivery details shared with the assigned driver
              </p>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D56D8] px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-blue-700"
            >
              <PackagePlus className="h-4 w-4" />
                Request Delivery & Track
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
