# Binturong-DSS vector search

The DSS bootstrap creates a private PostgreSQL schema for document chunks and
cosine search. The DSS owns these objects. Run this SQL independently of the
Payload migrations.

## Set up when the DSS database is ready

1. Confirm the DSS embedding model outputs 1,536 dimensions. Use that same model
   for stored chunks and search queries. If the model uses another dimension,
   change both the table and the function before applying the bootstrap.
2. Connect to the approved Supabase database through PostgreSQL as its schema
   owner or migration role. Run [setup-vector-search.sql](setup-vector-search.sql)
   once. In the Supabase SQL Editor, run the entire file as one script. With
   `psql`, use `psql -X -v ON_ERROR_STOP=1 -f docs/dss/setup-vector-search.sql`
   using your configured connection.
3. At integration, keep `dss` out of the Supabase Data API exposed schemas.
   Configure a dedicated server-side database role for reads with schema USAGE
   (including `extensions` for the vector type), function EXECUTE, table SELECT,
   and an RLS policy defining its allowed rows. Give the ingestion role separate
   write permissions and policies based on which documents DSS may index.

The bootstrap expects the Supabase roles `anon`, `authenticated`, and
`service_role`. It installs pgvector in `extensions` or reuses it there. If
pgvector is already installed elsewhere, the transaction stops. Inspect its
consumers before adapting the script to that installation. An existing `dss`
schema also stops setup. Inspect its contents and migration history before
proceeding. A failed bootstrap rolls back as a unit.

Only approved source content should be copied into `dss.documents`. Confirm
what the DSS may ingest and how edits, withdrawal, and deletion propagate before
connecting the CMS. Each row holds one chunk with text, JSON metadata (for example,
a source reference), and a nonzero embedding.

Use a parameterized SQL call from the DSS backend, passing the vector string as
the first parameter.

```sql
select id, content, metadata, similarity
from dss.match_documents($1::extensions.vector);
```

The defaults return up to five matches with similarity strictly greater than
0.5. Pass `match_threshold` and `match_count` to override them. Results are
nearest first, with ties ordered by ID. The initial setup uses exact cosine
search. [pgvector reference](https://github.com/pgvector/pgvector#querying)

## Verify on a disposable database

Use PostgreSQL with Supabase roles and pgvector available. Before setup, create
the synthetic fixture below as the migration role in an empty database. The
default grants exercise hardening against broad Supabase grants.

```sql
create table public.documents(label text);
insert into public.documents values ('CMS sentinel');
alter default privileges grant all on tables to anon, authenticated, service_role;
alter default privileges grant all on sequences to anon, authenticated, service_role;
alter default privileges grant execute on functions to anon, authenticated, service_role;
```

Run the setup script, then run
`psql -X -v ON_ERROR_STOP=1 -f docs/dss/verify-vector-search.sql` with
`plpgsql.check_asserts` enabled (the default). Use a test administrator that can
create and switch to the synthetic test role and the Supabase API roles. The
checks cover ranking, threshold and limit, invalid vectors, effective grants, and
the effect of a reader-only RLS policy. The fixtures inserted by the smoke test
and the test role roll back. Discard the disposable database to remove the
bootstrap and initial fixture setup.
