# RoadRescue LK — UI Structure, Sitemap & Wireframes
## Complete Interface Blueprint for Customer Side & Admin Back-Office

> **Document Purpose:** Defines the complete **UI/UX hierarchy, route map, page wireframes, reusable component tree, design tokens, and responsive behavior** for **RoadRescue LK** (aligned 100% with [PROJECT_DOCUMENT.md](./PROJECT_DOCUMENT.md)).

---

## 1. Visual Sitemap & Navigation Flow

```mermaid
flowchart TD
    subgraph Public["Customer & Public Side (Mobile-First, No Login)"]
        H["/ (Emergency Home & Finder)"]
        PD["/providers/:id (Detail & Quick Book)"]
        TR["/track/:token (Confirmation, Live Status & Rating)"]
        TL["/track (Lookup by Booking Code + Phone)"]
        PR["/register-provider (Provider Onboarding Form)"]
        H --> PD
        PD --> TR
        H --> TL
        TL --> TR
        H --> PR
    end

    subgraph Admin["Admin Back-Office (Desktop-First, JWT Auth)"]
        AL["/admin/login"]
        AD["/admin (Overview Dashboard)"]
        AP["/admin/providers (Verification Queue & CRUD)"]
        AB["/admin/bookings (Dispatch & Status Pipeline)"]
        AC["/admin/commissions (Commission Ledger)"]
        AR["/admin/reports (Date-Range Report & CSV)"]
        AS["/admin/settings (Categories & Global Settings)"]
        AA["/admin/audit-logs (Activity Audit Trail)"]
        AL --> AD
        AD --> AP
        AD --> AB
        AD --> AC
        AD --> AR
        AD --> AS
        AD --> AA
    end
```

---

## 2. Design System Foundations (Outdoor & Emergency Ready)

Stranded drivers open this app **outdoors in sunlight or at night on a phone**. The UI must feel calm, trustworthy, high-contrast, and tap-friendly.

### 2.1 Color Palette
| Role | Hex | Usage |
| :--- | :---: | :--- |
| **Primary Dark (Trust Navy/Slate)** | `#0F172A` | Headers, Admin sidebar, primary text, map controls |
| **Primary Action (Rescue Amber/Orange)** | `#EA580C` | Main CTAs (*"Find Nearest Help"*, *"Book Online"*) |
| **Action Hover** | `#C2410C` | Button hover / active state |
| **Success / Verified** | `#16A34A` | Verified provider badge, `COMPLETED`, `COLLECTED`, `ACTIVE` |
| **Warning / Pending** | `#D97706` | `PENDING`, `CONTACTED`, `UNPAID`, GPS fallback alert |
| **Danger / Urgent** | `#DC2626` | `CANCELLED`, `REJECTED`, `SUSPENDED`, validation errors |
| **Info / In Progress** | `#2563EB` | `CONFIRMED`, `IN_PROGRESS`, map links |
| **Page Background (Customer)** | `#F8FAFC` | Soft light slate background for daylight readability |
| **Card Surface** | `#FFFFFF` | Cards, drawers, modals with `1px solid #E2E8F0` border |
| **Muted Text** | `#64748B` | Secondary labels, distances, timestamps |

### 2.2 Typography & Tap Targets
- **Font:** `Inter` (clean sans-serif; optional `Noto Sans Sinhala` fallback if bilingual EN/SI toggle is added).
- **Numbers:** `tabular-nums` for prices (`LKR 2,000.00`), distances (`2.4 km`), ratings (`4.8`), and KPIs.
- **Emergency Tap Targets:** Minimum `44px–48px` height on mobile buttons (*Find Help*, *Call Now*, *Book*).

