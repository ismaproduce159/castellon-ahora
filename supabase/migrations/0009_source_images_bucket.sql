-- Copias de imágenes de fuentes oficiales (noticias, eventos) servidas desde nuestro Storage
insert into storage.buckets (id, name, public) values ('source-images', 'source-images', true) on conflict (id) do nothing;
create policy "public read source images" on storage.objects for select using (bucket_id = 'source-images');
