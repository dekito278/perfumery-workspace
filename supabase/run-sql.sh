#!/bin/bash
# Run a SQL file on the shop's Supabase project (ysokpneuumtmgqfgdpmc) through the Supabase Management API.
#
#   supabase/run-sql.sh supabase/manual/<file>.sql
#
# Dekito's access token (Account → Access Tokens, sbp_…) is a network secret on the cloud environment
# "perfumery-workspace", host api.supabase.com: the proxy adds it to the request, so no key is in this file or in
# any variable. Allowed by Dekito on 24 Dec 2026 ("kamu kerjakan semuanya sendiri"). Before a write: back up the
# rows it touches with a SELECT; after: read them back and check the live page. Prices, stock, orders and payments:
# ask Dekito first.
set -euo pipefail
file="${1:?usage: supabase/run-sql.sh <file.sql>}"
body="$(mktemp)"
trap 'rm -f "$body"' EXIT
python3 -c 'import json,sys; print(json.dumps({"query": open(sys.argv[1]).read()}))' "$file" > "$body"
curl -sS -w "\nHTTP %{http_code}\n" -X POST \
  "https://api.supabase.com/v1/projects/ysokpneuumtmgqfgdpmc/database/query" \
  -H "Content-Type: application/json" --data @"$body"