### 2.3 Consistent Status Badges
| Domain | Status | Badge Color |
| :--- | :--- | :--- |
| **Booking** | `PENDING` | Amber |
| | `CONTACTED` | Sky/Indigo |
| | `CONFIRMED` | Blue |
| | `IN_PROGRESS` | Purple |
| | `COMPLETED` | Green |
| | `CANCELLED` | Red |
| **Provider Verification** | `PENDING` | Amber |
| | `APPROVED` | Green |
| | `REJECTED` | Red |
| | `SUSPENDED` | Dark Slate/Red |
| **Commission** | `UNPAID` | Amber |
| | `COLLECTED` | Green |
| | `WAIVED` | Gray |

---

## 3. Customer Side Layouts & Wireframes (Mobile-First)

### 3.1 Top Navigation Bar (`CustomerLayout`)
- Compact sticky header (`60px` height):
  - **Left:** `RoadRescue LK` logo + icon
  - **Right:** `Track Booking` link | `Join as Provider` button (desktop) / Hamburger menu (mobile)

---

### 3.2 Page: Emergency Home & Finder (`/`)

#### Mobile Layout (`360px – 767px`) — Default Design Priority
```text
+--------------------------------------+
| [Logo] RoadRescue LK    [Track] [=]  |
+--------------------------------------+
| Stranded on the road?                |
| Get verified nearby help — no login. |
|                                      |
| [ (GPS) Find Nearest Help Now ]      |
|   or  [Pick Location on Map / Town]  |
+--------------------------------------+
| [All] [Towing] [Tyre] [Battery] ...> |  <-- horizontal scroll pills
+--------------------------------------+
| Sort: [Best Match v]  Radius:[25km v]|
| View: (List) | (Map)                 |  <-- toggle on mobile
+--------------------------------------+
| +----------------------------------+ |
| | Kottawa Quick Rescue  [Verified] | |
| | 4.8 * (24)   •   2.1 km away     | |
| | [Tyre] [Battery] [Towing]        | |
| | [ Call ]  [ Maps ]  [ Book Now ] | |
| +----------------------------------+ |
| +----------------------------------+ |
| | Maharagama Auto Help  [Verified] | |
| | 4.6 * (18)   •   3.4 km away     | |
| | [Engine] [Towing]                | |
| | [ Call ]  [ Maps ]  [ Book Now ] | |
| +----------------------------------+ |
+--------------------------------------+
```

#### Desktop Layout (`>= 1024px`) — Split List + Interactive Map
```text
+------------------------------------------------------------------------------+
| [Logo] RoadRescue LK               [Track Booking]   [Become a Provider]     |
+------------------------------------------------------------------------------+
|  Location: [ Kottawa, Colombo (GPS) | Change ]   [Find Help]                 |
|  Categories: [All] [Towing] [Tyre] [Battery] [Engine] [Fuel] [Lockout]       |
|  Sort: [Best Match | Nearest | Top Rated]        Radius: [25 km v]           |
+--------------------------------------+---------------------------------------+
|  RANKED PROVIDERS (12 found)         |                                       |
|  +--------------------------------+  |                                       |
|  | #1 Kottawa Quick Rescue [Ver.] |  |         [Interactive Leaflet Map]     |
|  | Match 93 | 4.8* (24) | 2.1 km  |  |                                       |
|  | [Call] [Google Maps] [Book]    |  |         (o) You (Blue pulsing pin)    |
|  +--------------------------------+  |         [1] Provider #1 (Amber pin)   |
|  +--------------------------------+  |         [2] Provider #2               |
|  | #2 Maharagama Auto Help [Ver.] |  |         [3] Provider #3               |
|  | Match 87 | 4.6* (18) | 3.4 km  |  |                                       |
|  | [Call] [Google Maps] [Book]    |  |   [Popup card on marker click]        |
|  +--------------------------------+  |                                       |
+--------------------------------------+---------------------------------------+
```

**Important UI States on `/`:**
- **GPS Denied Banner:** Calm amber banner: *"Location access blocked. Drop a pin on the map or pick your nearest town."* (with quick town chips: Colombo, Kottawa, Maharagama, Nugegoda, Dehiwala, Kandy, Galle).
- **Empty State (0 providers in radius):** *"No verified providers within 25 km"* + one-click button **`Expand to 50 km`**.
- **Loading State:** Shimmer skeleton cards while fetching `/api/v1/providers/nearby`.

