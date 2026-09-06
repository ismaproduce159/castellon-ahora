-- Sugerencias de calles por similitud de palabra (tolera «major»/«mayor», errores tipográficos y fragmentos)
create or replace function public.suggest_streets(q text, max_rows int default 6)
returns table (id text, name text, postcodes text[], addresses int, latitude double precision, longitude double precision, score real)
language sql stable as $$
  select s.id, s.name, s.postcodes, s.addresses, s.latitude, s.longitude,
    greatest(
      word_similarity(q, s.search),
      case when s.search like q || '%' then 1.0 when s.search like '% ' || q || '%' then 0.95 when s.search like '%' || q || '%' then 0.8 else 0 end
    )::real as score
  from public.streets s
  where s.search like '%' || q || '%' or word_similarity(q, s.search) >= 0.45
  order by score desc, s.addresses desc
  limit max_rows
$$;
