# SmartShuttle – Phase 8.2/8.3

This is the web-only dashboard for the CPC357 Smart Campus Shuttle Stop & Shelter prototype.
It works with the previous Phase 7.4 firmware (FirebaseClient 2.2.15) without firmware or wiring changes.

## Setup

1. Extract the ZIP to a new folder. Keep your previous dashboard as a backup.
2. Open this folder in Visual Studio Code.
3. Copy your **working Firebase web configuration object** from your old js/firebase-config.js into the new file. The module exports must remain intact. Do not paste any password into JS.
4. Keep Firebase Authentication Email/Password enabled and use your existing admin account.
5. Confirm Realtime Database rules allow the device UID to read/write and the admin UID to read. The included database.rules.example.json is a reference only: replace BOTH placeholder UIDs before publishing, and do not overwrite working rules unnecessarily. The timestamp indexes support the history and event queries.
6. Keep the Maker Feather connected and running the Phase 7.4 firmware. Verify live, history, and events nodes in the console.
7. Right-click index.html in VS Code and choose Open with Live Server.
8. Sign in with the existing read-only admin account.

No Node.js, npm, or bundler is required for local development. Internet access is required for the Firebase SDK (11.10.0), Chart.js (4.4.9) and cloud database. The application is not deployed by this package.

## Pages
- index.html: login; session-based authentication.
- dashboard.html: live readings, capacity bar, LED display, device status with Firebase clock offset, recent events, expandable raw JSON.
- analytics.html: time-range filtering, occupancy/temperature/humidity trends, statistics, and CSV export.
- events.html: newest-first grouped status events, category filtering and CSV export.

Data sources:
- shelters/shelter_01/live
- shelters/shelter_01/history (up to 3,000 recent snapshots)
- shelters/shelter_01/events (up to 250 records; overview shows 5 recent events)

Device online means last successful upload is no older than 15 seconds and browser is connected to Firebase. Last readings can be stale. Unknown or invalid measurements are not converted to zero. History statistics are sample averages/peaks, not exact individual wait times. Exit/entry totals since boot reset on board restart. Events are sampled by firmware and may miss or combine changes; timestamps indicate cloud receipt. Temperature/humidity charts respect dhtValid. Distance is an object reading, not verified vehicle identification.

## Test
- Sign in, confirm all live fields and timestamps show actual readings.
- Trigger IR1→IR2 and IR2→IR1 one at a time; verify count and LEDs.
- Trigger PIR, ultrasonic distance and rain sensor, then check overview.
- Wait for history uploads (normally 30 seconds), check three charts and CSV.
- Trigger a status change, check event history/filter/CSV.
- Temporarily turn off ESP32 Wi-Fi while keeping power on. Expect stale indication after ~15 seconds. Reconnect and verify updates.
- Sign out and confirm protected pages redirect to sign-in.
- Do not publish actual device/admin passwords, Wi-Fi credentials or service account keys.
- Never make Firebase rules public to fix permissions.

## Deployment
Firebase Hosting can be configured after local tests pass. The project currently assumes one shelter. See https://firebase.google.com/docs/hosting/quickstart for deployment.

The browser application has read-only database operations by design. Security rules enforce access; the UI alone does not. The previous device firmware used temporary disabled TLS verification, which should be corrected before real deployment.
