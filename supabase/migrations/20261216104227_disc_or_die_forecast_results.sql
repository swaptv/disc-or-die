-- Disc Forecast: one row per forecast, keeping only the three disc counts (never the price).
create table public.disc_or_die_forecast_results (
  attempt_id uuid primary key,
  stock integer not null check (stock between 0 and 99999),
  buy integer not null check (buy between 0 and 999),
  watch integer not null check (watch between 0 and 999),
  revision integer not null check (revision > 0),
  created_at timestamptz not null default now()
);

alter table public.disc_or_die_forecast_results enable row level security;
revoke all on table public.disc_or_die_forecast_results from public, anon, authenticated, service_role;
grant select, insert, update on table public.disc_or_die_forecast_results to service_role;

-- The forecast type follows forecastCopyId in src/lib/forecast.ts for the visitor's own pace,
-- and the 10-year pile follows forecastPile: max(0, stock + 120 * (buy - watch)).
create function public.get_disc_or_die_forecast_results()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with forecasts as (
    select stock, buy, watch,
      case
        when buy > watch then 'grow'
        when stock = 0 then 'empty'
        when watch > buy then 'down'
        when buy > 0 then 'flat'
        else 'still'
      end as copy,
      greatest(0, stock + 120 * (buy - watch))::bigint as final
    from public.disc_or_die_forecast_results
  ), copies as (
    select copy, count(*) as total from forecasts group by copy
  )
  select jsonb_build_object(
    'total', (select count(*) from forecasts),
    'counts', coalesce((select jsonb_object_agg(copy, total) from copies), '{}'::jsonb),
    'stockSum', (select coalesce(sum(stock), 0) from forecasts),
    'finalSum', (select coalesce(sum(final), 0) from forecasts),
    'median', jsonb_build_object(
      'stock', (select percentile_disc(0.5) within group (order by stock) from forecasts),
      'buy', (select percentile_disc(0.5) within group (order by buy) from forecasts),
      'watch', (select percentile_disc(0.5) within group (order by watch) from forecasts)
    )
  );
$$;

create function public.record_disc_or_die_forecast_result(
  attempt uuid, pile integer, monthly_buy integer, monthly_watch integer, result_revision integer
)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.disc_or_die_forecast_results as result (attempt_id, stock, buy, watch, revision)
  values (attempt, pile, monthly_buy, monthly_watch, result_revision)
  on conflict (attempt_id) do update
    set stock = excluded.stock, buy = excluded.buy, watch = excluded.watch, revision = excluded.revision
    where result.revision < excluded.revision;
$$;

revoke execute on function public.get_disc_or_die_forecast_results() from public, anon, authenticated;
revoke execute on function public.record_disc_or_die_forecast_result(uuid, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.get_disc_or_die_forecast_results() to service_role;
grant execute on function public.record_disc_or_die_forecast_result(uuid, integer, integer, integer, integer) to service_role;
