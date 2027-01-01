# AGRIDEV — Agricultural Supply-Chain & Waste Interception Platform

Built for **The Earth Prize 2027** following the complete specification and Command-Center UI blueprint in `AGRIDEV.pdf`.

## Features Built

1. **Command-Center UI (`#0F1E36` Deep Navy Sidebar + High-Contrast Blue/White Canvas)**
   - Fixed left sidebar with twin-leaf logo, **AGRIDEV** wordmark, active `#1D56D8` pill, 7 module views, and emerald-bordered motto card.
   - Top header bar with clickable **System Online / Offline Queue Active** toggle (`localStorage` action queue + auto-flush sync), unread notification bell popover, and **Role Switcher** (`Trader`, `Farmer`, `Buyer`, `Driver`, `Admin`).
   - Top 4 live KPI cards (**Active Listings**, **Waste Diverted**, **Rescue Tier**, **GHG Prevented**).

2. **Perishability Countdown & Dynamic "Rescue-Price" Exchange (`Listings`)**
   - Tracks `elapsedHours` vs `shelfLifeTotalHours` with a simulated **Advance Clock (+4h)** control.
   - Batches crossing **70% elapsed shelf life** automatically drop **-30%** into Rescue Tier.
   - **Export-Reject Local Rescue Split** toggle for Grade-A export batches.
   - Built-in **Web Speech API** (`window.speechSynthesis`) voice readout for low-literacy & hands-free traders.

3. **Multi-Modal Global Doorstep Tracker (`Dashboard` & `Shipments`)**
   - Offline `d3-geo` + `world-atlas` + `topojson-client` interactive vector map supporting zoom (`+`/`-`), recenter, and drag panning — **zero external map tiles or paid APIs**.
   - Routes:
     - **Road (`#AG-482`)**: Tamale → Kintampo → Techiman → Kumasi → Nkawkaw → Accra → East Legon (`GM-045-8921`)
     - **Sea (`#AG-719`)**: Tema Port → Atlantic Reefer Lane → Rotterdam (`NL-3011-AA`)
     - **Air (`#AG-885`)**: Kotoka International Airport (ACC) → London Heathrow (`SW1A-2AA`)
   - Floating turn-by-turn telemetry card, `Advance (+2h)`, `Live Auto-Drive`, **Mid-Route Rescue Divert**, shelf-life vs ETA guardrail banner, and 5-step horizontal progress stepper.
   - **Doorstep Pin & Escrow Checkout** comparing Road/Sea/Air carbon intensity (`kg CO2e/t·km`), ETA, and cost.
   - **Driver USSD Waypoint Check-In Simulator** (`*713*shipment_id*waypoint_code#`, e.g. `*713*AG-482*NKW#`).

4. **Environmental Impact & Methane Offset Ledger (`Impact Ledger`)**
   - Crop-specific FAO factors calculating Food Diverted (`kg`), Methane/GHG Prevented (`kg CO2e`), Embodied Water Saved (`L`), and Trader Revenue Protected (`GHS`).
   - Real scannable **QR Code** (`qrcode.react`) **Verifiable Climate Receipt** with `.txt` download.
   - One-click **Export CSV** and **Export JSON** for your Earth Prize Day 5 Blueprint Evidence Pack.

5. **Circular "Grade-C" Diversion & Credit Loop (`Circular Credits`)**
   - One-tap **Divert to BSF / Compost** awarding `+50 pts` per verified drop.
   - Credit wallet redemption for ventilated plastic crates, solar cooling passes, and compost fertilizer.
   - **North–South Return Backhaul Pooling** (`Accra -> Tamale`) for empty ventilated crates.

6. **Cooperative Harvest Pooling (`Cooperative Pools`)**
   - Virtual truckload manifests (`14/20 crates`) and **2 km / 15-min Neighborhood Milk-Run** bundles.

7. **Regional Market Glut Heatmap (`Market Heatmap`)**
   - Interactive Ghana glut map across Madina, Agbogbloshie, Makola, Kaneshie, Kumasi Central, Techiman, Tamale, Cape Coast, and Tema with voice readout and redistribution recommendations.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The app works **100% locally with zero paid APIs** using seeded data + `localStorage` persistence.

## Current implementation boundary

The demo UI persists normal user state in browser storage. Supabase is wired for the realtime communication channel and the protected admin console, while the normal user-state migration is still a separate deployment step. Passwords created after the security update are stored as browser-side SHA-256 hashes; production accounts should use Supabase Auth before public launch.

## Optional Supabase PostgreSQL Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL Editor.
3. Copy `.env.local.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
