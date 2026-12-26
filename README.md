# Focus Timer

Run a focus interval, switch to a short or long break and adjust the look and sound of a work session.

**React · TypeScript · Tailwind CSS**

## How it works

The timer counts down in the client and tracks completed focus sessions. It loads wallpaper, volume and duration preferences through `/api/config` and `/api/settings`.

## Run locally

Use Node.js 22. For configuration and saved settings, start the companion Focus Timer API on port 5000. The React development server proxies `/api` to that port.

```powershell
npm ci
npm start
```

## What to check

With the API stopped, open the page and switch from Focus to Short Break. The controls should remain available. With the API running, change a setting and reload to check persistence during that server session.

## Verification

Run from the project root.

```powershell
npm test -- --watchAll=false --runInBand
npm run build
```

## Storage and limits

Preferences use an HTTP-only session cookie on the same origin. The API keeps the last 1,000 updated sessions in memory. Restarting it clears preferences. Durations range from 1 to 180 whole minutes. Use synthetic settings for local testing.

## Local checks

Run the companion API on port 5000 before npm start. Wallpapers use CSS gradients. Choose your own local audio file each session. Its contents and path are never sent to the settings API.
