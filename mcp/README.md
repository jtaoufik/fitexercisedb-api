# fitexercisedb-mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server (stdio) for the [FitExerciseDB](https://fitexercisedb.com) exercise data API. It lets Claude Desktop, Cursor and other MCP clients search exercises, read one exercise, list by filter, list taxonomies, estimate calories, generate a workout and find easier or harder variations.

All API subscriptions require a card, including the 7-day Starter trial. [Plans and limits](https://fitexercisedb.com/en/pricing). A tool returning 10 search results consumes 10 units.

From a local checkout, run `cd mcp && npm ci && npm run build`. Replace the absolute path below with the built file on your machine. Use a private client config for the API key.

## Tools

| Tool | What it does | Endpoint |
|---|---|---|
| `search_exercises` | Full-text search (`q`, `lang`, `page`, `pageSize`) | `GET /v1/exercises/search` |
| `get_exercise` | One exercise by id, optional `bodyweightKg` and `lang` | `GET /v1/exercises/{id}` |
| `list_exercises` | List with `bodyPart`, `target`, `equipment`, `lang`, `page`, `pageSize` | `GET /v1/exercises` |
| `list_taxonomy` | Valid filter values: `bodyparts`, `equipment` or `targets` | `GET /v1/bodyparts` etc. |
| `calories` | kcal for an exercise, bodyweight and minutes | `GET /v1/exercises/{id}/calories` |
| `generate_workout` | Warm-up, main sets and cool-down from `goal`, `minutes`, `level`, `equipment`, `focus`, `avoid`, `seed`. Pro and Scale | `GET /v1/workouts/generate` |
| `progressions` | Up to 3 easier and 3 harder variations of an exercise. Pro and Scale | `GET /v1/exercises/{id}/progressions` |

Daily results per account are 100 during the trial, 500 on Starter and 2,000 on Pro. Scale has no daily cap. Per-minute limits apply.

Languages: `en`, `fr`, `es`, `pt`, `zh`, `ja`, `de`, `it`, `tr`, `ru`, `ar`, `ko`. Filter values are English.
Results are the API's JSON. Errors come back as a tool error with a plain message: a missing key, a 401, a 429 burst limit (with the retry time), a 429 `quota-exceeded` (daily limit, resets at 00:00 UTC) and a 403 `plan-required` (which names the Pro plan and the upgrade link: `generate_workout` and `progressions` need Pro or Scale).

## Claude Desktop

Add this to `claude_desktop_config.json` (Settings, Developer, Edit Config), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "fitexercisedb": {
      "command": "node",
      "args": ["/absolute/path/to/fitexercisedb-api/mcp/dist/index.js"],
      "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." }
    }
  }
}
```

## Cursor

Add this to `~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project):

```json
{
  "mcpServers": {
    "fitexercisedb": {
      "command": "node",
      "args": ["/absolute/path/to/fitexercisedb-api/mcp/dist/index.js"],
      "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." }
    }
  }
}
```

Do not commit your key. Node 18 or newer is required.

## Data terms

API data may be cached for up to 24 hours, not stored permanently, redistributed or used to train AI models. See https://fitexercisedb.com/en/license. The code of this server is MIT.
