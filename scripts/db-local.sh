#!/usr/bin/env bash
# Arranca Supabase local (Docker), aplica migraciones, escribe .env.local, carga seed y sincroniza fuentes.
set -euo pipefail
cd "$(dirname "$0")/.."
command -v docker >/dev/null || { echo "Necesitas Docker Desktop en marcha (https://www.docker.com/products/docker-desktop/)"; exit 1; }
npx --yes supabase@latest start
STATUS=$(npx --yes supabase@latest status -o env)
API_URL=$(echo "$STATUS" | grep '^API_URL' | cut -d'"' -f2)
ANON=$(echo "$STATUS" | grep '^ANON_KEY' | cut -d'"' -f2)
SERVICE=$(echo "$STATUS" | grep '^SERVICE_ROLE_KEY' | cut -d'"' -f2)
touch .env.local
for kv in "NEXT_PUBLIC_SUPABASE_URL=$API_URL" "NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON" "SUPABASE_SERVICE_ROLE_KEY=$SERVICE" "ADMIN_EMAIL=${ADMIN_EMAIL:-admin@example.com}" "CRON_SECRET=${CRON_SECRET:-dev-cron-secret}"; do
  k="${kv%%=*}"; grep -q "^$k=" .env.local && sed -i '' "s|^$k=.*|$kv|" .env.local || echo "$kv" >> .env.local
done
echo "[db-local] .env.local actualizado ($API_URL)"
npm run db:seed -- --demo
npm run sync:all || true
echo "[db-local] Listo. Studio: http://localhost:54323 · Emails (magic link): http://localhost:54324 · npm run dev"
