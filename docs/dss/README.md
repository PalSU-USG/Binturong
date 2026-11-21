# Binturong-DSS vector search placeholder

[setup-vector-search.sql](setup-vector-search.sql) creates `dss.documents` and
`dss.match_documents` separately from Payload. It expects the Supabase roles
and pgvector in `extensions`. It preserves the supplied 1,536 dimensions,
cosine similarity above 0.5, and a default limit of five. Access starts
closed to Supabase API roles.

When DSS is ready, confirm the embedding dimensions and server-side database
roles, then review and run the SQL once against the intended database. Use
[verify-vector-search.sql](verify-vector-search.sql) on a disposable database
to smoke-test the setup. [Supabase pgvector reference](https://supabase.com/docs/guides/database/extensions/pgvector)