---

### 3.3 Page: Provider Detail & Quick Booking (`/providers/:id`)
```text
+------------------------------------------------------------------------------+
| <- Back to Results                                                           |
+--------------------------------------+---------------------------------------+
| PROVIDER PROFILE                     | QUICK GUEST BOOKING (No Login)        |
| Kottawa Quick Rescue   [Verified]    | ------------------------------------- |
| 4.8 * (24 reviews) • 2.1 km away     | Full Name *       [_______________]   |
| Open: 24/7  •  City: Kottawa         | Mobile (+94/07X)* [_______________]   |
| Services: [Tyre] [Battery] [Towing]  | Vehicle Type *    [Car v]             |
|                                      | Plate (optional)  [WP CAB-____]       |
| [ Mini Leaflet Map Pin ]             | Service Needed *  [Tyre Repair v]     |
| [ Open in Google Maps ]              | Location Pin      [Confirmed on map]  |
| [ Call Now ]   [ WhatsApp ]          | Landmark Note     [Near highway ...]  |
|                                      | Issue Description [_______________]   |
| CUSTOMER REVIEWS (24)                |                                       |
| * * * * *  "Fast 15 min rescue!"     | [ Confirm Breakdown Request ]         |
| * * * *    "Fair price, polite."     | Note: Admin confirms via quick call.  |
+--------------------------------------+---------------------------------------+
```
*On mobile: Provider header + sticky bottom bar (`Call` | `Book`), booking form stacks cleanly above reviews.*

---

### 3.4 Page: Booking Confirmation & Live Tracker (`/track/:token`)
```text
+------------------------------------------------------------------+
|  [OK] Request Received!   Booking Code: RR-2026-0042             |
|  Save/bookmark this link to check status & rate your service.    |
|  [ Copy Tracking Link ]                                          |
+------------------------------------------------------------------+
|  LIVE STATUS STEPPER                                             |
|  (✓) Pending -> (•) Contacted -> ( ) Confirmed -> ( ) In Progress|
|                                                -> ( ) Completed  |
|  Status note: "Our team is calling the provider to confirm."     |
+------------------------------------------------------------------+
|  ASSIGNED PROVIDER                  |  YOUR BREAKDOWN SUMMARY    |
|  Kottawa Quick Rescue  [Verified]   |  Vehicle: Car (CAB-4582)   |
|  [ Call Provider ] [ Google Maps ]  |  Service: Tyre Repair      |
|  [ WhatsApp ]                       |  Agreed Fee: LKR 2,000.00  |
+-------------------------------------+----------------------------+
|  RATE THIS SERVICE  (Shown ONLY when status == COMPLETED)        |
|  [ * ] [ * ] [ * ] [ * ] [ * ]   How was the service?            |
|  Comment: [__________________________________________________]   |
|  [ Submit Verified Review ]                                      |
+------------------------------------------------------------------+
```

---

### 3.5 Page: Public Provider Self-Registration (`/register-provider`)
Single-column clean card layout (max width `720px`) grouped into 4 numbered steps/sections:
1. **Business Info:** Business Name, Contact Name, Mobile (`+94`/`07X`), WhatsApp (checkbox *"same as mobile"*), City, Address.
2. **Services Offered:** Multi-select category checkboxes (*Towing, Tyre, Battery, Engine, Fuel, Lockout*).
3. **Mandatory Map Location:** Interactive **Map Pin Picker** (sets `latitude` / `longitude`) + **`Google Maps URL`** input (required, with helper hint *"Paste share link from Google Maps"*).
4. **Verification Details:** Radio choice:
   - `Registered Business (BR)` → BR Number input
   - `Small Roadside Garage (No BR)` → Alternative verification note (triggers Admin verification call)
