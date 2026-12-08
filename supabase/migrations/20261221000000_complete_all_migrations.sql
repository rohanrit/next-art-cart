-- ============================================================
-- Source: 20261221000000_complete_media_assets_migration.sql
-- ============================================================
-- Consolidated schema migration for TheArtCart CRM
-- Generated from the ordered migration set through 20261219000000.
-- Apply this file once to a fresh database.

-- Source: 20261203000000_complete_schema.sql
create extension if not exists pgcrypto with schema extensions;

create type public.app_role as enum ('admin', 'staff');
create type public.product_type as enum ('physical', 'digital');
create type public.enquiry_theme as enum ('Default', 'Modern', 'Minimal', 'Black & White');
create type public.enquiry_interest as enum ('door_magnets', 'pixie_dust_gifts', 'pixie_dust_bags', 'other');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'converted', 'lost');
create type public.quotation_status as enum ('draft', 'submitted', 'approved');
create type public.task_status as enum ('open', 'completed');
create type public.order_status as enum ('new', 'completed');
create type public.admin_notification_event as enum (
  'new_lead',
  'dashboard_accessed',
  'quotation_submitted',
  'customer_viewed_quotation',
  'quotation_approved',
  'order_created'
);
create type public.customer_email_event as enum ('enquiry_received', 'quotation_shared', 'order_created');

alter type public.admin_notification_event add value if not exists 'partner_task_viewed';
alter type public.admin_notification_event add value if not exists 'partner_task_decided';
alter type public.admin_notification_event add value if not exists 'order_at_risk';
alter type public.admin_notification_event add value if not exists 'stage_overdue';
alter type public.admin_notification_event add value if not exists 'deadline_passed';
alter type public.admin_notification_event add value if not exists 'approval_loop_repeat';
alter type public.admin_notification_event add value if not exists 'design_approved';
alter type public.admin_notification_event add value if not exists 'design_rejected';
alter type public.admin_notification_event add value if not exists 'design_task_viewed';

create sequence public.enquiry_number_seq;
create sequence public.quotation_number_seq;
create sequence public.order_number_seq;

create function public.add_working_days(p_start date, p_days integer)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_date date := p_start;
  v_days_added integer := 0;
begin
  if p_start is null or p_days is null or p_days < 0 then
    raise exception 'Start date and a non-negative working-day count are required';
  end if;

  while v_days_added < p_days loop
    v_date := v_date + 1;
    if extract(isodow from v_date) between 1 and 5 then
      v_days_added := v_days_added + 1;
    end if;
  end loop;

  return v_date;
end;
$$;
create function public.generate_enquiry_number()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_number bigint := nextval('public.enquiry_number_seq'::regclass);
begin
  return 'ENQ-' || to_char(current_timestamp, 'YYYY') || '-' ||
    case when v_number < 10000 then lpad(v_number::text, 4, '0') else v_number::text end;
end;
$$;
create function public.generate_quotation_number()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_number bigint := nextval('public.quotation_number_seq'::regclass);
begin
  return 'QUO-' || to_char(current_timestamp, 'YYYY') || '-' ||
    case when v_number < 10000 then lpad(v_number::text, 4, '0') else v_number::text end;
end;
$$;
create function public.generate_order_number()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_number bigint := nextval('public.order_number_seq'::regclass);
begin
  return 'ORD-' || to_char(current_timestamp, 'YYYY') || '-' ||
    case when v_number < 10000 then lpad(v_number::text, 4, '0') else v_number::text end;
