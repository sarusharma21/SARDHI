# SARDHI V1

A local-first walking tracker prototype.

## Included
- Phone GPS tracking using the browser Geolocation API
- Distance calculation from GPS points (Haversine formula)
- Estimated steps from user-entered step length
- Duration and average pace
- Local walking history using IndexedDB
- JSON export and local history deletion
- Basic PWA manifest and service-worker shell cache

## Run locally
GPS is restricted to secure contexts. Use HTTPS hosting or a local development server.

For example, with Python installed:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` on the same computer. For phone testing, deploy to an HTTPS host or use an HTTPS development tunnel.

## Important limitations
- Keep the page open during a walk. Mobile browsers may pause GPS when the screen locks or the app is backgrounded.
- Offline GPS availability depends on the phone's location services. Map tiles are not included in this version.
- Step count is an estimate: distance divided by the entered step length.
- Location points are kept in memory during the session and are not saved in history by this prototype; only summary stats are saved.
- No account or cloud sync is implemented. "Optional account" is a future feature, not enabled in V1.
- Google Maps is not connected. Add it only after configuring and restricting a Google Maps API key.
- This is a prototype; test GPS accuracy and battery use before relying on it.

## Privacy
Walk summaries are stored in this browser on this device. Clearing browser site data can erase them. Export your history regularly if you want a backup.
