-- Fotos con licencia libre (Wikimedia Commons / Wikidata) con atribución obligatoria
alter table public.places
  add column if not exists image_credit text,
  add column if not exists image_credit_url text,
  add column if not exists image_checked_at timestamptz,
  add column if not exists external_refs jsonb not null default '{}'::jsonb;

alter table public.beaches
  add column if not exists image_credit text,
  add column if not exists image_credit_url text;

-- Playas: fotos verificadas manualmente el 2026-09-06 (Wikimedia Commons, CC BY-SA)
update public.beaches set
  image_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Platja_del_Pinar_%28Castell%C3%B3_de_la_Plana%29.JPG/1280px-Platja_del_Pinar_%28Castell%C3%B3_de_la_Plana%29.JPG',
  image_credit = 'Juan Emilio Prades Bel · CC BY-SA 3.0 · Wikimedia Commons',
  image_credit_url = 'https://commons.wikimedia.org/wiki/File:Platja_del_Pinar_(Castell%C3%B3_de_la_Plana).JPG'
where slug = 'playa-del-pinar' and image_url is null;
update public.beaches set
  image_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/93/Playa_del_Gurug%C3%BA%2C_en_septiembre_%28Castell%C3%B3n_de_la_Plana%29.jpg/1280px-Playa_del_Gurug%C3%BA%2C_en_septiembre_%28Castell%C3%B3n_de_la_Plana%29.jpg',
  image_credit = 'Juan Emilio Prades Bel · CC BY-SA 4.0 · Wikimedia Commons',
  image_credit_url = 'https://commons.wikimedia.org/wiki/File:Playa_del_Gurug%C3%BA,_en_septiembre_(Castell%C3%B3n_de_la_Plana).jpg'
where slug = 'playa-del-gurugu' and image_url is null;
update public.beaches set
  image_url = 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bc/Platja_del_Serradal_%28Castell%C3%B3_de_la_Plana%29.JPG/1280px-Platja_del_Serradal_%28Castell%C3%B3_de_la_Plana%29.JPG',
  image_credit = 'Juan Emilio Prades Bel · CC BY-SA 3.0 · Wikimedia Commons',
  image_credit_url = 'https://commons.wikimedia.org/wiki/File:Platja_del_Serradal_(Castell%C3%B3_de_la_Plana).JPG'
where slug = 'playa-del-serradal' and image_url is null;

insert into public.sources (id, name, owner, url, kind, licence, attribution, frequency_minutes, restrictions, enabled, last_reviewed) values
  ('wikimedia_images','Wikimedia Commons / Wikidata — Fotos libres de lugares','Wikimedia Foundation y autores de cada foto','https://commons.wikimedia.org/','open_data','CC BY / CC BY-SA / CC0 según fichero — atribución obligatoria','Foto: autor · licencia · Wikimedia Commons',10080,'≤ 5 peticiones/s con User-Agent identificable; solo ficheros con licencia libre; coincidencia por referencia OSM o nombre + coordenadas (≤ 400 m)',true,'2026-09-06')
on conflict (id) do update set name = excluded.name, licence = excluded.licence, attribution = excluded.attribution, restrictions = excluded.restrictions;