- Submit notice: *"Your listing starts as Pending. Our Admin team will call to verify your details before going live."*

---

## 4. Admin Back-Office Layouts & Wireframes (Desktop-First)

### 4.1 Admin Shell (`AdminLayout`)
```text
+--------------------+---------------------------------------------------------+
| RoadRescue ADMIN   |  Page Title              [Notifications]  [Admin Name]  |
+--------------------+---------------------------------------------------------+
|  [*] Dashboard     |                                                         |
|  [ ] Providers (3) |                                                         |
|  [ ] Bookings  (5) |                 MAIN CONTENT AREA                       |
|  [ ] Commissions   |            (max-w-7xl, padding 24px)                    |
|  [ ] Reports       |                                                         |
|  [ ] Categories    |                                                         |
|  [ ] Settings      |                                                         |
|  [ ] Audit Logs    |                                                         |
| ------------------ |                                                         |
|  [<-] Logout       |                                                         |
+--------------------+---------------------------------------------------------+
```
*(Badge numbers `(3)` and `(5)` show live `PENDING` verification requests and `PENDING` bookings so dispatchers never miss urgent items! Sidebar collapses into a drawer on tablets/mobile.)*

---

### 4.2 Admin Overview Dashboard (`/admin`)
- **Top Row — 5 KPI Cards:**
  1. `Pending Bookings` (Amber highlight — clickable to `/admin/bookings?status=PENDING`)
  2. `Pending Approvals` (Amber highlight — clickable to `/admin/providers?verification=PENDING`)
  3. `Active Providers` (Green)
  4. `Completed This Month` (Blue)
  5. `Unpaid Commission (LKR)` (Slate/Amber)
- **Middle Row (2 Columns):**
  - *Left (60%):* Last 7 Days Bookings Bar Chart (simple Recharts/Chart.js bar chart)
  - *Right (40%):* Urgent Booking Queue (top 5 newest `PENDING` items with quick `"Open"` button)
- **Bottom Row:** Recent Admin Audit Activity (latest 5 entries).

---

### 4.3 Admin Providers Page (`/admin/providers`)
- **Top Bar:** Search input + City filter + **`+ Add Provider`** button + **`Copy Registration Link`** button *(handy for sharing `/register-provider` with garages via WhatsApp!)*
- **Status Tabs:** `Pending Verification (3)` | `Active (14)` | `Inactive (2)` | `Rejected / Suspended (1)`
- **Table Columns:** Business Name | City | Categories | Verification Badge | Rating | Active Toggle Switch | Actions (`Review` / `Edit` / `Map`)
- **Slide-Over Drawer — Anti-Fake Verification Review:**
```text
+------------------------------------------+
| Review: Colombo Tyre World     [PENDING] |
+------------------------------------------+
| Phone: +94771112233  [ Call to Verify ]  |
| Type:  BR Registered (PV 00123456)       |
| Map:   [ Open Google Maps Link ]         |
|        [ Mini Leaflet Pin Preview ]      |
|                                          |
| VERIFICATION CHECKLIST                   |
| [x] Phone answered & confirmed           |
| [x] Google Maps pin matches address      |
| [x] BR / alt proof verified              |
|                                          |
| Notes: [ Spoke with manager Ruwan... ]   |
|                                          |
| [ Reject ]        [ Approve & Activate ] |
+------------------------------------------+
```

---

