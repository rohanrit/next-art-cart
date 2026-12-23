-- Truncates every table in the public schema except the ones listed in tables_to_keep.
-- RESTART IDENTITY also resets sequences owned by the truncated tables.
DO $$
DECLARE
  t record;
  tables_to_keep text[] := ARRAY[
    'public.products',
    'public.profiles',
    'public.business_settings',
    'public.user_roles'
  ];
  sql text := 'TRUNCATE ';
BEGIN
  FOR t IN
    SELECT schemaname, tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  LOOP
    -- Skip the tables we want to keep (compare schema-qualified names)
    IF (t.schemaname || '.' || t.tablename) = ANY(tables_to_keep) THEN
      CONTINUE;
    END IF;

    sql := sql || quote_ident(t.schemaname) || '.' || quote_ident(t.tablename) || ', ';
  END LOOP;

  -- RESTART IDENTITY must come after the table list, before CASCADE.
  IF sql <> 'TRUNCATE ' THEN
    sql := rtrim(sql, ', ') || ' RESTART IDENTITY CASCADE;';
    EXECUTE sql;
  END IF;

  RAISE NOTICE 'Successfully truncated all tables except the specified ones';
END $$;
