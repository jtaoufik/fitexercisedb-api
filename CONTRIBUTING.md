# Contributing

Thanks for helping. This repository holds the client code around the FitExerciseDB API: the SDKs, the MCP server, the starters and the examples. The API itself, the exercise data and the GIFs are not in it.

## Before you start

- Open an issue for anything bigger than a small fix, so we can agree on it first.
- Never commit an API key or paste one in an issue. CI fails on a `fed_live_` key.
- Facts about plans, limits and endpoints come from https://fitexercisedb.com/openapi.json and https://fitexercisedb.com/en/pricing. If the code and the live spec disagree, the live spec wins.

## Run the tests

```bash
# JavaScript SDK
cd sdk/js && npm ci && npm run typecheck && npm test

# Python SDK (3.9+)
cd sdk/python && pip install -e ".[dev]" && pytest

# MCP server
cd mcp && npm ci && npm run build
```

The SDK tests mock HTTP, so they need no key and no network.

## Pull requests

- One change per pull request, with a test when behaviour changes.
- Keep the JavaScript and Python SDKs in step: a new method or option goes in both.
- Update the README of the package you touched.
- Be kind: see the [Code of Conduct](./CODE_OF_CONDUCT.md).

By contributing you agree your code is released under the [MIT licence](./LICENSE).
