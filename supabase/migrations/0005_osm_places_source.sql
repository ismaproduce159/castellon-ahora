insert into public.sources (id, name, owner, url, kind, licence, attribution, frequency_minutes, restrictions, enabled, last_reviewed) values
  ('osm_places','OpenStreetMap — Directorio local (Overpass)','OpenStreetMap contributors','https://overpass-api.de/api/interpreter','open_data','ODbL 1.0 — © OpenStreetMap contributors','© OpenStreetMap contributors',10080,'≤ 1 consulta/semana',true,'2026-09-06')
on conflict (id) do update set name = excluded.name, licence = excluded.licence, attribution = excluded.attribution, frequency_minutes = excluded.frequency_minutes;
