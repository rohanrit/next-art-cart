-- Persist the raw quotation share token so staff can re-open generated links
-- after a page refresh, and allow internal readers to list them.

alter table public.quotation_share_tokens
  add column if not exists token text;

drop policy if exists quotation_share_tokens_read_internal on public.quotation_share_tokens;
create policy quotation_share_tokens_read_internal on public.quotation_share_tokens
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

grant select on public.quotation_share_tokens to authenticated;

create or replace function public.create_quotation_share_token(
  p_quotation_id uuid,
  p_expires_at timestamptz default (now() + interval '7 days')
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_status public.quotation_status;
begin
  if coalesce(auth.role(), '') <> 'service_role'
    and not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
    ) then
    raise exception 'Not authorized to create quotation links';
  end if;

  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'Quotation link expiry must be within the next 30 days';
  end if;

  select q.status into v_status
  from public.quotations q
  where q.id = p_quotation_id
  for update;

  if not found or v_status <> 'submitted' then
    raise exception 'Only submitted quotations can be shared';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.quotation_share_tokens (quotation_id, token_hash, token, expires_at, created_by)
  values (
    p_quotation_id,
    extensions.digest(v_token, 'sha256'),
    v_token,
    p_expires_at,
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;
