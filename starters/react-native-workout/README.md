# React Native (Expo) workout starter

Same screens as the [Next.js starter](../nextjs-workout): exercise list with search and body part chips, a detail screen with the GIF, and a workout with a work/rest timer. Expo SDK 58, TypeScript, no navigation library.

**A key must not ship in an app.** Anything inside an app bundle can be extracted. So the app calls a small Node proxy (`proxy/server.mjs`, 22 lines) that you host, and the proxy adds the API key. The proxy only forwards the few read endpoints the app uses; `/v1/me` and the rest are not exposed.

## Run in 2 minutes

Terminal 1, the proxy (needs Node 18+):

```bash
cd starters/react-native-workout
FITEXERCISEDB_API_KEY=fed_live_... node proxy/server.mjs     # http://localhost:8787
```

Terminal 2, the app:

```bash
npm install
EXPO_PUBLIC_PROXY_URL=http://localhost:8787 npx expo start
```

Press `i` (iOS simulator), `a` (Android emulator) or scan the QR code with Expo Go. Start the 7-day Starter trial (card required) at https://fitexercisedb.com/en/pricing; or try the keyless demo first at https://fitexercisedb.com/en/docs#try-it. See `.env.example`.

Which proxy address to use: iOS simulator `http://localhost:8787`; Android emulator `http://10.0.2.2:8787`; a real phone `http://<your computer's LAN IP>:8787`.

## Before you ship

- Host the proxy (any Node host) behind HTTPS and set `EXPO_PUBLIC_PROXY_URL` to it. `EXPO_PUBLIC_` values are in the bundle: only the proxy address belongs there, never the key.
- Add rate limiting and your own auth to the proxy (for example per-user or per-device) so strangers cannot spend your daily limit. Daily limits: Starter 500, Pro 2,000, Scale unlimited.
- Starter and Pro GIFs carry a small fitexercisedb.com mark; Scale gets clean files. The proxy sends `Cache-Control: max-age=3600`. The terms allow caching for up to 24 hours and no permanent storage, so this app keeps its workout in memory only: https://fitexercisedb.com/en/license
- Change `bundleIdentifier` and `package` in `app.json`.

## Check

```bash
npm run typecheck
```