end;
$$;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  is_active boolean not null default true,
  plan text not null default 'hobby' check (plan in ('hobby', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  product_code text not null unique,
  name text not null,
  description text not null default '',
  category text not null,
  product_type public.product_type not null default 'physical',
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  pricing_details text not null default '',
  image_url text,
  source_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  enquiry_number text not null unique default public.generate_enquiry_number(),
  name text not null check (length(btrim(name)) > 0),
  email text not null check (email = lower(btrim(email))),
  phone text,
  whatsapp_number text not null,
  country_code text not null,
  product_interest text,
  product_type public.product_type not null default 'physical',
  description text not null default '',
  quantity integer not null default 1 check (quantity > 0),
  target_date date not null,
  travel_date date,
  delivery_area text,
  delivery_city text not null,
  delivery_state text not null,
  delivery_country text not null,
  delivery_pincode text not null,
  theme public.enquiry_theme not null,
  interests public.enquiry_interest[] not null check (cardinality(interests) > 0),
  interest_other text,
  source text not null default 'website_form'
    check (source in ('website_form', 'whatsapp', 'instagram', 'referral', 'walk_in')),
  referral_code text,
  status public.lead_status not null default 'new',
  notes text not null default '',
  owner_id uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quotations (
  id uuid primary key default gen_random_uuid(),
  quotation_number text not null unique default public.generate_quotation_number(),
  lead_id uuid not null references public.leads(id) on delete restrict,
  status public.quotation_status not null default 'draft',
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  due_date date not null,
  delivery_terms text not null default
    'Please allow at least 7 working days to complete and deliver your order. If quotation approval is delayed and fewer than 7 working days remain before the delivery date, the delivery date may be adjusted.',
  document_storage_path text,
  customer_message text not null default '',
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  submitted_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (
    (status = 'draft' and submitted_at is null and approved_at is null) or
    (status = 'submitted' and submitted_at is not null and approved_at is null) or
    (status = 'approved' and submitted_at is not null and approved_at is not null)
  )
);

create table public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_code text not null,
  product_name text not null,
  description text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(14, 2) generated always as (quantity * unit_price) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.quotation_share_tokens (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  viewed_at timestamptz,
  last_used_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.quotation_approvals (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null unique references public.quotations(id) on delete restrict,
  share_token_id uuid not null references public.quotation_share_tokens(id) on delete restrict,
  approver_name text not null check (length(btrim(approver_name)) > 0),
  approved_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null unique references public.leads(id) on delete cascade,
  quotation_id uuid references public.quotations(id) on delete set null,
  title text not null,
  status public.task_status not null default 'open',
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((status = 'completed') = (completed_at is not null))
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default public.generate_order_number(),
  quotation_id uuid not null unique references public.quotations(id) on delete restrict,
  lead_id uuid not null references public.leads(id) on delete restrict,
  status public.order_status not null default 'new',
  due_date date not null,
  original_due_date date not null,
  due_date_adjusted boolean not null default false,
  delivery_method text not null default '',
  carrier_name text not null default '',
  tracking_number text not null default '',
  dispatch_notes text not null default '',
  dispatched_at timestamptz,
  customer_name text not null,
  customer_email text not null,
  whatsapp_number text not null,
  delivery_area text,
  delivery_city text not null,
  delivery_state text not null,
  delivery_country text not null,
  delivery_pincode text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_code text not null,
  product_name text not null,
  description text not null default '',
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  line_total numeric(14, 2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now()
);

create table public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  event_type public.admin_notification_event not null,
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table public.customer_email_outbox (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  quotation_id uuid references public.quotations(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  recipient_email text not null,
  event_type public.customer_email_event not null,
  delivery_status text not null default 'pending'
    check (delivery_status in ('pending', 'sent', 'failed')),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  last_error text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create index leads_status_created_idx on public.leads (status, created_at desc);
create index leads_source_idx on public.leads (source);
create index leads_email_lower_idx on public.leads (lower(email));
create index products_active_name_idx on public.products (is_active, name);
create index quotations_lead_created_idx on public.quotations (lead_id, created_at desc);
create index quotations_status_created_idx on public.quotations (status, created_at desc);
create index quotation_items_order_sort_idx on public.quotation_items (quotation_id, sort_order);
create index quotation_tokens_quote_idx on public.quotation_share_tokens (quotation_id);
create index orders_due_date_idx on public.orders (due_date, status);
create index order_items_order_idx on public.order_items (order_id);
create index admin_notifications_unread_idx on public.admin_notifications (recipient_id, created_at desc)
  where read_at is null;
create index customer_email_outbox_pending_idx on public.customer_email_outbox (created_at)
  where delivery_status = 'pending';

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create function public.has_role(p_user_id uuid, p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = p_user_id
      and p_user_id = auth.uid()
      and ur.role = p_role
      and p.is_active
  );
$$;
create function public.submit_lead(
  p_name text,
  p_whatsapp_number text,
  p_country_code text,
  p_email text,
  p_delivery_area text,
  p_delivery_city text,
  p_delivery_state text,
  p_delivery_country text,
  p_delivery_pincode text,
  p_target_date date,
  p_travel_date date,
  p_theme text,
  p_interests text[],
  p_interest_other text,
  p_source text default 'website_form',
  p_referral_code text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_whatsapp text := btrim(coalesce(p_whatsapp_number, ''));
  v_country_code text := btrim(coalesce(p_country_code, ''));
  v_city text := btrim(coalesce(p_delivery_city, ''));
  v_state text := btrim(coalesce(p_delivery_state, ''));
  v_country text := btrim(coalesce(p_delivery_country, ''));
  v_pincode text := btrim(coalesce(p_delivery_pincode, ''));
  v_source text := coalesce(nullif(btrim(p_source), ''), 'website_form');
  v_theme public.enquiry_theme;
  v_interests public.enquiry_interest[];
  v_product_interest text;
  v_description text;
  v_created_by uuid;
  v_lead_id uuid;
begin
  if v_name = '' or v_whatsapp = '' or v_country_code = '' or
     v_city = '' or v_state = '' or v_country = '' or v_pincode = '' then
    raise exception 'Required enquiry fields are missing';
  end if;

  if length(v_email) > 320 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'A valid email address is required';
  end if;

  if p_target_date is null then
    raise exception 'A needed-by date is required';
  end if;

  if v_source not in ('website_form', 'whatsapp', 'instagram', 'referral', 'walk_in') then
    raise exception 'Unsupported enquiry source';
  end if;

  begin
    v_theme := p_theme::public.enquiry_theme;
    v_interests := coalesce(p_interests, array[]::text[])::public.enquiry_interest[];
  exception
    when invalid_text_representation then
      raise exception 'Unsupported enquiry theme or interest';
  end;

  if cardinality(v_interests) = 0 then
    raise exception 'Select at least one product interest';
  end if;

  select array_to_string(
    array_agg(
      case interest.value
        when 'door_magnets' then 'Door magnets'
        when 'pixie_dust_gifts' then 'Pixie Dust gifts'
        when 'pixie_dust_bags' then 'Pixie Dust bags'
        when 'other' then 'Other'
      end
      order by interest.ordinality
    ),
    ', '
  )
  into v_product_interest
  from unnest(v_interests) with ordinality as interest(value, ordinality);

  v_description := concat_ws(
    '. ',
    'Interests: ' || v_product_interest,
    'Theme: ' || v_theme::text,
    case when 'other' = any(v_interests)
      then 'Other: ' || coalesce(nullif(btrim(p_interest_other), ''), '')
      else null
    end
  );

  select p.id into v_created_by
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active;

  insert into public.leads (
    name, email, phone, whatsapp_number, country_code, product_interest, description,
    delivery_area, delivery_city, delivery_state, delivery_country, delivery_pincode,
    target_date, travel_date, theme, interests, interest_other, source,
    referral_code, created_by
  )
  values (
    v_name, v_email, v_whatsapp, v_whatsapp, v_country_code,
    v_product_interest,
    v_description,
    nullif(btrim(coalesce(p_delivery_area, '')), ''), v_city, v_state, v_country, v_pincode,
    p_target_date, p_travel_date, v_theme, v_interests,
    case when 'other' = any(v_interests)
      then nullif(btrim(coalesce(p_interest_other, '')), '')
      else null
    end,
    v_source, nullif(btrim(coalesce(p_referral_code, '')), ''), v_created_by
  )
  returning id into v_lead_id;

  return v_lead_id;
end;
$$;
create function public.create_quotation_share_token(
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

  insert into public.quotation_share_tokens (quotation_id, token_hash, expires_at, created_by)
  values (
    p_quotation_id,
    extensions.digest(v_token, 'sha256'),
    p_expires_at,
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;
create function public.get_customer_quotation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_token_id uuid;
  v_first_view_token_id uuid;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired quotation link';
  end if;

  select st.id into v_token_id
  from public.quotation_share_tokens st
  join public.quotations q on q.id = st.quotation_id
  where st.token_hash = extensions.digest(p_token, 'sha256')
    and st.revoked_at is null
    and st.expires_at > now()
    and q.status in ('submitted', 'approved');

  if not found then
    raise exception 'Invalid or expired quotation link';
  end if;

  select jsonb_build_object(
    'quotationNumber', q.quotation_number,
    'status', q.status,
    'dueDate', q.due_date,
    'deliveryTerms', q.delivery_terms,
    'orderNumber', (
      select o.order_number from public.orders o where o.quotation_id = q.id
    ),
    'currency', q.currency,
    'submittedAt', q.submitted_at,
    'approvedAt', q.approved_at,
    'customerMessage', q.customer_message,
    'documentStoragePath', q.document_storage_path,
    'customerName', l.name,
    'total', coalesce(sum(qi.line_total), 0),
    'items', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', qi.product_name,
          'description', qi.description,
          'quantity', qi.quantity,
          'unitPrice', qi.unit_price,
          'lineTotal', qi.line_total
        ) order by qi.sort_order, qi.created_at
      ) filter (where qi.id is not null),
      '[]'::jsonb
    )
  )
  into v_result
  from public.quotation_share_tokens st
  join public.quotations q on q.id = st.quotation_id
  join public.leads l on l.id = q.lead_id
  left join public.quotation_items qi on qi.quotation_id = q.id
  where st.token_hash = extensions.digest(p_token, 'sha256')
    and st.revoked_at is null
    and st.expires_at > now()
    and q.status in ('submitted', 'approved')
  group by q.id, l.id;

  if v_result is null then
    raise exception 'Invalid or expired quotation link';
  end if;

  update public.quotation_share_tokens
  set viewed_at = now()
  where id = v_token_id
    and viewed_at is null
  returning id into v_first_view_token_id;

  if found then
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'customer_viewed_quotation',
           'Customer viewed quotation ' || q.quotation_number,
           jsonb_build_object('quotationId', q.id, 'quotationNumber', q.quotation_number, 'leadId', q.lead_id)
    from public.quotation_share_tokens st
    join public.quotations q on q.id = st.quotation_id
    join public.user_roles ur on ur.role = 'admin'
    join public.profiles p on p.id = ur.user_id and p.is_active
    where st.id = v_first_view_token_id;
  end if;

  return v_result;
end;
$$;
create function public.approve_customer_quotation(p_token text, p_approver_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_quotation_id uuid;
  v_status public.quotation_status;
  v_due_date date;
  v_min_due_date date;
  v_approver_name text := btrim(coalesce(p_approver_name, ''));
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired quotation link';
  end if;

  if v_approver_name = '' then
    raise exception 'Approver name is required';
  end if;

  select st.id, st.quotation_id
  into v_token_id, v_quotation_id
  from public.quotation_share_tokens st
  where st.token_hash = extensions.digest(p_token, 'sha256')
    and st.revoked_at is null
    and st.expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid or expired quotation link';
  end if;

  select q.status, q.due_date into v_status, v_due_date
  from public.quotations q
  where q.id = v_quotation_id
  for update;

  if not found or v_status <> 'submitted' then
    raise exception 'This quotation is no longer awaiting approval';
  end if;

  v_min_due_date := public.add_working_days(current_date, 7);
  if v_due_date < v_min_due_date then
    v_due_date := v_min_due_date;
  end if;

  insert into public.quotation_approvals (quotation_id, share_token_id, approver_name)
  values (v_quotation_id, v_token_id, v_approver_name);

  update public.quotation_share_tokens
  set last_used_at = now()
  where id = v_token_id;

  update public.quotations
  set status = 'approved',
      approved_at = now(),
      due_date = v_due_date
  where id = v_quotation_id;

  return v_quotation_id;
end;
$$;
create function public.revoke_quotation_share_token(p_token_id uuid)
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
    raise exception 'Not authorized to revoke quotation links';
  end if;

  update public.quotation_share_tokens
  set revoked_at = coalesce(revoked_at, now())
  where id = p_token_id;

  if not found then
    raise exception 'Quotation link not found';
  end if;
end;
$$;
create function public.submit_quotation(p_quotation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.quotation_status;
  v_document_path text;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to submit quotations';
  end if;

  select q.status, q.document_storage_path
  into v_status, v_document_path
  from public.quotations q
  where q.id = p_quotation_id
  for update;

  if not found or v_status <> 'draft' then
    raise exception 'Only draft quotations can be submitted';
  end if;

  if nullif(btrim(coalesce(v_document_path, '')), '') is null then
    raise exception 'Attach a quotation document before submitting';
  end if;

  if not exists (
    select 1
    from public.quotation_items qi
    where qi.quotation_id = p_quotation_id
  ) then
    raise exception 'Add at least one product before submitting';
  end if;

  update public.quotations
  set status = 'submitted',
      submitted_at = now()
  where id = p_quotation_id;
end;
$$;
create function public.log_dashboard_access()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_name text;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to access the dashboard';
  end if;

  select p.full_name into v_user_name
  from public.profiles p
  where p.id = auth.uid()
    and p.is_active;

  insert into public.admin_notifications (recipient_id, event_type, message, metadata)
  select p.id, 'dashboard_accessed',
         'Dashboard accessed by ' || coalesce(nullif(v_user_name, ''), 'team member'),
         jsonb_build_object('userId', auth.uid())
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.role = 'admin'
    and p.is_active;
end;
$$;
create function public.on_lead_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tasks (lead_id, title)
  values (new.id, 'Prepare quotation for ' || new.name);

  insert into public.customer_email_outbox (lead_id, recipient_email, event_type, metadata)
  values (
    new.id,
    new.email,
    'enquiry_received',
    jsonb_build_object('leadId', new.id, 'enquiryNumber', new.enquiry_number)
  );

  insert into public.admin_notifications (recipient_id, event_type, message, metadata)
  select p.id, 'new_lead', 'New enquiry received: ' || new.enquiry_number,
         jsonb_build_object('leadId', new.id, 'enquiryNumber', new.enquiry_number)
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id
  where ur.role = 'admin'
    and p.is_active;

  return new;
end;
$$;
create function public.on_quotation_status_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead_name text;
  v_order_id uuid;
begin
  if old.status is not distinct from new.status then
    return new;
  end if;

  select l.name into v_lead_name
  from public.leads l
  where l.id = new.lead_id;

  if new.status = 'submitted' then
    insert into public.customer_email_outbox (
      lead_id, quotation_id, recipient_email, event_type, metadata
    )
    select l.id, new.id, l.email, 'quotation_shared',
           jsonb_build_object(
             'quotationId', new.id,
             'quotationNumber', new.quotation_number,
             'dueDate', new.due_date,
             'deliveryTerms', new.delivery_terms
           )
    from public.leads l
    where l.id = new.lead_id;

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'quotation_submitted',
           'Quotation submitted: ' || new.quotation_number || ' for ' || coalesce(v_lead_name, 'lead'),
           jsonb_build_object('quotationId', new.id, 'quotationNumber', new.quotation_number, 'leadId', new.lead_id)
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.role = 'admin'
      and p.is_active;
  elsif new.status = 'approved' then
    insert into public.orders (
      quotation_id, lead_id, due_date, original_due_date, due_date_adjusted,
      customer_name, customer_email, whatsapp_number,
      delivery_area, delivery_city, delivery_state, delivery_country, delivery_pincode
    )
    select new.id, l.id, new.due_date, old.due_date, new.due_date <> old.due_date,
           l.name, l.email, l.whatsapp_number,
           l.delivery_area, l.delivery_city, l.delivery_state, l.delivery_country, l.delivery_pincode
    from public.leads l
    where l.id = new.lead_id
    returning id into v_order_id;

    insert into public.order_items (
      order_id, product_id, product_code, product_name, description, quantity, unit_price
    )
    select v_order_id, qi.product_id, qi.product_code, qi.product_name,
           qi.description, qi.quantity, qi.unit_price
    from public.quotation_items qi
    where qi.quotation_id = new.id;

    update public.tasks
    set status = 'completed',
        quotation_id = new.id,
        completed_at = coalesce(new.approved_at, now())
    where lead_id = new.lead_id;

    insert into public.customer_email_outbox (
      lead_id, quotation_id, order_id, recipient_email, event_type, metadata
    )
    select new.lead_id, new.id, v_order_id, o.customer_email, 'order_created',
           jsonb_build_object(
             'orderId', o.id,
             'orderNumber', o.order_number,
             'quotationId', new.id,
             'quotedDueDate', o.original_due_date,
             'dueDate', o.due_date,
             'dueDateAdjusted', o.due_date_adjusted
           )
    from public.orders o
    where o.id = v_order_id;

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'quotation_approved',
           'Quotation approved: ' || new.quotation_number || ' for ' || coalesce(v_lead_name, 'lead'),
           jsonb_build_object('quotationId', new.id, 'quotationNumber', new.quotation_number, 'leadId', new.lead_id)
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.role = 'admin'
      and p.is_active;

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'order_created',
           'Order created: ' || o.order_number || ' from quotation ' || new.quotation_number,
           jsonb_build_object(
             'orderId', o.id,
             'orderNumber', o.order_number,
             'quotationId', new.id,
             'leadId', new.lead_id,
             'quotedDueDate', o.original_due_date,
             'dueDate', o.due_date,
             'dueDateAdjusted', o.due_date_adjusted
           )
    from public.orders o
    join public.user_roles ur on ur.role = 'admin'
    join public.profiles p on p.id = ur.user_id and p.is_active
    where o.id = v_order_id;
  end if;

  return new;
end;
$$;
create function public.activate_new_user(
  p_user_id uuid,
  p_email text,
  p_full_name text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, is_active)
  values (
    p_user_id,
    lower(btrim(p_email)),
    btrim(p_full_name),
    true
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      is_active = true,
      updated_at = now();

  insert into public.user_roles (user_id, role)
  values (p_user_id, 'staff'::public.app_role)
  on conflict (user_id, role) do nothing;
end;
$$;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

create trigger set_products_updated_at before update on public.products
for each row execute function public.set_updated_at();

create trigger set_leads_updated_at before update on public.leads
for each row execute function public.set_updated_at();

create trigger set_quotations_updated_at before update on public.quotations
for each row execute function public.set_updated_at();

create trigger set_tasks_updated_at before update on public.tasks
for each row execute function public.set_updated_at();

create trigger set_orders_updated_at before update on public.orders
for each row execute function public.set_updated_at();

create trigger lead_created_workflow after insert on public.leads
for each row execute function public.on_lead_created();

create trigger quotation_status_changed after update of status on public.quotations
for each row execute function public.on_quotation_status_changed();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.products enable row level security;
alter table public.leads enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.quotation_share_tokens enable row level security;
alter table public.quotation_approvals enable row level security;
alter table public.tasks enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_notifications enable row level security;
alter table public.customer_email_outbox enable row level security;

create policy profiles_read_self_or_admin on public.profiles
for select to authenticated
using (id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy user_roles_read_self_or_admin on public.user_roles
for select to authenticated
using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy products_read_internal on public.products
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy products_manage_admin on public.products
for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

create policy leads_read_internal on public.leads
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy leads_update_internal on public.leads
for update to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
with check (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy quotations_read_internal on public.quotations
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy quotations_insert_draft_internal on public.quotations
for insert to authenticated
with check (
  status = 'draft'
  and created_by = auth.uid()
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
);

create policy quotations_update_draft_internal on public.quotations
for update to authenticated
using (
  status = 'draft'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
)
with check (
  status = 'draft'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
);

create policy quotation_items_read_internal on public.quotation_items
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy quotation_items_insert_draft_internal on public.quotation_items
for insert to authenticated
with check (
  (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
  and exists (
    select 1 from public.quotations q
    where q.id = quotation_id and q.status = 'draft'
  )
);

create policy quotation_items_update_draft_internal on public.quotation_items
for update to authenticated
using (
  (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
  and exists (
    select 1 from public.quotations q
    where q.id = quotation_id and q.status = 'draft'
  )
)
with check (
  (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
  and exists (
    select 1 from public.quotations q
    where q.id = quotation_id and q.status = 'draft'
  )
);

create policy quotation_items_delete_draft_internal on public.quotation_items
for delete to authenticated
using (
  (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
  and exists (
    select 1 from public.quotations q
    where q.id = quotation_id and q.status = 'draft'
  )
);

create policy quotation_approvals_read_internal on public.quotation_approvals
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy tasks_read_internal on public.tasks
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy orders_read_internal on public.orders
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy order_items_read_internal on public.order_items
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy admin_notifications_read_recipient on public.admin_notifications
for select to authenticated
using (recipient_id = auth.uid());

revoke all on public.profiles, public.user_roles, public.products, public.leads,
  public.quotations, public.quotation_items, public.quotation_share_tokens,
  public.quotation_approvals, public.tasks, public.orders, public.order_items,
  public.admin_notifications, public.customer_email_outbox
from anon, authenticated;

grant select on public.profiles, public.user_roles to authenticated;
grant select, insert, update, delete on public.products to authenticated;
grant select, update on public.leads to authenticated;
grant select, insert, update on public.quotations to authenticated;
grant select, insert, update, delete on public.quotation_items to authenticated;
grant select on public.quotation_approvals, public.tasks, public.orders, public.order_items,
  public.admin_notifications to authenticated;
grant usage, select on sequence public.quotation_number_seq to authenticated;
grant select, update on public.customer_email_outbox to service_role;
grant usage on schema public to anon, authenticated, service_role;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.add_working_days(date, integer) from public, anon, authenticated;
revoke all on function public.generate_enquiry_number() from public, anon, authenticated;
revoke all on function public.generate_quotation_number() from public, anon, authenticated;
revoke all on function public.generate_order_number() from public, anon, authenticated;
revoke all on function public.on_lead_created() from public, anon, authenticated;
revoke all on function public.on_quotation_status_changed() from public, anon, authenticated;
revoke all on function public.has_role(uuid, public.app_role) from public, anon, authenticated;
revoke all on function public.submit_lead(
  text, text, text, text, text, text, text, text, text, date, date, text, text[], text, text, text
) from public, anon, authenticated;
revoke all on function public.create_quotation_share_token(uuid, timestamptz) from public, anon, authenticated;
revoke all on function public.get_customer_quotation(text) from public, anon, authenticated;
revoke all on function public.approve_customer_quotation(text, text) from public, anon, authenticated;
revoke all on function public.revoke_quotation_share_token(uuid) from public, anon, authenticated;
revoke all on function public.submit_quotation(uuid) from public, anon, authenticated;
revoke all on function public.log_dashboard_access() from public, anon, authenticated;

grant execute on function public.has_role(uuid, public.app_role) to authenticated;
grant execute on function public.has_role(uuid, public.app_role) to service_role;
grant execute on function public.generate_enquiry_number() to authenticated;
grant execute on function public.generate_quotation_number() to authenticated;
grant execute on function public.submit_lead(
  text, text, text, text, text, text, text, text, text, date, date, text, text[], text, text, text
) to anon, authenticated;
grant execute on function public.create_quotation_share_token(uuid, timestamptz) to authenticated;
grant execute on function public.create_quotation_share_token(uuid, timestamptz) to service_role;
grant execute on function public.get_customer_quotation(text) to anon, authenticated;
grant execute on function public.approve_customer_quotation(text, text) to anon, authenticated;
grant execute on function public.revoke_quotation_share_token(uuid) to authenticated;
grant execute on function public.submit_quotation(uuid) to authenticated;
grant execute on function public.log_dashboard_access() to authenticated;
revoke all on function public.activate_new_user(uuid, text, text) from public, anon, authenticated;
grant execute on function public.activate_new_user(uuid, text, text) to anon, authenticated, service_role;


insert into storage.buckets (id, name, public)
values ('quotation-files', 'quotation-files', false)
on conflict (id) do update set public = false;

create policy workflow_staff_manage_quotation_files on storage.objects
for all to authenticated
using (
  bucket_id = 'quotation-files'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
)
with check (
  bucket_id = 'quotation-files'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
);

-- Source: 20261205000000_quotation_inline_form.sql
alter table public.quotations
  add column if not exists customization_brief text not null default '',
  add column if not exists subtotal numeric(12, 2) not null default 0 check (subtotal >= 0),
  add column if not exists discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  add column if not exists packaging_amount numeric(12, 2) not null default 0 check (packaging_amount >= 0),
  add column if not exists tax_amount numeric(12, 2) not null default 0 check (tax_amount >= 0),
  add column if not exists total_amount numeric(14, 2) not null default 0,
  add column if not exists promised_date date,
  add column if not exists payment_status text not null default 'pending'
    check (payment_status in ('pending', 'received')),
  add column if not exists notes text not null default '';

create or replace function public.submit_quotation(p_quotation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.quotation_status;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to submit quotations';
  end if;

  select q.status into v_status
  from public.quotations q
  where q.id = p_quotation_id
  for update;

  if not found or v_status <> 'draft' then
    raise exception 'Only draft quotations can be submitted';
  end if;

  if not exists (
    select 1
    from public.quotation_items qi
    where qi.quotation_id = p_quotation_id
  ) then
    raise exception 'Add at least one product before submitting';
  end if;

  update public.quotations
  set status = 'submitted',
      submitted_at = now()
  where id = p_quotation_id;
end;
$$;

-- Source: 20261205010000_customer_quotation_financials.sql
create or replace function public.get_customer_quotation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_token_id uuid;
  v_first_view_token_id uuid;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired quotation link';
  end if;

  select st.id into v_token_id
  from public.quotation_share_tokens st
  join public.quotations q on q.id = st.quotation_id
  where st.token_hash = extensions.digest(p_token, 'sha256')
    and st.revoked_at is null
    and st.expires_at > now()
    and q.status in ('submitted', 'approved');

  if not found then
    raise exception 'Invalid or expired quotation link';
  end if;

  select jsonb_build_object(
    'quotationNumber', q.quotation_number,
    'status', q.status,
    'dueDate', q.due_date,
    'promisedDate', q.promised_date,
    'deliveryTerms', q.delivery_terms,
    'orderNumber', (
      select o.order_number from public.orders o where o.quotation_id = q.id
    ),
    'currency', q.currency,
    'submittedAt', q.submitted_at,
    'approvedAt', q.approved_at,
    'customerMessage', q.customer_message,
    'documentStoragePath', q.document_storage_path,
    'customizationBrief', q.customization_brief,
    'paymentStatus', q.payment_status,
    'subtotal', q.subtotal,
    'discountAmount', q.discount_amount,
    'packagingAmount', q.packaging_amount,
    'taxAmount', q.tax_amount,
    'totalAmount', q.total_amount,
    'customerName', l.name,
    'total', coalesce(sum(qi.line_total), 0),
    'items', coalesce(
      jsonb_agg(
        jsonb_build_object(
          'name', qi.product_name,
          'description', qi.description,
          'quantity', qi.quantity,
          'unitPrice', qi.unit_price,
          'lineTotal', qi.line_total
        ) order by qi.sort_order, qi.created_at
      ) filter (where qi.id is not null),
      '[]'::jsonb
    )
  )
  into v_result
  from public.quotation_share_tokens st
  join public.quotations q on q.id = st.quotation_id
  join public.leads l on l.id = q.lead_id
  left join public.quotation_items qi on qi.quotation_id = q.id
  where st.token_hash = extensions.digest(p_token, 'sha256')
    and st.revoked_at is null
    and st.expires_at > now()
    and q.status in ('submitted', 'approved')
  group by q.id, l.id;

  if v_result is null then
    raise exception 'Invalid or expired quotation link';
  end if;

  update public.quotation_share_tokens
  set viewed_at = now()
  where id = v_token_id
    and viewed_at is null
  returning id into v_first_view_token_id;

  if found then
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'customer_viewed_quotation',
           'Customer viewed quotation ' || q.quotation_number,
           jsonb_build_object('quotationId', q.id, 'quotationNumber', q.quotation_number, 'leadId', q.lead_id)
    from public.quotation_share_tokens st
    join public.quotations q on q.id = st.quotation_id
    join public.user_roles ur on ur.role = 'admin'
    join public.profiles p on p.id = ur.user_id and p.is_active
    where st.id = v_first_view_token_id;
  end if;

  return v_result;
end;
$$;

-- Source: 20261205020000_order_workflow.sql
alter table public.orders
  add column if not exists workflow_stage text not null default 'design',
  add column if not exists workflow_substep text not null default 'design_draft',
  add column if not exists stage_updated_at timestamptz not null default now(),
  add column if not exists completed_at timestamptz,
  add column if not exists rejection_reason text not null default '';

alter table public.orders drop constraint if exists orders_workflow_stage_check;
alter table public.orders add constraint orders_workflow_stage_check
  check (workflow_stage in ('design', 'printing', 'packaging', 'delivery', 'completed'));

create table if not exists public.order_stage_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  stage text not null,
  substep text not null default '',
  action text not null check (action in ('advance', 'return', 'complete')),
  note text not null default '',
  created_by uuid references public.profiles(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index if not exists order_stage_events_order_idx
  on public.order_stage_events (order_id, created_at desc);

alter table public.order_stage_events enable row level security;

create policy order_stage_events_read_internal on public.order_stage_events
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

grant select on public.order_stage_events to authenticated;

create or replace function public.advance_order_stage(
  p_order_id uuid,
  p_stage text,
  p_substep text,
  p_action text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exists boolean;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to update orders';
  end if;

  if p_stage not in ('design', 'printing', 'packaging', 'delivery', 'completed') then
    raise exception 'Invalid workflow stage';
  end if;

  if p_action not in ('advance', 'return', 'complete') then
    raise exception 'Invalid workflow action';
  end if;

  select true into v_exists from public.orders where id = p_order_id for update;
  if not coalesce(v_exists, false) then
    raise exception 'Order not found';
  end if;

  update public.orders
  set workflow_stage = p_stage,
      workflow_substep = p_substep,
      stage_updated_at = now(),
      completed_at = case when p_stage = 'completed' then now() else completed_at end,
      status = case
        when p_stage = 'completed' then 'completed'::public.order_status
        else 'new'::public.order_status
      end,
      rejection_reason = case when p_action = 'return' then coalesce(p_note, '') else rejection_reason end
  where id = p_order_id;

  insert into public.order_stage_events (order_id, stage, substep, action, note, created_by)
  values (p_order_id, p_stage, p_substep, p_action, coalesce(btrim(coalesce(p_note, '')), ''), auth.uid());
end;
$$;

grant execute on function public.advance_order_stage(uuid, text, text, text, text) to authenticated;

-- Source: 20261205025000_partner_notification_events.sql

-- Source: 20261205030000_order_partner_approvals.sql
create table if not exists public.order_partner_tokens (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  partner_kind text not null check (partner_kind in ('printing', 'delivery')),
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  viewed_at timestamptz,
  last_used_at timestamptz,
  decision text check (decision in ('approved', 'rejected')),
  decision_note text not null default '',
  decision_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists order_partner_tokens_order_idx
  on public.order_partner_tokens (order_id, partner_kind);

alter table public.order_partner_tokens enable row level security;

create policy order_partner_tokens_read_internal on public.order_partner_tokens
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

grant select on public.order_partner_tokens to authenticated;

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

  insert into public.order_partner_tokens (order_id, partner_kind, token_hash, expires_at, created_by)
  values (
    p_order_id,
    p_kind,
    extensions.digest(v_token, 'sha256'),
    p_expires_at,
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;

create or replace function public.get_order_partner_task(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_token_id uuid;
  v_first_view uuid;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired partner link';
  end if;

  select t.id into v_token_id
  from public.order_partner_tokens t
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if not found then
    raise exception 'Invalid or expired partner link';
  end if;

  select jsonb_build_object(
    'kind', t.partner_kind,
    'decision', t.decision,
    'decisionNote', t.decision_note,
    'decisionAt', t.decision_at,
    'orderNumber', o.order_number,
    'customerName', o.customer_name,
    'dueDate', o.due_date,
    'deliveryArea', o.delivery_area,
    'deliveryCity', o.delivery_city,
    'deliveryState', o.delivery_state,
    'deliveryCountry', o.delivery_country,
    'deliveryPincode', o.delivery_pincode,
    'currency', q.currency,
    'deliveryTerms', q.delivery_terms,
    'designDraftPath', (
      select dst.design_draft_path
      from public.design_share_tokens dst
      where dst.order_id = o.id
        and dst.decision = 'approved'
        and dst.revoked_at is null
      order by dst.decision_at desc nulls last, dst.created_at desc
      limit 1
    ),
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'name', oi.product_name,
          'code', oi.product_code,
          'description', oi.description,
          'quantity', oi.quantity,
          'unitPrice', oi.unit_price,
          'lineTotal', oi.line_total
        ) order by oi.created_at
      )
      from public.order_items oi
      where oi.order_id = o.id
    ), '[]'::jsonb)
  )
  into v_result
  from public.order_partner_tokens t
  join public.orders o on o.id = t.order_id
  join public.quotations q on q.id = o.quotation_id
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if v_result is null then
    raise exception 'Invalid or expired partner link';
  end if;

  update public.order_partner_tokens
  set viewed_at = now()
  where id = v_token_id
    and viewed_at is null
  returning id into v_first_view;

  if found then
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'partner_task_viewed',
           'Partner viewed ' || t.partner_kind || ' task for ' || o.order_number,
           jsonb_build_object('orderId', o.id, 'orderNumber', o.order_number, 'kind', t.partner_kind)
    from public.order_partner_tokens t
    join public.orders o on o.id = t.order_id
    join public.user_roles ur on ur.role = 'admin'
    join public.profiles p on p.id = ur.user_id and p.is_active
    where t.id = v_first_view;
  end if;

  return v_result;
end;
$$;

create or replace function public.decide_order_partner_task(
  p_token text,
  p_decision text,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_order_id uuid;
  v_kind text;
  v_existing_decision text;
  v_order_number text;
  v_stage text;
  v_substep text;
  v_new_stage text;
  v_new_substep text;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired partner link';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid partner decision';
  end if;

  select t.id, t.order_id, t.partner_kind, t.decision
  into v_token_id, v_order_id, v_kind, v_existing_decision
  from public.order_partner_tokens t
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid or expired partner link';
  end if;

  if v_existing_decision is not null then
    raise exception 'This partner task has already been decided';
  end if;

  select o.order_number, o.workflow_stage, o.workflow_substep
  into v_order_number, v_stage, v_substep
  from public.orders o
  where o.id = v_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if p_decision = 'approved' then
    if v_kind = 'printing' then
      v_new_stage := 'packaging';
      v_new_substep := 'packaging_verify';
    else
      v_new_stage := 'completed';
      v_new_substep := 'completed';
    end if;

    update public.orders
    set workflow_stage = v_new_stage,
        workflow_substep = v_new_substep,
        stage_updated_at = now(),
        completed_at = case when v_new_stage = 'completed' then now() else completed_at end,
        status = case
          when v_new_stage = 'completed' then 'completed'::public.order_status
          else 'new'::public.order_status
        end
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, v_new_stage, v_new_substep,
      case when v_new_stage = 'completed' then 'complete' else 'advance' end,
      coalesce(btrim(coalesce(p_note, '')), 'Approved by ' || v_kind || ' partner')
    );
  else
    update public.orders
    set rejection_reason = coalesce(nullif(btrim(coalesce(p_note, '')), ''), rejection_reason)
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, v_stage, v_substep, 'return',
      coalesce(nullif(btrim(coalesce(p_note, '')), ''), 'Rejected by ' || v_kind || ' partner')
    );
  end if;

  update public.order_partner_tokens
  set decision = p_decision,
      decision_note = coalesce(btrim(coalesce(p_note, '')), ''),
      decision_at = now(),
      last_used_at = now()
  where id = v_token_id;

  insert into public.admin_notifications (recipient_id, event_type, message, metadata)
  select p.id, 'partner_task_decided',
         'Partner ' || p_decision || ' ' || v_kind || ' task for ' || v_order_number,
         jsonb_build_object(
           'orderId', v_order_id,
           'orderNumber', v_order_number,
           'kind', v_kind,
           'decision', p_decision
         )
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id and p.is_active
  where ur.role = 'admin';

  return v_order_id;
end;
$$;

grant execute on function public.create_order_partner_token(uuid, text, timestamptz) to authenticated;
grant execute on function public.get_order_partner_task(text) to anon, authenticated;
grant execute on function public.decide_order_partner_task(text, text, text) to anon, authenticated;

-- Source: 20261212000000_design_share_tokens.sql
create table if not exists public.design_share_tokens (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  design_draft_path text not null default '',
  expires_at timestamptz not null,
  viewed_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.design_share_tokens enable row level security;

create policy design_share_tokens_read_internal on public.design_share_tokens
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

grant select on public.design_share_tokens to authenticated;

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
  v_min_due_date date;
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

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  insert into public.design_share_tokens (order_id, token_hash, design_draft_path, expires_at, created_by)
  values (
    p_order_id,
    extensions.digest(v_token, 'sha256'),
    p_design_draft_path,
    now() + interval '7 days',
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;

create or replace function public.get_design_task(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_token_id uuid;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired design link';
  end if;

  select t.id into v_token_id
  from public.design_share_tokens t
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if not found then
    raise exception 'Invalid or expired design link';
  end if;

  select jsonb_build_object(
    'orderNumber', o.order_number,
    'customerName', o.customer_name,
    'dueDate', o.due_date,
    'designDraftPath', t.design_draft_path,
    'currency', q.currency,
    'deliveryTerms', q.delivery_terms
  )
  into v_result
  from public.design_share_tokens t
  join public.orders o on o.id = t.order_id
  join public.quotations q on q.id = o.quotation_id
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if v_result is null then
    raise exception 'Invalid or expired design link';
  end if;

  update public.design_share_tokens
  set viewed_at = now()
  where id = v_token_id
    and viewed_at is null;

  insert into public.admin_notifications (recipient_id, event_type, message, metadata)
  select p.id, 'design_task_viewed',
         'Client viewed design task for ' || o.order_number,
         jsonb_build_object('orderId', o.id, 'orderNumber', o.order_number)
  from public.user_roles ur
  join public.profiles p on p.id = ur.user_id and p.is_active
  where ur.role = 'admin';

  return v_result;
end;
$$;

create or replace function public.decide_design_task(
  p_token text,
  p_decision text,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_order_id uuid;
  v_kind text default 'design';
  v_order_number text;
  v_stage text;
  v_substep text;
  v_rejection_reason text;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired design link';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid design decision';
  end if;

  select t.id, t.order_id, o.order_number, o.workflow_stage, o.workflow_substep
  into v_token_id, v_order_id, v_order_number, v_stage, v_substep
  from public.design_share_tokens t
  join public.orders o on o.id = t.order_id
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid or expired design link';
  end if;

  if p_decision = 'approved' then
    update public.orders
    set workflow_stage = 'printing',
        workflow_substep = 'design_approved',
        stage_updated_at = now(),
        status = 'new'::public.order_status
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, 'printing', 'design_approved', 'advance',
      coalesce(btrim(coalesce(p_note, '')), 'Design approved by client')
    );

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'design_approved',
           'Client approved design for ' || v_order_number,
           jsonb_build_object('orderId', v_order_id, 'orderNumber', v_order_number)
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  else
    v_rejection_reason := coalesce(nullif(btrim(coalesce(p_note, '')), ''), null);

    update public.orders
    set rejection_reason = v_rejection_reason
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, v_stage, v_substep, 'return',
      coalesce(btrim(coalesce(p_note, '')), 'Design revision requested by client')
    );

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'design_rejected',
           'Client rejected design for ' || v_order_number,
           jsonb_build_object('orderId', v_order_id, 'orderNumber', v_order_number)
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  end if;

  update public.design_share_tokens
  set decision = p_decision,
      decision_note = coalesce(btrim(coalesce(p_note, '')), ''),
      decision_at = now(),
      last_used_at = now()
  where id = v_token_id;

  return v_order_id;
end;
$$;

grant execute on function public.create_design_share_token(uuid, text) to authenticated;
grant execute on function public.get_design_task(text) to anon, authenticated;
grant execute on function public.decide_design_task(text, text, text) to anon, authenticated;

-- Source: 20261218000000_delay_notification_events.sql

-- Source: 20261219000000_workflow_alignment.sql
alter table public.design_share_tokens
  add column if not exists revoked_at timestamptz,
  add column if not exists decision text,
  add column if not exists decision_note text not null default '',
  add column if not exists decision_at timestamptz,
  add column if not exists last_used_at timestamptz;

alter table public.design_share_tokens
  drop constraint if exists design_share_tokens_decision_check;
alter table public.design_share_tokens
  add constraint design_share_tokens_decision_check
  check (decision in ('approved', 'rejected'));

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
    order_id, token_hash, design_draft_path, expires_at, created_by
  )
  values (
    p_order_id,
    extensions.digest(v_token, 'sha256'),
    coalesce(p_design_draft_path, ''),
    now() + interval '7 days',
    (select p.id from public.profiles p where p.id = auth.uid() and p.is_active)
  );

  return v_token;
end;
$$;

create or replace function public.get_design_task(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_token_id uuid;
  v_first_view_token_id uuid;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired design link';
  end if;

  select t.id into v_token_id
  from public.design_share_tokens t
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if not found then
    raise exception 'Invalid or expired design link';
  end if;

  select jsonb_build_object(
    'kind', 'design',
    'decision', t.decision,
    'decisionNote', t.decision_note,
    'decisionAt', t.decision_at,
    'orderNumber', o.order_number,
    'customerName', o.customer_name,
    'dueDate', o.due_date,
    'designDraftPath', t.design_draft_path,
    'currency', q.currency,
    'deliveryTerms', q.delivery_terms
  )
  into v_result
  from public.design_share_tokens t
  join public.orders o on o.id = t.order_id
  join public.quotations q on q.id = o.quotation_id
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now();

  if v_result is null then
    raise exception 'Invalid or expired design link';
  end if;

  update public.design_share_tokens
  set viewed_at = now()
  where id = v_token_id
    and viewed_at is null
  returning id into v_first_view_token_id;

  if found then
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'design_task_viewed',
           'Client viewed design task for ' || o.order_number,
           jsonb_build_object('orderId', o.id, 'orderNumber', o.order_number)
    from public.design_share_tokens t
    join public.orders o on o.id = t.order_id
    join public.user_roles ur on ur.role = 'admin'
    join public.profiles p on p.id = ur.user_id and p.is_active
    where t.id = v_first_view_token_id;
  end if;

  return v_result;
end;
$$;

create or replace function public.decide_design_task(
  p_token text,
  p_decision text,
  p_note text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token_id uuid;
  v_order_id uuid;
  v_order_number text;
  v_stage text;
  v_substep text;
  v_existing_decision text;
  v_rejection_reason text;
begin
  if p_token is null or length(p_token) <> 64 then
    raise exception 'Invalid or expired design link';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid design decision';
  end if;

  select t.id, t.order_id, t.decision, o.order_number, o.workflow_stage, o.workflow_substep
  into v_token_id, v_order_id, v_existing_decision, v_order_number, v_stage, v_substep
  from public.design_share_tokens t
  join public.orders o on o.id = t.order_id
  where t.token_hash = extensions.digest(p_token, 'sha256')
    and t.revoked_at is null
    and t.expires_at > now()
  for update;

  if not found then
    raise exception 'Invalid or expired design link';
  end if;

  if v_existing_decision is not null then
    raise exception 'This design task has already been decided';
  end if;

  if v_stage <> 'design' then
    raise exception 'The order is no longer in the Design stage';
  end if;

  if p_decision = 'approved' then
    update public.orders
    set workflow_stage = 'printing',
        workflow_substep = 'printing_share',
        stage_updated_at = now(),
        status = 'new'::public.order_status
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, 'printing', 'printing_share', 'advance',
      coalesce(nullif(btrim(coalesce(p_note, '')), ''), 'Design approved by client')
    );

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'design_approved',
           'Client approved design for ' || v_order_number,
           jsonb_build_object('orderId', v_order_id, 'orderNumber', v_order_number)
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  else
    v_rejection_reason := nullif(btrim(coalesce(p_note, '')), '');

    update public.orders
    set rejection_reason = v_rejection_reason
    where id = v_order_id;

    insert into public.order_stage_events (order_id, stage, substep, action, note)
    values (
      v_order_id, v_stage, v_substep, 'return',
      coalesce(v_rejection_reason, 'Design revision requested by client')
    );

    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'design_rejected',
           'Client rejected design for ' || v_order_number,
           jsonb_build_object(
             'orderId', v_order_id,
             'orderNumber', v_order_number,
             'reason', coalesce(v_rejection_reason, '')
           )
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  end if;

  update public.design_share_tokens
  set decision = p_decision,
      decision_note = coalesce(btrim(coalesce(p_note, '')), ''),
      decision_at = now(),
      last_used_at = now()
  where id = v_token_id;

  return v_order_id;
end;
$$;

create or replace function public.check_order_deadlines(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_stage text;
  v_substep text;
  v_due_date date;
  v_now date := current_date;
  v_stage_start timestamptz;
  v_expected_days integer;
  v_elapsed_days integer;
  v_stage_progress numeric := 0;
  v_actual_progress numeric := 0;
  v_expected_progress numeric := 0;
  v_return_count integer;
  v_msg text;
begin
  select * into v_order
  from public.orders
  where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;

  v_stage := v_order.workflow_stage;
  v_substep := v_order.workflow_substep;
  v_due_date := v_order.due_date;

  if v_stage = 'completed' then
    return;
  end if;

  case v_stage
    when 'design' then v_expected_days := 7;
    when 'printing' then v_expected_days := 7;
    when 'packaging' then v_expected_days := 3;
    when 'delivery' then v_expected_days := 7;
    else v_expected_days := 7;
  end case;

  select max(created_at) into v_stage_start
  from public.order_stage_events
  where order_id = p_order_id
    and stage = v_stage;

  if v_stage_start is null then
    v_stage_start := v_order.created_at;
  end if;

  v_elapsed_days := greatest(0, v_now - v_stage_start::date);
  v_stage_progress := greatest(
    0,
    least(100, (v_elapsed_days::numeric / nullif(v_expected_days, 0)) * 100)
  );

  case v_stage
    when 'design' then v_actual_progress := 0;
    when 'printing' then
      v_actual_progress := case v_substep
        when 'printing_share' then 20
        when 'printing_qc' then 30
        when 'printing_approved' then 40
        else 20
      end;
    when 'packaging' then
      v_actual_progress := case v_substep
        when 'packaging_verify' then 40
        when 'packaging_documents' then 45
        when 'packaging_finalize' then 50
        else 40
      end;
    when 'delivery' then
      v_actual_progress := case v_substep
        when 'delivery_dispatch' then 50
        when 'delivery_track' then 75
        when 'delivery_approved' then 100
        else 50
      end;
  end case;

  v_expected_progress := greatest(
    0,
    least(
      100,
      round(
        (
          extract(epoch from v_now::timestamp - v_order.created_at::timestamp)
          / nullif(extract(epoch from v_due_date::timestamp - v_order.created_at::timestamp), 0)
        ) * 100
      )
    )
  );

  if v_stage_progress >= 90 and v_stage_progress < 100 then
    v_msg := 'Order ' || v_order.order_number || ' is at risk of missing its deadline. Current stage: ' || v_stage || ', sub-step: ' || v_substep || ', elapsed: ' || v_elapsed_days || ' days, expected: ' || v_expected_days || ' days.';
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'order_at_risk',
           v_msg,
           jsonb_build_object(
             'orderId', v_order.id,
             'orderNumber', v_order.order_number,
             'customer', v_order.customer_name,
             'stage', v_stage,
             'substep', v_substep,
             'expectedProgress', round(v_expected_progress),
             'actualProgress', round(v_actual_progress),
             'dueDate', v_due_date,
             'elapsedDays', v_elapsed_days,
             'expectedDays', v_expected_days,
             'reason', 'Stage has reached 90 percent of its allocated time'
           )
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  end if;

  if v_due_date < v_now then
    v_msg := 'Order ' || v_order.order_number || ' deadline has passed (due date was ' || v_due_date || '). Current stage: ' || v_stage || ', sub-step: ' || v_substep || '.';
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'deadline_passed',
           v_msg,
           jsonb_build_object(
             'orderId', v_order.id,
             'orderNumber', v_order.order_number,
             'customer', v_order.customer_name,
             'stage', v_stage,
             'substep', v_substep,
             'expectedProgress', 100,
             'actualProgress', round(v_actual_progress),
             'dueDate', v_due_date,
             'elapsedDays', v_elapsed_days,
             'reason', 'Deadline passed before workflow completion'
           )
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  end if;

  select count(*) into v_return_count
  from public.order_stage_events
  where order_id = p_order_id
    and stage = v_stage
    and action = 'return';

  if v_return_count >= 3 then
    v_msg := 'Order ' || v_order.order_number || ' has experienced ' || v_return_count || ' returns in the ' || v_stage || ' stage. Current sub-step: ' || v_substep || '.';
    insert into public.admin_notifications (recipient_id, event_type, message, metadata)
    select p.id, 'approval_loop_repeat',
           v_msg,
           jsonb_build_object(
             'orderId', v_order.id,
             'orderNumber', v_order.order_number,
             'customer', v_order.customer_name,
             'stage', v_stage,
             'substep', v_substep,
             'expectedProgress', round(v_expected_progress),
             'actualProgress', round(v_actual_progress),
             'dueDate', v_due_date,
             'elapsedDays', v_elapsed_days,
             'returnCount', v_return_count,
             'reason', 'Approval loop repeated at least 3 times'
           )
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id and p.is_active
    where ur.role = 'admin';
  end if;
end;
$$;

create or replace function public.advance_order_stage(
  p_order_id uuid,
  p_stage text,
  p_substep text,
  p_action text,
  p_note text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current_stage text;
  v_current_substep text;
begin
  if not (
    public.has_role(auth.uid(), 'admin') or
    public.has_role(auth.uid(), 'staff')
  ) then
    raise exception 'Not authorized to update orders';
  end if;

  if p_stage not in ('design', 'printing', 'packaging', 'delivery', 'completed') then
    raise exception 'Invalid workflow stage';
  end if;

  if p_action not in ('advance', 'return', 'complete') then
    raise exception 'Invalid workflow action';
  end if;

  select o.workflow_stage, o.workflow_substep
  into v_current_stage, v_current_substep
  from public.orders o
  where o.id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found';
  end if;

  if v_current_stage = 'completed' then
    raise exception 'Completed orders cannot be updated';
  end if;

  if v_current_stage = 'design' then
    raise exception 'Design decisions must be recorded through the secure design approval link';
  end if;

  if p_action = 'advance'
    and v_current_stage in ('printing', 'delivery') then
    raise exception 'Printing and delivery advances require their secure partner approval links';
  end if;

  if p_action = 'return' and btrim(coalesce(p_note, '')) = '' then
    raise exception 'A return note is required';
  end if;

  update public.orders
  set workflow_stage = p_stage,
      workflow_substep = p_substep,
      stage_updated_at = now(),
      completed_at = case when p_stage = 'completed' then now() else completed_at end,
      status = case
        when p_stage = 'completed' then 'completed'::public.order_status
        else 'new'::public.order_status
      end,
      rejection_reason = case
        when p_action = 'return' then btrim(coalesce(p_note, ''))
        else rejection_reason
      end
  where id = p_order_id;

  insert into public.order_stage_events (
    order_id, stage, substep, action, note, created_by
  )
  values (
    p_order_id,
    p_stage,
    p_substep,
    p_action,
    btrim(coalesce(p_note, '')),
    auth.uid()
  );
end;
$$;

grant execute on function public.create_design_share_token(uuid, text) to authenticated, service_role;
grant execute on function public.get_design_task(text) to anon, authenticated, service_role;
grant execute on function public.decide_design_task(text, text, text) to anon, authenticated, service_role;
grant execute on function public.check_order_deadlines(uuid) to authenticated, service_role;
grant execute on function public.advance_order_stage(uuid, text, text, text, text) to authenticated, service_role;

create or replace function public.update_order_delivery_details(
  p_order_id uuid,
  p_delivery_method text default '',
  p_carrier_name text default '',
  p_tracking_number text default '',
  p_dispatch_notes text default ''
)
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
    raise exception 'Not authorized to update delivery details';
  end if;

  update public.orders
  set delivery_method = btrim(coalesce(p_delivery_method, '')),
      carrier_name = btrim(coalesce(p_carrier_name, '')),
      tracking_number = btrim(coalesce(p_tracking_number, '')),
      dispatch_notes = btrim(coalesce(p_dispatch_notes, '')),
      dispatched_at = coalesce(dispatched_at, now()),
      updated_at = now()
  where id = p_order_id;

  if not found then
    raise exception 'Order not found';
  end if;
end;
$$;

grant execute on function public.update_order_delivery_details(uuid, text, text, text, text)
  to authenticated, service_role;

alter table public.profiles
  add column if not exists phone text,
  add column if not exists country_code text;

create table if not exists public.business_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'TheArtCart',
  support_email text not null default '',
  country_code text not null default 'IN',
  whatsapp_number text not null default '',
  gstin text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.business_settings (id)
values (1)
on conflict (id) do nothing;

alter table public.business_settings enable row level security;

create policy business_settings_read_internal on public.business_settings
for select to authenticated
using (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'));

create policy business_settings_manage_admin on public.business_settings
for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

create policy profiles_update_admin on public.profiles
for update to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

create policy user_roles_manage_admin on public.user_roles
for all to authenticated
using (public.has_role(auth.uid(), 'admin'))
with check (public.has_role(auth.uid(), 'admin'));

grant select on public.business_settings to authenticated;
grant insert, update on public.business_settings to authenticated;
grant update on public.profiles to authenticated;
grant insert, update, delete on public.user_roles to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_stage_events'
  ) then
    alter publication supabase_realtime add table public.order_stage_events;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'design_share_tokens'
  ) then
    alter publication supabase_realtime add table public.design_share_tokens;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'order_partner_tokens'
  ) then
    alter publication supabase_realtime add table public.order_partner_tokens;
  end if;
end;
$$;

-- Source: 20261220000000_media_assets_table.sql
-- Media assets table for TheArtCart CMS.
-- Stores uploaded files/documents used across the platform (quotes, designs, orders, general).
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  bucket_id text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  checksum text,
  scope text not null default 'general',
  project_id uuid references public.profiles(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_scope_idx on public.media_assets (scope);
create index if not exists media_assets_project_id_idx on public.media_assets (project_id);
create index if not exists media_assets_uploaded_by_idx on public.media_assets (uploaded_by);
create index if not exists media_assets_created_at_idx on public.media_assets (created_at desc);


-- -------------------------------------------------
-- Media assets table, RLS, grants and storage (merged from
-- 20261220000000_media_assets_table.sql + 20261221000000_media_assets_permissions.sql)
-- Kept intentionally simple so uploads work reliably while other updates land.
-- -------------------------------------------------

-- 1. Media assets table (idempotent; already created above by the base schema).
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null,
  bucket_id text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  checksum text,
  scope text not null default 'general',
  project_id uuid references public.profiles(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_scope_idx on public.media_assets (scope);
create index if not exists media_assets_project_id_idx on public.media_assets (project_id);
create index if not exists media_assets_uploaded_by_idx on public.media_assets (uploaded_by);
create index if not exists media_assets_created_at_idx on public.media_assets (created_at desc);

-- 2. Row level security + simple policies for authenticated dashboard users.
alter table public.media_assets enable row level security;

drop policy if exists media_assets_select_authenticated on public.media_assets;
create policy media_assets_select_authenticated on public.media_assets
for select to authenticated
using (true);

drop policy if exists media_assets_insert_authenticated on public.media_assets;
create policy media_assets_insert_authenticated on public.media_assets
for insert to authenticated
with check (true);

drop policy if exists media_assets_update_authenticated on public.media_assets;
create policy media_assets_update_authenticated on public.media_assets
for update to authenticated
using (true)
with check (true);

drop policy if exists media_assets_delete_authenticated on public.media_assets;
create policy media_assets_delete_authenticated on public.media_assets
for delete to authenticated
using (true);

-- 3. Table privileges: fixes "permission denied for table media_assets" (42501).
grant select, insert, update, delete on public.media_assets to authenticated;

-- 4. Storage bucket used by lib/media.ts (MEDIA_BUCKET = 'crm-private').
insert into storage.buckets (id, name, public)
values ('crm-private', 'crm-private', false)
on conflict (id) do update set public = false;

-- 5. Simple storage policies for easy uploads/reads by authenticated users.
drop policy if exists media_assets_manage_objects on storage.objects;
create policy media_assets_manage_objects on storage.objects
for all to authenticated
using (bucket_id = 'crm-private')
with check (bucket_id = 'crm-private');

-- -------------------------------------------------
-- End of media assets migration.
-- -------------------------------------------------

-- ============================================================
-- Source: 20261222000000_design_drafts_bucket.sql
-- ============================================================
-- Public bucket for order design drafts shared with customers/partners.
insert into storage.buckets (id, name, public)
values ('design-drafts', 'design-drafts', true)
on conflict (id) do update set public = true;

drop policy if exists design_drafts_staff_manage on storage.objects;
create policy design_drafts_staff_manage on storage.objects
for all to authenticated
using (
  bucket_id = 'design-drafts'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
)
with check (
  bucket_id = 'design-drafts'
  and (public.has_role(auth.uid(), 'admin') or public.has_role(auth.uid(), 'staff'))
);

drop policy if exists design_drafts_public_read on storage.objects;
create policy design_drafts_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'design-drafts');

-- ============================================================
-- Source: 20261223000000_brand_settings.sql
-- ============================================================
-- Brand settings: social links and branding assets stored on business_settings.
alter table public.business_settings
  add column if not exists facebook_url text not null default '',
  add column if not exists instagram_url text not null default '',
  add column if not exists logo_path text,
  add column if not exists favicon_path text,
  add column if not exists payment_qr_path text;

-- Public read access to the branding fields only (business_settings itself is staff-only).
create or replace function public.get_public_brand_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'businessName', coalesce(bs.business_name, 'TheArtCart'),
    'facebookUrl', coalesce(bs.facebook_url, ''),
    'instagramUrl', coalesce(bs.instagram_url, ''),
    'hasLogo', coalesce(bs.logo_path, '') <> '',
    'hasFavicon', coalesce(bs.favicon_path, '') <> '',
    'hasPaymentQr', coalesce(bs.payment_qr_path, '') <> ''
  )
  from public.business_settings bs
  where bs.id = 1;
$$;

revoke all on function public.get_public_brand_settings() from public, anon, authenticated;
grant execute on function public.get_public_brand_settings() to anon, authenticated, service_role;

