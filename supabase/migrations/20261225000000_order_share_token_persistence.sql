-- Persist the raw design/partner share tokens so staff can re-open generated
-- links after a page refresh, and add revoke helpers used when regenerating.

alter table public.design_share_tokens
  add column if not exists token text;

alter table public.order_partner_tokens
  add column if not exists token text;

create or replace function public.create_design_share_token(
  p_order_id uuid,
  p_design_draft_path text default ''
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_stage text;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to create design links';
  end if;

  select o.workflow_stage into v_stage
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_stage <> 'design' then
    raise exception 'Design links can only be created while the order is in the Design stage';
  end if;

  if btrim(coalesce(p_design_draft_path, '')) = '' then
    raise exception 'A draft design image or file link is required';
  end if;

  update public.design_share_tokens
  set revoked_at = coalesce(revoked_at, now())
  where order_id = p_order_id
    and revoked_at is null
    and decision is null;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.design_share_tokens (
    order_id, token_hash, token, design_draft_path, expires_at, created_by
  )
  values (
    p_order_id,
    extensions.digest(v_token, 'sha256'),
    v_token,
    coalesce(p_design_draft_path, ''),
    now() + interval '7 days',
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;

create or replace function public.create_order_partner_token(
  p_order_id uuid,
  p_kind text,
  p_expires_at timestamptz default (now() + interval '7 days')
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
  v_stage text;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to create partner links';
  end if;

  if p_kind not in ('printing', 'delivery') then
    raise exception 'Invalid partner type';
  end if;

  if p_expires_at is null or p_expires_at <= now() or p_expires_at > now() + interval '30 days' then
    raise exception 'Partner link expiry must be within the next 30 days';
  end if;

  select o.workflow_stage into v_stage
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if p_kind = 'printing' and v_stage <> 'printing' then
    raise exception 'Printing links can only be created while the order is in printing';
  end if;

  if p_kind = 'delivery' and v_stage <> 'delivery' then
    raise exception 'Delivery links can only be created while the order is in delivery';
  end if;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.order_partner_tokens (order_id, partner_kind, token_hash, token, expires_at, created_by)
  values (
    p_order_id,
    p_kind,
    extensions.digest(v_token, 'sha256'),
    v_token,
    p_expires_at,
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;

create or replace function public.revoke_design_share_token(p_token_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to revoke design links';
  end if;

  update public.design_share_tokens
  set revoked_at = coalesce(revoked_at, now())
  where id = p_token_id;

  if not found then
    raise exception 'Design link not found';
  end if;
end;
$$;

create or replace function public.revoke_order_partner_token(p_token_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to revoke partner links';
  end if;

  update public.order_partner_tokens
  set revoked_at = coalesce(revoked_at, now())
  where id = p_token_id;

  if not found then
    raise exception 'Partner link not found';
  end if;
end;
$$;

revoke all on function public.revoke_design_share_token(uuid) from public, anon, authenticated;
revoke all on function public.revoke_order_partner_token(uuid) from public, anon, authenticated;
grant execute on function public.revoke_design_share_token(uuid) to authenticated;
grant execute on function public.revoke_order_partner_token(uuid) to authenticated;
