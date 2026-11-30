#!/usr/bin/env sh
set -eu
URL="https://xyock.github.io/xyock/xyock.html"
if command -v xdg-open >/dev/null 2>&1; then
  xdg-open "$URL"
elif command -v gio >/dev/null 2>&1; then
  gio open "$URL"
elif command -v sensible-browser >/dev/null 2>&1; then
  sensible-browser "$URL"
else
  echo "No supported browser launcher found. Open this URL in your browser:"
  echo "$URL"
  exit 1
fi
