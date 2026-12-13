# Security policy

## Reporting a vulnerability

Email **support@fitexercisedb.com**, the support address published on https://fitexercisedb.com, with "Security" in the subject. Please do not open a public issue for a vulnerability.

Include what you found, the steps to reproduce it, and the affected package and version. We will acknowledge your report and keep you updated until it is fixed.

## Scope

This repository holds the JavaScript and Python SDKs, the MCP server, the starters and the examples. For the hosted API (api.fitexercisedb.com), use the same address.

## If you leaked an API key

Rotate it in your dashboard at https://fitexercisedb.com. Never commit a key: the CI job fails on a `fed_live_` key.
