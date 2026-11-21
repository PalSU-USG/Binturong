-- Run on a disposable database after setup-vector-search.sql.
begin;
set local plpgsql.check_asserts = on;

insert into dss.documents (content, embedding)
values
  ('orthogonal', ('[0,1' || repeat(',0', 1534) || ']')::extensions.vector),
  ('close', ('[3,4' || repeat(',0', 1534) || ']')::extensions.vector),
  ('exact', ('[1' || repeat(',0', 1535) || ']')::extensions.vector),
  ('zero', ('[' || repeat('0,', 1535) || '0]')::extensions.vector);

do $$
declare
  probe extensions.vector := ('[1' || repeat(',0', 1535) || ']')::extensions.vector;
  api_role text;
begin
  assert array(select content from dss.match_documents(probe)) = array['exact', 'close'];
  assert array(select content from dss.match_documents(probe, 0.5, 1)) = array['exact'];

  foreach api_role in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_schema_privilege(api_role, 'dss', 'USAGE');
    assert not has_table_privilege(api_role, 'dss.documents', 'SELECT');
    assert not has_function_privilege(
      api_role, 'dss.match_documents(extensions.vector,double precision,integer)', 'EXECUTE'
    );
  end loop;
end;
$$;

rollback;
