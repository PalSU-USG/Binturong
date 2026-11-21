-- Optional DSS placeholder. Run once as part of DSS setup.
begin;

create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create schema dss;

create table dss.documents (
  id bigint generated always as identity primary key,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding extensions.vector(1536) not null
);

alter table dss.documents enable row level security;

create function dss.match_documents (
  query_embedding extensions.vector(1536),
  match_threshold double precision default 0.5,
  match_count integer default 5
)
returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
set search_path = pg_catalog
as $$
  select doc.id, doc.content, doc.metadata, score.similarity
  from dss.documents as doc
  cross join lateral (
    select 1 - (doc.embedding operator(extensions.<=>)
      query_embedding::extensions.vector(1536)) as similarity
  ) as score
  -- Exclude NaN cosine scores from zero or numerically unstable vectors.
  where score.similarity > match_threshold and score.similarity <= 1
  order by score.similarity desc, doc.id
  limit coalesce(match_count, 5);
$$;

revoke all on schema dss from public, anon, authenticated, service_role;
revoke all on table dss.documents from public, anon, authenticated, service_role;
revoke all on sequence dss.documents_id_seq from public, anon, authenticated, service_role;
revoke all on function dss.match_documents(extensions.vector, double precision, integer)
  from public, anon, authenticated, service_role;

commit;
