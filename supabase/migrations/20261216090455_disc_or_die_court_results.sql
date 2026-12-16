-- Public docket of the Disc Court: one row per hearing of a film chosen from TMDB.
-- Film details are written by the server from TMDB, never from what a visitor typed.
create table public.disc_or_die_court_films (
  tmdb_id integer primary key check (tmdb_id > 0),
  title_ja text not null check (char_length(title_ja) between 1 and 300),
  title_en text not null check (char_length(title_en) between 1 and 300),
  original_title text not null check (char_length(original_title) between 1 and 300),
  release_year text check (release_year ~ '^\d{4}$'),
  poster_path text check (poster_path ~ '^/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$'),
  updated_at timestamptz not null default now()
);

create table public.disc_or_die_court_results (
  attempt_id uuid primary key,
  tmdb_id integer not null references public.disc_or_die_court_films (tmdb_id),
  verdict text not null check (verdict in ('budget', 'silence', 'watch', 'cover', 'pile', 'wait', 'edition', 'rescue', 'hold', 'clear')),
  revision integer not null check (revision > 0),
  created_at timestamptz not null default now()
);

create index disc_or_die_court_results_tmdb_id on public.disc_or_die_court_results (tmdb_id);

alter table public.disc_or_die_court_films enable row level security;
alter table public.disc_or_die_court_results enable row level security;
revoke all on table public.disc_or_die_court_films from public, anon, authenticated, service_role;
revoke all on table public.disc_or_die_court_results from public, anon, authenticated, service_role;
grant select, insert, update on table public.disc_or_die_court_films to service_role;
grant select, insert, update on table public.disc_or_die_court_results to service_role;

-- The most-heard films, with each film's verdict counts.
create function public.get_disc_or_die_court_results(film_limit integer default 50)
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with per_film as (
    select tmdb_id, count(*) as total, max(created_at) as latest
    from public.disc_or_die_court_results
    group by tmdb_id
  ), top_films as (
    select * from per_film order by total desc, latest desc, tmdb_id limit greatest(least(film_limit, 100), 1)
  ), verdicts as (
    select result.tmdb_id, jsonb_object_agg(result.verdict, result.total) as counts
    from (
      select tmdb_id, verdict, count(*) as total
      from public.disc_or_die_court_results
      where tmdb_id in (select tmdb_id from top_films)
      group by tmdb_id, verdict
    ) as result
    group by result.tmdb_id
  )
  select jsonb_build_object(
    'total', (select count(*) from public.disc_or_die_court_results),
    'films', (select count(*) from per_film),
    'entries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'tmdbId', film.tmdb_id,
        'title', jsonb_build_array(film.title_ja, film.title_en),
        'originalTitle', film.original_title,
        'releaseYear', film.release_year,
        'posterPath', film.poster_path,
        'total', top.total,
        'verdicts', verdicts.counts
      ) order by top.total desc, top.latest desc, top.tmdb_id)
      from top_films as top
      join public.disc_or_die_court_films as film using (tmdb_id)
      join verdicts using (tmdb_id)
    ), '[]'::jsonb)
  );
$$;

create function public.record_disc_or_die_court_result(
  attempt uuid, film jsonb, result_verdict text, result_revision integer
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.disc_or_die_court_films as saved (tmdb_id, title_ja, title_en, original_title, release_year, poster_path)
  values (
    (film ->> 'tmdbId')::integer, film ->> 'titleJa', film ->> 'titleEn', film ->> 'originalTitle',
    film ->> 'releaseYear', film ->> 'posterPath'
  )
  on conflict (tmdb_id) do update
    set title_ja = excluded.title_ja, title_en = excluded.title_en, original_title = excluded.original_title,
      release_year = excluded.release_year, poster_path = excluded.poster_path, updated_at = now();

  insert into public.disc_or_die_court_results as result (attempt_id, tmdb_id, verdict, revision)
  values (attempt, (film ->> 'tmdbId')::integer, result_verdict, result_revision)
  on conflict (attempt_id) do update
    set tmdb_id = excluded.tmdb_id, verdict = excluded.verdict, revision = excluded.revision
    where result.revision < excluded.revision;
end;
$$;

revoke execute on function public.get_disc_or_die_court_results(integer) from public, anon, authenticated;
revoke execute on function public.record_disc_or_die_court_result(uuid, jsonb, text, integer) from public, anon, authenticated;
grant execute on function public.get_disc_or_die_court_results(integer) to service_role;
grant execute on function public.record_disc_or_die_court_result(uuid, jsonb, text, integer) to service_role;
