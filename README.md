<div align="center">

<!-- Animated Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f1715,50:151918,100:254f49&height=220&section=header&text=RoadRescue%20LK&fontSize=58&fontColor=ffca32&fontAlignY=38&desc=Emergency%20Roadside%20Assistance%20%26%20Verified%20Dispatch&descSize=18&descColor=f6f7f4&descAlignY=60&animation=fadeIn" alt="RoadRescue LK Banner" width="100%" />

<!-- Theme-Aware Animated Typing Subtitle -->
<a href="#overview">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=19&duration=2800&pause=1100&color=FFCA32&center=true&vCenter=true&width=760&height=40&lines=Location-Aware+Roadside+Assistance+for+Sri+Lanka;Smart+Ranking+%E2%80%A2+60%25+Proximity+%2B+40%25+Rating;Live+10s+Guest+Tracking+%26+BR+Verification;Rate-Locked+Commission+Dispatch+%26+CSV+Reports" />
    <img src="https://readme-typing-svg.demolab.com?font=Inter&weight=600&size=19&duration=2800&pause=1100&color=151918&center=true&vCenter=true&width=760&height=40&lines=Location-Aware+Roadside+Assistance+for+Sri+Lanka;Smart+Ranking+%E2%80%A2+60%25+Proximity+%2B+40%25+Rating;Live+10s+Guest+Tracking+%26+BR+Verification;Rate-Locked+Commission+Dispatch+%26+CSV+Reports" alt="Animated project highlights" />
  </picture>
</a>

<br /><br />

