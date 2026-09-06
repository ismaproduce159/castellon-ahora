-- Búsqueda: los lugares también se encuentran por categoría/subcategoría (p. ej. "sushi", "tapas", "heladería")
create or replace function public.search_all(q text, max_rows int default 40)
returns table (entity_type text, id text, slug text, title text, subtitle text, score real) language sql stable as $$
  with nq as (select immutable_unaccent(lower(q)) as q)
  select * from (
    select 'event', e.id, e.slug, e.title, coalesce(e.venue, e.start_date::text), similarity(immutable_unaccent(lower(e.title)), nq.q) from public.events e, nq where e.status='PUBLISHED' and coalesce(e.end_date,e.start_date) >= current_date and immutable_unaccent(lower(e.title)) % nq.q
    union all
    select 'place', p.id, p.slug, p.name, p.category, greatest(similarity(immutable_unaccent(lower(p.name)), nq.q), similarity(immutable_unaccent(lower(p.category || ' ' || coalesce(p.subcategory, ''))), nq.q) * 0.8) from public.places p, nq where p.status='PUBLISHED' and (immutable_unaccent(lower(p.name)) % nq.q or immutable_unaccent(lower(p.category || ' ' || coalesce(p.subcategory, ''))) % nq.q)
    union all
    select 'rental', r.id::text, r.slug, r.title, r.price::text || ' €', similarity(immutable_unaccent(lower(r.title)), nq.q) from public.rental_listings r, nq where r.status='PUBLISHED' and immutable_unaccent(lower(r.title)) % nq.q
    union all
    select 'promotion', pr.id::text, pr.slug, pr.title, pr.business_name, similarity(immutable_unaccent(lower(pr.title || ' ' || pr.business_name)), nq.q) from public.promotions pr, nq where pr.status='ACTIVE' and immutable_unaccent(lower(pr.title || ' ' || pr.business_name)) % nq.q
    union all
    select 'news', n.id, n.slug, n.title, n.category, similarity(immutable_unaccent(lower(n.title)), nq.q) from public.news n, nq where immutable_unaccent(lower(n.title)) % nq.q
    union all
    select 'beach', b.id, b.slug, b.name, 'Playa', similarity(immutable_unaccent(lower(b.name)), nq.q) from public.beaches b, nq where immutable_unaccent(lower(b.name)) % nq.q
    union all
    select 'stop', s.id, s.id, s.name, array_to_string(s.route_short_names, ', '), similarity(immutable_unaccent(lower(s.name)), nq.q) from public.transport_stops s, nq where immutable_unaccent(lower(s.name)) % nq.q
  ) x(entity_type, id, slug, title, subtitle, score)
  order by score desc limit max_rows
$$;