### 4.4 Admin Bookings Dispatch (`/admin/bookings`)
- **Status Tabs:** `All` | `Pending (5)` | `Contacted` | `Confirmed` | `In Progress` | `Completed` | `Cancelled`
- **Filter Bar:** Search code/phone/name + Date range + Provider dropdown + Category dropdown
- **Table Columns:** Code | Created Time | Customer & Phone | Service & Vehicle | Assigned Provider | Agreed Fee | Commission | Status | Action (`Manage`)
- **Slide-Over Drawer — Dispatch & Commission Calc:**
```text
+------------------------------------------+
| Booking RR-2026-0042           [PENDING] |
+------------------------------------------+
| Customer: Kasun Perera  [ Call ]         |
| Vehicle:  Car • WP CAB-4582              |
| Pin:      [ Open Customer in Maps ]      |
| Note:     Near Kottawa Highway Entrance  |
|                                          |
| Provider: Kottawa Quick Rescue  [ Call ] |
|                                          |
| UPDATE STATUS                            |
| Next Status: [ CONFIRMED v ]             |
| Agreed Fee (LKR):   [ 2000.00 ]          |
| Commission (10%):   LKR 200.00  (auto)   |
| Provider Net:       LKR 1,800.00 (auto)  |
| Admin Notes: [ ETA 20 min, Sunil... ]    |
|                                          |
| [ Save Update ]      [ Cancel Booking ]  |
+------------------------------------------+
```

---

### 4.5 Admin Commission Ledger (`/admin/commissions`)
- **Top KPI Row:** `Total Commission Earned` | `Unpaid Balance` | `Collected This Month`
- **Filters:** `All / Unpaid / Collected / Waived` + Provider + Date range
- **Table Columns:** Booking Code | Provider | Completed Date | Gross Fee | Rate % | Commission | Status | Action (`Mark Collected`)
- **`Mark Collected` Modal:** Displays amount due + Payment Reference input (e.g., bank slip / cash receipt ID) + Confirm button.

---

### 4.6 Admin Date-Range Reports (`/admin/reports`)
```text
+----------------------------------------------------------------------+
| DATE-RANGE BOOKING REPORT                    [ Export CSV ]          |
+----------------------------------------------------------------------+
| From: [2026-12-01]  To: [2026-12-31]  Status: [All v]  Provider: [v] |
| [ Apply Filter ]                     (Timezone: Asia/Colombo +05:30) |
+----------------------------------------------------------------------+
| [ Total: 48 ]  [ Completed: 39 ]  [ Gross: LKR 124,500 ]             |
| [ Commission: LKR 12,450 ]        [ Avg Rating: 4.7 * ]              |
+----------------------------------------------------------------------+
|  [ Daily Bookings & Revenue Bar Chart ]                              |
+----------------------------------------------------------------------+
|  TOP PROVIDERS                                                       |
|  Provider                | Jobs | Gross LKR | Comm. LKR | Avg Rating |
|  Kottawa Quick Rescue    |  14  |   38,000  |   3,800   |    4.8 *   |
|  Colombo Tyre World      |  10  |   24,500  |   2,450   |    4.6 *   |
+----------------------------------------------------------------------+
```

---

### 4.7 Admin Settings & Audit Logs (`/admin/settings`, `/admin/audit-logs`)
- **Settings Page (2 Cards):**
  1. *Service Categories Manager* (list, add, rename, toggle active)
  2. *Global Defaults* (`Default Commission Rate %`, `Default Search Radius km`, `Max Search Radius km`)
- **Audit Logs Page:** Read-only paginated table (`Timestamp` | `Admin` | `Action Badge` | `Entity` | `Details JSON preview`).

---

## 5. React Component Tree (`frontend/src/`)

