# fitexercisedb-mcp

A [Model Context Protocol](https://modelcontextprotocol.io) server (stdio) for the [FitExerciseDB](https://fitexercisedb.com) exercise data API. It lets Claude Desktop, Cursor and other MCP clients search exercises, read one exercise, list by filter, list taxonomies, estimate calories, generate a workout and find easier or harder variations.

You need an API key. A free key (100 requests per day, no card) is at https://fitexercisedb.com/en/login. Every tool call is one API request and counts against your daily limit.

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

Daily limits: Free 100, Starter 500, Pro 2,000, Scale unlimited.

Languages: `en`, `fr`, `es`, `pt`, `zh`, `ja`, `de`, `it`, `tr`, `ru`, `ar`, `ko`. Filter values are English.
Results are the API's JSON. Errors come back as a tool error with a plain message: a missing key, a 401, a 429 burst limit (with the retry time), a 429 `quota-exceeded` (daily limit, resets at 00:00 UTC) and a 403 `plan-required` (which names the Pro plan and the upgrade link: `generate_workout` and `progressions` need Pro or Scale).

## Claude Desktop

Add this to `claude_desktop_config.json` (Settings, Developer, Edit Config), then restart Claude Desktop:

```json
{
  "mcpServers": {
    "fitexercisedb": {
      "command": "npx",
      "args": ["-y", "fitexercisedb-mcp"],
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
      "command": "npx",
      "args": ["-y", "fitexercisedb-mcp"],
      "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." }
    }
  }
}
```

The `npx` form works once the package is published to npm. Until then, build it from this repository:

```bash
cd mcp
npm install
npm run build
```

and point the config at the built file:

```json
{ "command": "node", "args": ["/absolute/path/to/fitexercisedb-api/mcp/dist/index.js"], "env": { "FITEXERCISEDB_API_KEY": "fed_live_..." } }
```

Do not commit your key. Node 18 or newer is required.

## Data terms

API data may be cached for up to 24 hours, not stored permanently, redistributed or used to train AI models. See https://fitexercisedb.com/en/license. The code of this server is MIT.
