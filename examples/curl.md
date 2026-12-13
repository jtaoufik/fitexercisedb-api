# curl examples

```bash
export FITEXERCISEDB_API_KEY="fed_live_..."   # 7-day trial: https://fitexercisedb.com/en/pricing
H="Authorization: Bearer $FITEXERCISEDB_API_KEY"
API=https://api.fitexercisedb.com
```

One exercise:

```bash
curl -H "$H" $API/v1/exercises/0001
```

Search:

```bash
curl -H "$H" "$API/v1/exercises/search?q=squat&pageSize=5"
```

List with filters and a language (filter values are English, see the taxonomy calls below):

```bash
curl -H "$H" "$API/v1/exercises?bodyPart=waist&equipment=body%20weight&page=1&pageSize=20&lang=fr"
```

Taxonomies:

```bash
curl -H "$H" $API/v1/bodyparts
curl -H "$H" $API/v1/equipment
curl -H "$H" $API/v1/targets
```

Calories for an 80 kg person, 30 minutes:

```bash
curl -H "$H" "$API/v1/exercises/0001/calories?bodyweightKg=80&minutes=30"
```

Your plan and today's usage:

```bash
curl -H "$H" $API/v1/me
```

The exercise GIF (corner mark unless you are on Scale), saved to a file:

```bash
curl -H "$H" -o 0001.gif $API/v1/exercises/0001/gif
```

Pro and Scale plans. Other plans get `403 plan-required`:

```bash
curl -H "$H" "$API/v1/workouts/generate?goal=hypertrophy&minutes=45&level=intermediate&focus=full&avoid=knee"
curl -H "$H" $API/v1/exercises/0001/progressions
curl -H "$H" $API/v1/exercises/0001/joint-tags
```

Scale plan only (body map, spoken cues):

```bash
curl -H "$H" -o 0001-bodymap.svg $API/v1/exercises/0001/bodymap.svg
curl -H "$H" $API/v1/exercises/0001/cues
```

Without a key you get a 401:

```bash
curl -i $API/v1/exercises/0001
# HTTP/2 401, content-type: application/problem+json
# {"type":"https://fitexercisedb.com/errors/unauthorized","title":"Missing API key","status":401, ...}
```

Do not store responses permanently or bulk download. See the [licence](https://fitexercisedb.com/en/license).