```text
src/
├── layouts/
│   ├── CustomerLayout.jsx        # Sticky emergency navbar + simple footer
│   └── AdminLayout.jsx           # Sidebar + live pending badges + topbar + Outlet
├── components/
│   ├── common/
│   │   ├── StatusBadge.jsx       # Unified color map for all statuses
│   │   ├── Button.jsx            # Primary/Secondary/Danger/Ghost variants
│   │   ├── Drawer.jsx            # Slide-over panel (provider/booking review)
│   │   ├── Modal.jsx             # Confirmations, Add Provider, Mark Collected
│   │   ├── EmptyState.jsx        # Friendly no-results + action button
│   │   ├── SkeletonCard.jsx      # Loading placeholders
│   │   ├── StarRating.jsx        # Read-only display + interactive input mode
│   │   └── Toast.jsx             # Success / error notifications
│   ├── maps/
│   │   ├── ProviderMap.jsx       # Leaflet map with customer & numbered pins
│   │   └── MapPinPicker.jsx      # Click/drag pin picker + town presets
│   ├── customer/
│   │   ├── LocationBanner.jsx    # GPS CTA + denied-permission fallback
│   │   ├── CategoryPills.jsx     # Scrollable category filter bar
│   │   ├── ProviderCard.jsx      # Distance, Bayesian match badge, Call/Map/Book
│   │   ├── BookingForm.jsx       # Validated SL phone + vehicle + notes form
│   │   └── StatusStepper.jsx     # 5-step horizontal/vertical booking tracker
│   └── admin/
│       ├── KpiCard.jsx
│       ├── VerificationDrawer.jsx
│       ├── BookingDispatchDrawer.jsx
│       ├── CollectCommissionModal.jsx
│       └── ReportChart.jsx
├── pages/
│   ├── customer/
│   │   ├── HomePage.jsx
│   │   ├── ProviderDetailPage.jsx
│   │   ├── TrackBookingPage.jsx
│   │   ├── TrackLookupPage.jsx
│   │   └── RegisterProviderPage.jsx
│   ├── admin/
│   │   ├── AdminLoginPage.jsx
│   │   ├── DashboardPage.jsx
│   │   ├── ProvidersPage.jsx
│   │   ├── BookingsPage.jsx
│   │   ├── CommissionsPage.jsx
│   │   ├── ReportsPage.jsx
│   │   ├── SettingsPage.jsx
│   │   └── AuditLogsPage.jsx
│   └── NotFoundPage.jsx
├── hooks/
│   ├── useGeolocation.js
│   └── useAuth.js
└── utils/
    ├── formatCurrency.js         # LKR 2,000.00
    ├── formatPhone.js            # +94 7X XXX XXXX validation & tel: link
    └── buildWhatsAppUrl.js       # Pre-filled breakdown message helper
```

---

## 6. Responsive Breakpoint Rules

| Screen | Customer Home (`/`) | Admin Panel (`/admin/*`) |
| :--- | :--- | :--- |
| **Mobile (`< 768px`)** | Single-column; `List / Map` toggle; sticky `Call | Book` bar on detail page | Hamburger sidebar drawer; horizontally scrollable data tables; full-width drawers |
| **Tablet (`768px – 1023px`)** | 2-column provider cards above/below map | Collapsible sidebar; 2-column KPI grid |
| **Desktop (`>= 1024px`)** | Split view (45% scrollable ranked list + 55% sticky map) | Fixed 240px sidebar; 5-column KPI row; right-side slide-over review drawers |

---

## 7. Quick UX Micro-Details That Impress Evaluators
- **Copy Registration Link button** inside Admin Providers page (lets Admin send `/register-provider` directly to a garage owner on WhatsApp).
- **One-click `"Open in Google Maps"`** button next to every Leaflet pin (satisfies Google Maps requirement with zero API billing!).
- **Live Commission Preview** inside the Booking Dispatch Drawer as Admin types the agreed fee (`LKR 2,000` → instantly previews `LKR 200` commission / `LKR 1,800` net).
- **Match Score Tooltip** explaining *why* #1 beat #2 (*"Ranked by 60% proximity + 40% verified rating"*).
- **Friendly Empty & Error States** instead of blank white screens or raw alerts.

---

## 8. Related Workspace Documents
- Full Technical Spec & API/DB Design: [PROJECT_DOCUMENT.md](./PROJECT_DOCUMENT.md)
- 3–4 Projects Portfolio Plan: [PROJECT_PORTFOLIO_PLAN.md](./PROJECT_PORTFOLIO_PLAN.md)
- 8 Similar Project Ideas Catalog: [SIMILAR_PROJECT_IDEAS.md](./SIMILAR_PROJECT_IDEAS.md)
