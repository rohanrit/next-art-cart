-- The branding asset API (/api/branding/[asset]) reads business_settings with
-- the service-role client. service_role bypasses RLS but still needs table
-- privileges, which were never granted for this table.
grant select on public.business_settings to service_role;
