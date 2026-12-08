#!/usr/bin/env bash
#
# Muestra la dirección con la que abrir la app desde otro equipo de la
# misma red. Uso:  scripts/ip.sh

set -euo pipefail

PUERTO="${PORT:-3000}"

IP="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1; i<=NF; i++) if ($i == "src") { print $(i+1); exit }}')"

if [ -z "${IP:-}" ]; then
  IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
fi

if [ -z "${IP:-}" ]; then
  echo "No encontré una dirección de red." >&2
  exit 1
fi

echo "http://${IP}:${PUERTO}"
