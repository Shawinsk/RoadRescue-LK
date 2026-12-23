# RoadRescue LK • React edition

This standalone Stage 01 project implements the five public and eight admin routes in UI_STRUCTURE.md. It has its own new SQLite database. Do not copy the old demo database here. Both editions can run side by side.

## Run the supplied build

1. Extract the full ZIP and open RoadRescue-LK. Use Node.js 24 or newer.
2. Double-click start.cmd or run npm start. No package download is needed to run this build.
3. Open http://127.0.0.1:3200 and leave the terminal open. Use the password in that terminal for Admin. Keep the password off screen when presenting.
4. Use fictitious data. The six garages, their initial ratings and verification records are samples. No actual service is dispatched. Stop with Ctrl+C.

## Change the React app

Run npm install once with npm registry access. Run npm run build after edits. For automatic rebuilds, run npm run dev in a second terminal alongside npm start and refresh the browser after each rebuild. Vite outputs frontend/dist, served by Node on the same port as the API. Use React 18.3.1 and Vite 6.4.5 to reproduce this build. No installed package directory, private database or operator password is included in the ZIP.

| File | What to change |
| --- | --- |
| frontend/src/main.jsx | Browser navigation, session and login |
| frontend/src/Customer.jsx | Finder, details, guest booking, lookup, tracking and onboarding |
| frontend/src/Map.jsx | Pin placement, Web Mercator positions and tile fallback |
| frontend/src/Admin.jsx | Overview, verification, dispatch, ledger, report, settings and audit |
| frontend/src/shared.jsx | Reusable fields, dialogs, links, API and data hooks |
| frontend/src/app.css | Navy and orange palette, responsive styles |
| server.js and schema.sql | Node HTTP JSON routes, business rules and SQLite tables |

## Five-minute walkthrough

1. Start at /. Set Kurunegala manually. Choose Battery. Compare Nearest and Best match. Search scores use 60% proximity and 40% adjusted review rating. Point to the same numbered provider on the map and in the list.
2. Open /providers/:id using Book online. Submit a sample request. Save its private /track/:token URL. The tracker checks the server every ten seconds. /track can also find it with the reference and the same phone number.
3. Open /register-provider and submit a fictitious garage. Sign in at /admin/login. In /admin/providers find Pending, review the map and contact evidence, then select Approved, enter a verification record such as “Call: demo check completed” and activate. A public submission alone cannot activate a garage.
4. In /admin/bookings open Manage. Record manual contact, confirm an agreed price of LKR 2,500, dispatch and complete. At the default 10% the preview is LKR 250 in commission and LKR 2,250 net. Check /admin/commissions for the receipt workflow. Return to the customer tab and submit one rating.
5. Export /admin/reports for today's booking dates. Review /admin/audit-logs and /admin/settings. Explain that settings affect future confirmations. Booking dates use Sri Lanka time. Settlements use the same creation-date filter. A waiver is recorded separately from the earned amount.

## Provider setup and commissions

- Under Admin > Providers, choose Edit phone or Add provider. Enter a Sri Lankan number. Enable customer calls and WhatsApp only for numbers approved for publication. Record the BR or call check, approve the provider and mark it active. Dispatch staff can reach the provider even when public calls are off.
- Paste a Google Maps coordinate pair into Latitude or enter both coordinates manually. Preview pin sends the coordinates to Google Maps on demand. Check the pin against the workshop before approving.
- Registration and admin editing accept an optional PDF, JPEG or PNG up to 2 MB. The local database stores the certificate. Admins can download it under Review. File signature checks do not scan for malware. Use test documents here.
- Confirmation fixes the rate and creates a Due amount. Cancellation clears it. Completion moves the amount into earned commission and permits collection or waiver. Existing open bookings are backfilled at startup.
- After cloning, run npm ci and npm run build before starting. Generated builds and local data are excluded from Git.

## Video hero edition

The home screen uses the supplied 10-second 1080p MP4. Its H.264 picture stream is unchanged. The web copy has no audio. The local server supports byte ranges for video playback. Restart the server after upgrading. The video autoplays muted and loops without visible controls. Reduced motion displays the poster. The first frame is the offline fallback poster.

Edit frontend/src/RescueMotion.jsx and motion.css. The source and prebuilt server each include recovery.mp4 so the extracted app works without installing dependencies. Run python motion_test.py with Chrome and Playwright to test playback. The older 3D model is archived in the previous edition.

## Design and motion

[Editable Figma file](https://www.figma.com/design/AhU9KuQN9lauE8qDCfaHa7) in THE SK’s team includes the desktop finder, mobile finder, admin overview and UI kit. These are design references. All interactive flows run in the React app.

The new graphite and amber interface lives in frontend/src/rescue.css. Icon.jsx contains service and dispatch icons. motion.json uses the direction and distance defaults from the local HyperFrames staggered-fade-up registry entry. Browser Web Animations and CSS implement the live transitions with a reduced-motion fallback. The CLI could not reach npm, so this package has no HyperFrames video render or runtime dependency.

## Local reference files and limits

The figma folder contains customer, mobile and admin SVG references with distinct shapes, text and groups derived from the rendered sample views. Import the SVGs into a blank Figma design. Compare with the PNGs in screens. These are approximations. Font substitution, image clipping and text positioning can differ. They are not native Figma components or a published file. The poster comes from the supplied video and the application uses a local WebP copy. Inter uses a system fallback where unavailable.

The Markdown is the design brief. Related files listed there remain in the original workspace. The implementation uses a small React map with OpenStreetMap tiles instead of Leaflet. On the map click to recenter the breakdown pin. Use + and − to change scale. The blue point is the customer. Orange numbers open ranked garages. Streets require internet and requests expose the viewed area to the tile service. Without tiles the grid shows approximate relative positions only. Google Maps and WhatsApp links require external apps or connectivity. The app uses manual call and BR checks. There is no automatic registry lookup, SMS, payment processing or provider dashboard.

The report contains booking counts per day, totals and CSV detail. A separate provider leaderboard and daily revenue series remain future work. The audit log records application, provider, booking, settings, category and settlement actions under one demo administrator.

## Verification and deployment boundary

- npm test runs isolated API tests.
- Optional browser suite requires Python with Playwright and installed Chrome. Run python browser_test.py from this directory. It uses temporary data, emulates GPS and unavailable tiles, checks six viewport widths and regenerates the sample SVG and PNG files. This does not test live phone calls, real GPS hardware, external street tiles or import inside Figma.
- This classroom server binds to loopback. It uses a plaintext local operator password in data/operator.txt and guest links without expiry. Code plus phone lookup is for demonstration only. Keep data/ private. Before hosting, add verified ownership checks, expiring recovery links, managed authentication, server-side staff permissions, HTTPS, stronger abuse controls, private data retention rules and backups.
