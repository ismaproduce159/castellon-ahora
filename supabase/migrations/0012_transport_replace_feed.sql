-- Sustitución de un feed GTFS sin agotar el statement_timeout de la API (las horas de paso superan el medio millón de filas)
create or replace function public.transport_delete_feed(p_feed text)
returns void language plpgsql security definer as $$
begin
  perform set_config('statement_timeout', '600000', true); -- 10 min solo para esta transacción
  delete from public.transport_stop_times where feed_id = p_feed;
  delete from public.transport_trips where feed_id = p_feed;
  delete from public.transport_calendar_dates where feed_id = p_feed;
  delete from public.transport_calendar where feed_id = p_feed;
  delete from public.transport_stops where feed_id = p_feed;
  delete from public.transport_routes where feed_id = p_feed;
  delete from public.transport_agencies where feed_id = p_feed;
end $$;
revoke all on function public.transport_delete_feed(text) from public;
grant execute on function public.transport_delete_feed(text) to service_role;
create index if not exists transport_stop_times_feed_idx on public.transport_stop_times (feed_id);
create index if not exists transport_trips_feed_idx on public.transport_trips (feed_id);
