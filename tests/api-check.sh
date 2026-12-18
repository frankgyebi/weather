#!/usr/bin/env bash
# Verifies the live Open-Meteo endpoints the app depends on, and that every field
# the UI reads is actually present in the response. Needs internet, no API key.
set -uo pipefail
PASS=0; FAIL=0
ok()   { printf '  \033[32mPASS\033[0m %s\n' "$1"; PASS=$((PASS+1)); }
bad()  { printf '  \033[31mFAIL\033[0m %s\n' "$1"; FAIL=$((FAIL+1)); }
has()  { if echo "$2" | grep -q "$3"; then ok "$1"; else bad "$1 (missing $3)"; fi }

echo "Weather app — live API contract check"

GEO=$(curl -s --max-time 15 "https://geocoding-api.open-meteo.com/v1/search?name=Accra&count=3&language=en&format=json")
[ -n "$GEO" ] && ok "geocoding endpoint reachable" || bad "geocoding endpoint unreachable"
has "geocoding returns results"   "$GEO" '"results"'
has "result has latitude"         "$GEO" '"latitude"'
has "result has country"          "$GEO" '"country"'

FC=$(curl -s --max-time 15 "https://api.open-meteo.com/v1/forecast?latitude=5.556&longitude=-0.197&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=auto&forecast_days=6")
[ -n "$FC" ] && ok "forecast endpoint reachable" || bad "forecast endpoint unreachable"
for field in '"temperature_2m"' '"relative_humidity_2m"' '"wind_speed_10m"' '"weather_code"' '"is_day"' \
             '"surface_pressure"' '"temperature_2m_max"' '"temperature_2m_min"' '"sunrise"' '"sunset"' \
             '"precipitation_probability_max"' '"uv_index_max"' '"hourly"' '"daily"'; do
  has "forecast exposes $field" "$FC" "$field"
done

DAYS=$(echo "$FC" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);console.log(j.daily.time.length)})')
[ "$DAYS" -ge 6 ] && ok "6 daily entries returned (today + 5-day forecast)" || bad "expected >=6 daily entries, got $DAYS"

BAD=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "https://api.open-meteo.com/v1/forecast?latitude=999&longitude=999&current=temperature_2m")
[ "$BAD" = "400" ] && ok "invalid coordinates rejected with 400" || bad "expected 400 for invalid coordinates, got $BAD"

echo; echo "  $PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
