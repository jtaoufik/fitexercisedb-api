"""Run with: FITEXERCISEDB_API_KEY=fed_live_... python example.py
Keep this on a server. Never ship the key in browser or mobile code."""
import os
import sys

import requests

BASE = "https://api.fitexercisedb.com"
KEY = os.environ.get("FITEXERCISEDB_API_KEY")
if not KEY:
    sys.exit("Set FITEXERCISEDB_API_KEY first (7-day trial: https://fitexercisedb.com/en/pricing).")


def api(path, **params):
    r = requests.get(
        BASE + path,
        params=params,
        headers={"Authorization": f"Bearer {KEY}"},
        timeout=10,
    )
    if not r.ok:
        try:
            body = r.json()
        except ValueError:
            body = {}
        retry = r.headers.get("Retry-After")
        raise SystemExit(
            f"{r.status_code} {body.get('title', '')} {body.get('detail', '')}"
            + (f" (retry after {retry}s)" if retry else "")
        )
    return r.json()


found = api("/v1/exercises/search", q="squat", pageSize=3)
print("search:", [f"{e['id']} {e['name']}" for e in found["data"]])

one = api("/v1/exercises/0001", lang="es")
print("exercise (es):", one["name"], "|", one["target"], "|", one["equipment"])

kcal = api("/v1/exercises/0001/calories", bodyweightKg=80, minutes=30)
print("calories:", kcal["kcal"], "kcal")

print("me:", api("/v1/me"))
