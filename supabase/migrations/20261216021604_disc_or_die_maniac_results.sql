create table public.disc_or_die_maniac_results (
  attempt_id uuid primary key,
  title_ids text[] not null check (
    cardinality(title_ids) between 1 and 12
    and title_ids <@ array['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']
  ),
  revision integer not null check (revision > 0)
);

alter table public.disc_or_die_maniac_results enable row level security;
revoke all on table public.disc_or_die_maniac_results from public, anon, authenticated, service_role;
grant select, insert, update on table public.disc_or_die_maniac_results to service_role;

create function public.get_disc_or_die_collector_results()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with quick as (
    select member_id, count(*) as total from public.disc_or_die_club_results group by member_id
  ), maniac as (
    select title_id, count(distinct attempt_id) as total
    from public.disc_or_die_maniac_results cross join lateral unnest(title_ids) as title(title_id)
    group by title_id
  )
  select jsonb_build_object(
    'quick', jsonb_build_object(
      'total', coalesce((select sum(total) from quick), 0),
      'counts', coalesce((select jsonb_object_agg(member_id, total) from quick), '{}'::jsonb)
    ),
    'maniac', jsonb_build_object(
      'total', (select count(*) from public.disc_or_die_maniac_results),
      'counts', coalesce((select jsonb_object_agg(title_id, total) from maniac), '{}'::jsonb)
    )
  );
$$;

create function public.record_disc_or_die_collector_result(edition text, attempt uuid, titles text[], result_revision integer)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
begin
  case edition
    when 'quick' then
      perform public.record_disc_or_die_club_result(attempt, titles[1], result_revision);
    when 'maniac' then
      insert into public.disc_or_die_maniac_results as result (attempt_id, title_ids, revision)
      values (attempt, titles, result_revision)
      on conflict (attempt_id) do update
        set title_ids = excluded.title_ids, revision = excluded.revision
        where result.revision < excluded.revision;
    else
      raise exception 'Unknown collector edition';
  end case;

  return public.get_disc_or_die_collector_results();
end;
$$;

revoke execute on function public.get_disc_or_die_collector_results() from public, anon, authenticated;
revoke execute on function public.record_disc_or_die_collector_result(text, uuid, text[], integer) from public, anon, authenticated;
grant execute on function public.get_disc_or_die_collector_results() to service_role;
grant execute on function public.record_disc_or_die_collector_result(text, uuid, text[], integer) to service_role;
