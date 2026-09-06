-- Datos de referencia (no demo): fuentes, categorías y zonas.
-- Los lugares curados, playas y datos DEMO se cargan con `npm run db:seed`.

insert into public.sources (id, name, owner, url, kind, licence, attribution, frequency_minutes, restrictions, enabled, last_reviewed) values
  ('castello_tourism_agenda','Castelló Turismo — Agenda','Patronato Municipal de Turismo de Castelló','https://castellonturismo.org/wp-json/wp/v2/agenda','api','Contenido oficial municipal','Fuente: Castelló Turismo',120,'No republicar textos completos ni imágenes sin autorización',true,'2026-09-06'),
  ('castello_agenda','Ayuntamiento de Castelló — Agenda','Ajuntament de Castelló de la Plana','https://agenda.castello.es/listado.php?lang=es','html','Información pública municipal','Fuente: Ayuntamiento de Castelló',120,'Fuente no disponible en la fecha de revisión',true,'2026-09-06'),
  ('castello_news','Ayuntamiento de Castelló — Noticias','Ajuntament de Castelló de la Plana','https://www.castello.es/es/noticies','html','Información pública municipal','Fuente: Ayuntamiento de Castelló',60,'No almacenar artículos completos',true,'2026-09-06'),
  ('tucs_alerts','TUCS — Avisos e incidencias','TUCS / HICID','https://www.tucs.es/wp-json/wp/v2/posts?categories=54,67','api','Información de servicio público','Fuente: TUCS',30,'503 intermitentes',true,'2026-09-06'),
  ('gtfs_gva','GVA Open Data — GTFS interurbano + TRAM','Generalitat Valenciana','https://dadesobertes.gva.es/es/dataset/tra-hyr-atmv-horaris-i-rutes','gtfs','CC-BY','Fuente: Generalitat Valenciana — Dades Obertes',1440,'Descarga diaria',true,'2026-09-06'),
  ('gtfs_urban','GTFS autobús urbano (TUCS)','TUCS / Ajuntament de Castelló','https://nap.transportes.gob.es/','gtfs','Según NAP','Fuente: TUCS',1440,'Requiere URBAN_GTFS_URL',true,'2026-09-06'),
  ('aemet','AEMET OpenData','AEMET','https://opendata.aemet.es/','api','Aviso legal AEMET OpenData (citar fuente)','Fuente: AEMET',30,'Cuota por API key',true,'2026-09-06'),
  ('open_meteo','Open-Meteo (fallback) + Marine','Open-Meteo.com','https://open-meteo.com/','api','CC-BY 4.0','Datos: Open-Meteo.com',30,'≤10.000 req/día',true,'2026-09-06'),
  ('renfe_alerts','Renfe — Avisos Cercanías (GTFS-RT)','Renfe Viajeros','https://gtfsrt.renfe.com/alerts.json','open_data','Datos abiertos Renfe','Fuente: Renfe',30,null,true,'2026-09-06'),
  ('rental_manual','Alquileres — publicación manual','Propietarios / inmobiliarias / admin','/publicar-alquiler','manual',null,null,0,'Moderación previa',true,'2026-09-06'),
  ('business_promotion','Promociones — negocios y administración','Negocios / admin','/admin/promociones','manual',null,null,0,'Aprobación previa',true,'2026-09-06'),
  ('curated_osm','Lugares curados (OpenStreetMap + fuentes oficiales)','Castellón Ahora','https://www.openstreetmap.org/','curated','ODbL (OpenStreetMap)','© OpenStreetMap contributors',0,null,true,'2026-09-06'),
  ('admin','Contenido creado por administración','Castellón Ahora','/admin','manual',null,null,0,null,true,'2026-09-06')
on conflict (id) do update set name = excluded.name, url = excluded.url, kind = excluded.kind, licence = excluded.licence, attribution = excluded.attribution, frequency_minutes = excluded.frequency_minutes, restrictions = excluded.restrictions, last_reviewed = excluded.last_reviewed;

insert into public.place_categories (slug, label, "group", sort_order) values
  ('restaurantes','Restaurantes','comer',1),('arroces','Arroces','comer',2),('tapas','Tapas','comer',3),('sushi','Sushi','comer',4),('cafeterias','Cafeterías','comer',5),
  ('bares','Bares','ocio',6),('beach-clubs','Beach clubs','ocio',7),('pubs','Pubs','ocio',8),('discotecas','Discotecas','ocio',9),
  ('hoteles','Hoteles','dormir',10),('compras','Compras','servicios',11),('cultura','Cultura','turismo',12),('monumentos','Monumentos','turismo',13),
  ('museos','Museos','turismo',14),('parques','Parques','turismo',15),('playas','Playas','turismo',16),('turismo','Turismo','turismo',17),
  ('deporte','Deporte','ocio',18),('familias','Familias','ocio',19),('salud','Salud','servicios',20),('servicios','Servicios','servicios',21),
  ('transporte','Transporte','servicios',22),('parking','Parking','servicios',23)
on conflict (slug) do update set label = excluded.label, "group" = excluded."group", sort_order = excluded.sort_order;

insert into public.event_categories (slug, label, sort_order) values
  ('cultura','Cultura',1),('musica','Música',2),('teatro','Teatro y danza',3),('exposiciones','Exposiciones',4),('fiestas','Fiestas',5),
  ('deporte','Deporte',6),('familia','Familia',7),('gastronomia','Gastronomía',8),('ciencia','Ciencia',9),('naturaleza','Naturaleza',10),
  ('formacion','Formación',11),('otros','Otros',12)
on conflict (slug) do update set label = excluded.label, sort_order = excluded.sort_order;

insert into public.rental_zones (slug, name, description, latitude, longitude, official, sort_order) values
  ('centro','Centro','Casco histórico y ensanche',39.9859674,-0.0372854,false,1),
  ('grao','Grao','Zona marítima y puerto',39.979311,0.0220588,false,2),
  ('playa','Playa','Pinar, Gurugú y Serradal',39.9856803,0.0259107,false,3),
  ('zona-universidad','Zona Universidad','Entorno de la UJI',39.994312,-0.0713962,false,4),
  ('norte','Norte',null,null,null,false,5),('sur','Sur',null,null,null,false,6),('este','Este',null,null,null,false,7),
  ('oeste','Oeste','Entorno de la estación',39.9883694,-0.0522503,false,8),
  ('rafalafena','Rafalafena',null,null,null,false,9),('sensal','Sensal',null,null,null,false,10)
on conflict (slug) do nothing;
