#!/usr/bin/env bash
#
# Respaldo de la base y de los archivos (fotos, adjuntos, imágenes de la
# plantilla). Uso:  scripts/backup.sh [destino]
#
# Deja dos archivos con la fecha en el nombre:
#   base_AAAA-MM-DD_HHMM.dump     pg_dump en formato custom
#   uploads_AAAA-MM-DD_HHMM.tar.gz  todo /app/uploads

set -euo pipefail

DESTINO="${1:-respaldos}"
FECHA="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$DESTINO"

echo "Base de datos…"
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > "$DESTINO/base_$FECHA.dump"

echo "Fotos y adjuntos…"
docker compose exec -T web tar -czf - -C /app uploads \
  > "$DESTINO/uploads_$FECHA.tar.gz"

echo "Listo."
ls -lh "$DESTINO" | tail -3
