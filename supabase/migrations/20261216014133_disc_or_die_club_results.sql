create table public.disc_or_die_club_results (
  attempt_id uuid primary key,
  member_id text not null check (member_id in ('01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12')),
  revision integer not null check (revision > 0)
);

alter table public.disc_or_die_club_results enable row level security;
revoke all on table public.disc_or_die_club_results from public, anon, authenticated, service_role;
grant select, insert, update on table public.disc_or_die_club_results to service_role;

create function public.record_disc_or_die_club_result(attempt uuid, member text, result_revision integer)
returns table (member_id text, total bigint)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.disc_or_die_club_results as result (attempt_id, member_id, revision)
  values (attempt, member, result_revision)
  on conflict (attempt_id) do update
    set member_id = excluded.member_id, revision = excluded.revision
    where result.revision < excluded.revision;

  return query
    select result.member_id, count(*)
    from public.disc_or_die_club_results as result
    group by result.member_id;
end;
$$;

revoke execute on function public.record_disc_or_die_club_result(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.record_disc_or_die_club_result(uuid, text, integer) to service_role;