<!-- Status & Tech Badges -->
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-151918?style=for-the-badge&logo=node.js&logoColor=4ade80)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18.3.1-151918?style=for-the-badge&logo=react&logoColor=61dafb)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.4.5-151918?style=for-the-badge&logo=vite&logoColor=ffca32)](https://vite.dev/)
[![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-151918?style=for-the-badge&logo=sqlite&logoColor=ffca32)](https://nodejs.org/api/sqlite.html)
[![Tests](https://img.shields.io/badge/API%20Tests-7%20E2E%20Checks-16a34a?style=for-the-badge&logo=checkmarx&logoColor=white)](#verification--testing)
[![Figma](https://img.shields.io/badge/Figma-UI%20Reference-151918?style=for-the-badge&logo=figma&logoColor=ffca32)](https://www.figma.com/design/AhU9KuQN9lauE8qDCfaHa7)

<p>
  <a href="#quick-start">Quick Start</a> •
  <a href="#key-features">Features</a> •
  <a href="#dispatch--commission-workflow">Workflow</a> •
  <a href="#architecture">Architecture</a> •
  <a href="#routes">Routes</a> •
  <a href="#verification--testing">Testing</a>
</p>

</div>

---

## Overview

**RoadRescue LK** is a standalone **Stage 01** full-stack web application built for Sri Lankan drivers stranded on the road and the dispatch operators who coordinate verified garages.

Styled in a high-contrast **Graphite & Amber** palette for outdoor daylight and night readability, it combines a **mobile-first customer finder** with a **desktop-first admin back-office** — served together from a single Node.js 24 port backed by native `node:sqlite`.

> **Demo Boundary:** All seeded garages, ratings, and verification records are fictitious samples. No real vehicle is dispatched, and no live SMS or payment gateway is connected.

---

## Key Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Customer &amp; Public Experience</h3>
      <ul>
        <li><strong>Smart Garage Ranking</strong> — Compare <em>Nearest</em>, <em>Best match</em> (60% proximity + 40% adjusted rating), and <em>Top rated</em> within a configurable radius (default <code>25 km</code>, up to <code>100 km</code>).</li>
        <li><strong>Interactive Map Finder</strong> — Custom React Web Mercator map with OpenStreetMap tiles, click-to-recenter pin, zoom controls, and an automatic offline grid fallback.</li>
        <li><strong>No-Login Guest Booking</strong> — Submit requests across 6 default services: <em>Towing, Tyre repair, Battery, Mechanic, Fuel delivery,</em> and <em>Lockout</em>.</li>
        <li><strong>Live Tracking &amp; Lookup</strong> — Private <code>/track/:token</code> links auto-poll every <strong>10 seconds</strong>; customers can also look up jobs via reference code + phone number.</li>
        <li><strong>Verified One-Time Rating</strong> — Completed bookings unlock a single 1–5 star customer review tied to the booking record.</li>
        <li><strong>Self-Service Onboarding</strong> — Garages apply via <code>/register-provider</code> with optional BR certificate upload (PDF, JPG, or PNG up to 2 MB).</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Admin Dispatch Back-Office</h3>
      <ul>
        <li><strong>Verification Queue</strong> — Review pending garages, inspect Google Maps coordinate pins, check Sri Lankan contact numbers, download private BR documents, and record manual verification notes before activating.</li>
        <li><strong>Phone Publication Controls</strong> — Public call and WhatsApp buttons only appear for approved numbers; dispatch staff retain private contact access at all times.</li>
        <li><strong>Structured Dispatch Pipeline</strong> — Enforced state transitions with manual contact logging, agreed price capture, and full timestamped event history.</li>
        <li><strong>Commission Ledger</strong> — Confirming a job snapshots the active rate (default <code>10%</code>) and creates a <em>Due</em> balance; completion moves it to earned commission for receipt collection or waiver.</li>
        <li><strong>Reports &amp; CSV Export</strong> — Date-range filtering in Sri Lanka time with daily booking counts, financial totals, and CSV download.</li>
        <li><strong>Audit Trail &amp; Settings</strong> — Every admin action, category update, radius limit, and commission rate change is logged.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Dispatch & Commission Workflow

```mermaid
flowchart LR
    P["01 Pending\nGuest request"] --> C["02 Contacted\nCall logged"]
    C --> CF["03 Confirmed\nRate locked & Due"]
    CF --> D["04 Dispatched\nUnit en route"]
    D --> CP["05 Completed\nEarned + 1 Review"]

    P -.-> X["Cancelled\nClears due"]
    C -.-> X
    CF -.-> X

    style P fill:#2a200d,stroke:#d97706,color:#fef3c7
    style C fill:#1a1e36,stroke:#6366f1,color:#e0e7ff
    style CF fill:#132540,stroke:#2563eb,color:#dbeafe
    style D fill:#281938,stroke:#a855f7,color:#f3e8ff
    style CP fill:#102b1b,stroke:#16a34a,color:#dcfce7
    style X fill:#2e1416,stroke:#dc2626,color:#fee2e2
```

### Business Rules at a Glance

| Rule | Behavior |
| --- | --- |
| **Search Ranking Score** | `60 × (1 − km / radius) + 40 × adjustedRating` |
| **Commission Formula** | `Math.round((price × rateBasisPoints) / 10000)` — default `1000` bps (`10%`) |
| **Rate Snapshot** | Locked on **Confirmation** so future setting changes never alter past bookings |
| **Cancellation** | Allowed from `Pending`, `Contacted`, or `Confirmed`; clears any unpaid `Due` commission |
| **BR Document Check** | Optional PDF, JPG, or PNG (max **2 MB**), validated by magic-byte headers and stored in SQLite |
| **Activation Guard** | Public submissions stay inactive until an admin approves them with a verification record |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Browser (Single Origin)"]
        CU["Customer SPA\n5 public routes"]
        AD["Admin Back-Office\n8 protected routes"]
    end

    subgraph Server["Node.js 24 • 127.0.0.1:3200"]
        API["server.js\nnode:http JSON API\nStatic frontend/dist\nByte-range MP4 streaming"]
    end

    subgraph Data["Local Persistence"]
        DB[("SQLite\nnode:sqlite\ndata/road.sqlite")]
    end

    CU <--> API
    AD <--> API
    API <--> DB

    style CU fill:#1b2321,stroke:#ffca32,color:#ffffff
    style AD fill:#171f29,stroke:#60a5fa,color:#ffffff
    style API fill:#13221d,stroke:#ffca32,color:#ffdc80
    style DB fill:#112018,stroke:#4ade80,color:#bbf7d0
```

### Motion & Hero Experience

- **1080p Video Hero** — Plays a muted, looping 10-second `recovery.mp4` served with HTTP byte-range support for smooth playback.
- **Reduced Motion First** — Honors `prefers-reduced-motion: reduce` by swapping the hero video for the local `road.webp` fallback poster and disabling staggered route animations.
- **Live UI Transitions** — Uses browser Web Animations API and CSS transitions driven by `frontend/src/motion.json` (zero extra animation dependencies).

---

## Quick Start

### Prerequisites

- **Node.js 24+** (uses built-in `node:sqlite` and `node:http`)
- **Python + Playwright + Chrome** *(optional, for automated browser & motion tests)*

### 1. Run the Prebuilt App

If you downloaded the release/ZIP with `frontend/dist` already built:

```bash
# Windows shortcut: double-click start.cmd
npm start
```

### 2. Clone & Build from Source

```bash
git clone https://github.com/Shawinsk/RoadRescue-LK.git
cd RoadRescue-LK
npm ci
npm run build
npm start
```

### 3. Open in Browser

1. Visit **`http://127.0.0.1:3200`** and leave the terminal running.
2. Copy the generated **Admin password** printed in the terminal (stored locally in `data/operator.txt`).
3. Keep the password off screen during live demos. Stop the server anytime with `Ctrl + C`.

### Development Watch Mode

Run both commands in separate terminals to auto-rebuild `frontend/dist` on edit:

```bash
# Terminal 1 — Node API & static server
npm start

# Terminal 2 — Vite watch rebuild
npm run dev
```

---

## Routes

### Public Routes *(Mobile-First, No Login)*

| Route | Purpose |
| --- | --- |
| `/` | Emergency home hero, location finder, filters, ranking, and interactive map |
| `/providers/:id` | Garage profile, approved call/WhatsApp links, and quick guest booking |
| `/track` | Booking lookup by reference code and matching Sri Lankan phone number |
| `/track/:token` | Private live tracker (10-second polling) and post-completion star rating |
| `/register-provider` | Public garage onboarding application with optional BR certificate upload |

### Admin Routes *(Desktop-First, Session Protected)*

| Route | Purpose |
| --- | --- |
| `/admin/login` | Operator sign-in using the local terminal password |
| `/admin` | Overview dashboard and operational KPIs |
| `/admin/providers` | Verification queue, map pin review, phone visibility, BR download, CRUD |
| `/admin/bookings` | Dispatch console, manual contact log, price confirmation, state pipeline |
| `/admin/commissions` | Earned/due commission ledger, receipt capture, and waiver workflow |
| `/admin/reports` | Sri Lanka date-range summaries and CSV export |
| `/admin/settings` | Service categories, search radius limits, and default commission rate |
| `/admin/audit-logs` | Timestamped activity trail across providers, bookings, and settings |

---

## Five-Minute Demo Walkthrough

<details>
<summary><strong>Expand guided presentation script</strong></summary>
<br />

1. **Find & Rank (`/`)** — Set **Kurunegala** manually, filter by **Battery**, and toggle between *Nearest* and *Best match* (`60%` proximity + `40%` adjusted rating). Point out matching numbered pins between the map and the ranked list.
2. **Book & Track (`/providers/:id` → `/track/:token`)** — Submit a sample request via *Book online*. Keep the private `/track/:token` URL open (auto-refreshes every 10s). You can also reopen it from `/track` using the reference code + phone number.
3. **Onboard & Verify (`/register-provider` → `/admin/providers`)** — Submit a fictitious garage. Sign in at `/admin/login`, open *Pending*, verify the map pin and contact evidence, select **Approved**, add a note (e.g., `"Call: demo check completed"`), and activate.
4. **Dispatch & Settle (`/admin/bookings` → `/admin/commissions`)** — Open *Manage*, log manual contact, confirm an agreed price of **LKR 2,500** (at `10%`, preview shows **LKR 250** commission and **LKR 2,250** net), dispatch, and complete. Record a receipt in `/admin/commissions`, then return to the customer tab to submit one rating.
5. **Report & Audit (`/admin/reports`, `/admin/audit-logs`, `/admin/settings`)** — Export today's CSV report (Sri Lanka time), walk through the audit trail, and note that setting changes only apply to **future** confirmations.

</details>

## Project Structure

<details>
<summary><strong>Expand source file map</strong></summary>
<br />

```text
RoadRescue-LK/
├── server.js                  # Node.js 24 HTTP JSON API, business rules, SQLite queries, byte-range MP4
├── schema.sql                 # SQLite tables: settings, providers, bookings, events, reviews, audit, categories, certificates
├── test.js                    # Isolated end-to-end API test suite (in-memory SQLite)
├── browser_test.py            # Optional Playwright + Chrome responsive & offline-tile test suite
├── motion_test.py             # Optional Playwright hero video playback verification
├── start.cmd                  # Windows one-click server launcher
├── UI_STRUCTURE.md            # Complete UI sitemap, wireframes, and design system specification
└── frontend/
    ├── index.html
    ├── public/
    │   ├── recovery.mp4       # 10-second 1080p muted hero background video
    │   ├── road.webp          # Offline/reduced-motion poster frame
    │   └── rescue.svg         # Brand emblem
    └── src/
        ├── main.jsx           # Client routing, auth session, toast notices, Web Animations transitions
        ├── Customer.jsx       # Home finder, provider details, guest booking, tracking & onboarding
        ├── Admin.jsx          # Overview, verification, dispatch, commissions, reports, settings, audit
        ├── Map.jsx            # Web Mercator pin map with OpenStreetMap tiles & grid fallback
        ├── RescueMotion.jsx   # Hero video player with reduced-motion fallback
        ├── Effects.jsx        # Launch intro, route progress bar, step tracker, star picker, match bars
        ├── Icon.jsx           # Custom service and dispatch SVG icons
        ├── shared.jsx         # Shared form controls, dialogs, links, API wrapper & polling hooks
        ├── app.css            # Base layout and responsive rules
        ├── rescue.css         # Graphite & Amber production theme
        ├── customer.css       # Customer-facing screen styles
        ├── motion.css         # Transition and video hero styling
        └── motion.json        # Staggered fade-up direction, distance, and timing config
```

</details>

---

## Verification & Testing

Run the isolated API test suite (uses an in-memory SQLite database via `RR_TEST=1`):

```bash
npm test
```

Covers **7 end-to-end test checks**:
- Admin authentication protection & session login
- Provider phone publication & withdrawal controls
- Verification status, map validation, activation & filtering
- Private BR certificate upload validation (magic-byte check) & retention across edits
- Guest booking tracking & invalid status transition rejection
- Single verified customer rating enforcement
- Rate snapshot locking, cancellation clearing & date-range filtering

Optional browser suites (require Python, Playwright, and local Chrome):

```bash
python browser_test.py   # Emulates GPS & offline tiles across 6 viewport widths
python motion_test.py    # Verifies muted looping video playback & reduced-motion fallback
```

---

## Security & Production Boundary

This Stage 01 build intentionally binds to `127.0.0.1` for local classroom/demo use:

- Uses a plaintext local operator password in `data/operator.txt` and non-expiring guest tracking tokens.
- File-header magic-byte checks validate certificate format (PDF/JPG/PNG) but do **not** scan for malware — use test documents only.
- Keep `data/` private and out of Git (already excluded in `.gitignore`).
- Before public deployment, add managed authentication, server-side RBAC, expiring guest recovery links, verified ownership checks, HTTPS, rate limiting, malware scanning for uploads, data retention policies, and automated backups.

## Design Reference

- **Editable Figma Design:** [RoadRescue LK Figma File](https://www.figma.com/design/AhU9KuQN9lauE8qDCfaHa7) *(desktop finder, mobile finder, admin overview, and UI kit)*
- **UI Blueprint:** See [UI_STRUCTURE.md](UI_STRUCTURE.md) for full wireframes, Mermaid sitemaps, and status badge tokens.
- **License Notices:** Third-party React, React DOM, Scheduler, and Three.js license texts live in `licenses/`.

<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:254f49,50:151918,100:0f1715&height=110&section=footer" alt="" width="100%" />
  <sub>Built with precision for Sri Lankan roadside rescue workflows — <strong>RoadRescue LK</strong></sub>
</div>
