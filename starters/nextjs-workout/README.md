# Next.js workout starter

Browse exercises with filters, open one to see its GIF, add it to a workout and run the workout with a work/rest timer. Next.js App Router, TypeScript, no UI library.

**The API key never reaches the browser.** `lib/fed.ts` runs only in server components and route handlers. The GIF and the workout names come through `/api/gif/[id]` and `/api/exercise/[id]`, which add the key on the server. The browser keeps only exercise ids in `localStorage`.

## Run in 2 minutes

```bash
cd starters/nextjs-workout
cp .env.example .env.local      # then paste your key: FITEXERCISEDB_API_KEY=fed_live_...
npm install
npm run dev                     # http://localhost:3000
```

Start the 7-day Starter trial (card required) at https://fitexercisedb.com/en/pricing; or try the keyless demo first at https://fitexercisedb.com/en/docs#try-it. Without a key the pages show a setup notice and `npm run build` still works.

## What is where

| Path | What it does |
|---|---|
| `app/page.tsx` | Exercise list, search, body part and equipment filters, paging (24 per page) |
| `app/exercise/[id]/page.tsx` | Detail page with instructions and the GIF |
| `app/workout/page.tsx`, `components/WorkoutBuilder.tsx` | Reorder, set work/rest/rounds, run the timer |
| `app/api/gif/[id]/route.ts` | GIF proxy, cached 24 hours |
| `app/api/exercise/[id]/route.ts` | Name and muscle for one id |
| `lib/fed.ts` | The only file that talks to the API |

## Notes

- Starter and Pro GIFs carry a small fitexercisedb.com mark; Scale gets clean files. Daily limits: Starter 500, Pro 2,000, Scale unlimited. One page view costs about 3 requests (list, body parts, equipment), so cache and filters matter on Starter (500 a day).
- Responses are cached for an hour (`revalidate: 3600`). The terms allow up to 24 hours and no permanent storage: https://fitexercisedb.com/en/license
- You can swap `lib/fed.ts` for the [fitexercisedb](../../sdk/js) client once you install it.
- Deploy: set `FITEXERCISEDB_API_KEY` in your host's server environment variables, not as a `NEXT_PUBLIC_` one.
