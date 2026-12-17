-- Film Survival: one row per finished bracket, and one row per match decided in it.
-- The server checks every pick against the bracket defined in src/lib/survival.ts before recording.
create table public.disc_or_die_survival_results (
  attempt_id uuid primary key,
  bracket text not null check (bracket ~ '^[a-z0-9-]{1,40}$'),
  champion integer not null check (champion > 0),
  revision integer not null check (revision > 0),
  created_at timestamptz not null default now()
);

create table public.disc_or_die_survival_matches (
  attempt_id uuid not null references public.disc_or_die_survival_results (attempt_id) on delete cascade,
  match_index integer not null check (match_index between 0 and 62),
  winner integer not null check (winner > 0),
  loser integer not null check (loser > 0 and loser <> winner),
  primary key (attempt_id, match_index)
);

create index disc_or_die_survival_results_bracket on public.disc_or_die_survival_results (bracket);

alter table public.disc_or_die_survival_results enable row level security;
alter table public.disc_or_die_survival_matches enable row level security;
revoke all on table public.disc_or_die_survival_results from public, anon, authenticated, service_role;
revoke all on table public.disc_or_die_survival_matches from public, anon, authenticated, service_role;
grant select, insert, update on table public.disc_or_die_survival_results to service_role;
grant select, insert, delete on table public.disc_or_die_survival_matches to service_role;

-- Finished runs of one bracket, how often each film was the last one standing, and every head-to-head result.
create function public.get_disc_or_die_survival_results(bracket_id text)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with runs as (
    select attempt_id, champion from public.disc_or_die_survival_results where bracket = bracket_id
  )
  select jsonb_build_object(
    'total', (select count(*) from runs),
    'champions', coalesce((
      select jsonb_object_agg(champion::text, total)
      from (select champion, count(*) as total from runs group by champion) as counted
    ), '{}'::jsonb),
    'results', coalesce((
      select jsonb_agg(jsonb_build_object('winner', winner, 'loser', loser, 'count', total))
      from (
        select match.winner, match.loser, count(*) as total
        from public.disc_or_die_survival_matches as match
        join runs using (attempt_id)
        group by match.winner, match.loser
      ) as pairs
    ), '[]'::jsonb)
  );
$$;

-- Records a finished run. A later revision of the same attempt replaces its matches; an older one is ignored.
create function public.record_disc_or_die_survival_result(
  attempt uuid, bracket_id text, result_champion integer, match_results jsonb, result_revision integer
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved_revision integer;
begin
  select revision into saved_revision from public.disc_or_die_survival_results where attempt_id = attempt for update;
  if saved_revision is not null and saved_revision >= result_revision then
    return;
  end if;

  insert into public.disc_or_die_survival_results as result (attempt_id, bracket, champion, revision)
  values (attempt, bracket_id, result_champion, result_revision)
  on conflict (attempt_id) do update
    set bracket = excluded.bracket, champion = excluded.champion, revision = excluded.revision;

  delete from public.disc_or_die_survival_matches where attempt_id = attempt;
  insert into public.disc_or_die_survival_matches (attempt_id, match_index, winner, loser)
  select attempt, (item ->> 'match')::integer, (item ->> 'winner')::integer, (item ->> 'loser')::integer
  from jsonb_array_elements(match_results) as item;
end;
$$;

revoke execute on function public.get_disc_or_die_survival_results(text) from public, anon, authenticated;
revoke execute on function public.record_disc_or_die_survival_result(uuid, text, integer, jsonb, integer) from public, anon, authenticated;
grant execute on function public.get_disc_or_die_survival_results(text) to service_role;
grant execute on function public.record_disc_or_die_survival_result(uuid, text, integer, jsonb, integer) to service_role;
