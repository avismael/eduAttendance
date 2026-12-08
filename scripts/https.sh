#!/usr/bin/env bash
#
# Levanta el proxy HTTPS local, copia el certificado de la CA y muestra
# cómo instalarlo en el teléfono.
#
# Uso:  scripts/https.sh

set -euo pipefail

if [ ! -f .env ]; then
  echo "Falta .env" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

: "${LAN_IP:?definí LAN_IP en .env con la IP de este equipo}"

echo "Levantando Caddy para https://${LAN_IP}:8443 …"
docker compose --profile https up -d https

echo "Esperando el certificado…"
for _ in $(seq 1 30); do
  if docker compose exec -T https test -f /data/caddy/pki/authorities/local/root.crt 2>/dev/null; then
    break
  fi
  sleep 1
done

mkdir -p certs
docker compose cp https:/data/caddy/pki/authorities/local/root.crt ./certs/ca.crt >/dev/null
chmod 644 certs/ca.crt
echo "Certificado copiado a certs/ca.crt"

echo
echo "En el teléfono:"
echo "  1. Abrí  http://${LAN_IP}:3000/api/ca  y descargá el certificado."
echo "  2. Android: Ajustes → Seguridad → Cifrado y credenciales → Instalar certificado → CA."
echo "     iPhone: Ajustes → General → VPN y dispositivos → Instalar perfil;"
echo "     después Ajustes → General → Información → Ajustes de confianza → habilitarlo."
echo "  3. Abrí  https://${LAN_IP}:8443"
echo
echo "Para apagarlo:  docker compose --profile https stop https"
