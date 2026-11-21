-- Run with psql -X -v ON_ERROR_STOP=1 against the disposable proof database.
begin;

insert into dss.documents (id, content, metadata, embedding)
values
  (1, 'exact', '{"source":"synthetic"}', ('[1' || repeat(',0', 1535) || ']')::extensions.vector),
  (2, 'close', '{}', ('[3,4' || repeat(',0', 1534) || ']')::extensions.vector),
  (3, 'orthogonal', '{}', ('[0,1' || repeat(',0', 1534) || ']')::extensions.vector),
  (4, 'opposite', '{}', ('[-1' || repeat(',0', 1535) || ']')::extensions.vector);

do $$
declare
  probe extensions.vector := ('[1' || repeat(',0', 1535) || ']')::extensions.vector;
begin
  assert array(select id from dss.match_documents(probe)) = array[1, 2]::bigint[];
  assert array(select id from dss.match_documents(probe, -1, 1)) = array[1]::bigint[];
  assert array(select id from dss.match_documents(probe, 0)) = array[1, 2]::bigint[];
  assert array(select id from dss.match_documents(probe, -1)) = array[1, 2, 3]::bigint[];
  assert not exists (select from dss.match_documents(probe, 0, 0));
  assert (select count(*) from dss.match_documents(probe) where
    content = 'exact' and metadata = '{"source":"synthetic"}' and similarity = 1) = 1;
  assert (select count(*) from dss.match_documents(probe) where
    id = 2 and abs(similarity - 0.6) < 0.000001) = 1;
  assert (select count(*) from public.documents where label = 'CMS sentinel') = 1;

  begin
    perform dss.match_documents('[1]'::extensions.vector);
    raise exception 'Accepted a query with the wrong dimension';
  exception when data_exception then null;
  end;
  begin
    perform dss.match_documents(('[' || repeat('0,', 1535) || '0]')::extensions.vector);
    raise exception 'Accepted a zero query vector';
  exception when invalid_parameter_value then null;
  end;
  begin
    perform dss.match_documents(probe, 0.5, null);
    raise exception 'Accepted an unlimited null count';
  exception when invalid_parameter_value then null;
  end;
  begin
    insert into dss.documents (content, embedding)
    values ('zero', ('[' || repeat('0,', 1535) || '0]')::extensions.vector);
    raise exception 'Stored a zero document vector';
  exception when check_violation then null;
  end;
end;
$$;

do $$
declare
  api_role text;
  probe extensions.vector := ('[1' || repeat(',0', 1535) || ']')::extensions.vector;
begin
  foreach api_role in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_schema_privilege(api_role, 'dss', 'USAGE');
    assert not has_table_privilege(api_role, 'dss.documents', 'SELECT');
    assert not has_sequence_privilege(api_role, 'dss.documents_id_seq', 'USAGE');
    assert not has_function_privilege(
      api_role, 'dss.match_documents(extensions.vector,double precision,integer)', 'EXECUTE'
    );
    execute format('set local role %I', api_role);
    begin
      perform dss.match_documents(probe);
      raise exception 'Search unexpectedly allowed for %', api_role;
    exception when insufficient_privilege then null;
    end;
    reset role;
  end loop;
end;
$$;

-- Prove the invoker sees only rows allowed by a future reader policy.
create role dss_test_reader;
grant usage on schema dss, extensions to dss_test_reader;
grant select on dss.documents to dss_test_reader;
grant execute on function dss.match_documents(extensions.vector, double precision, integer)
  to dss_test_reader;
create policy test_reader on dss.documents for select to dss_test_reader using (id = 2);

set local role dss_test_reader;
do $$
begin
  assert array(select id from dss.match_documents(
    ('[1' || repeat(',0', 1535) || ']')::extensions.vector
  )) = array[2]::bigint[];
end;
$$;

rollback;
