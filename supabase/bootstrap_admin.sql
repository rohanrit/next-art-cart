-- Bootstraps a default admin user for local/fresh DB setup.
-- Creates auth user + profile + admin role if admin@theartcart.com does not exist.
-- Safe to rerun: existing auth user is reused and profile/role are upserted.
create extension if not exists pgcrypto with schema extensions;

do $$
declare
  v_email text := lower(btrim('admin@theartcart.com'));
  v_password text := 'Hellodemo@123';
  v_full_name text := 'Admin';
  v_user_id uuid;
  v_auth_email text;
  v_encrypted_pw text;
begin
  select id, email
  into v_user_id, v_auth_email
  from auth.users
  where lower(email) = v_email
  limit 1;

  if v_user_id is null then
    v_encrypted_pw := extensions.crypt(v_password, extensions.gen_salt('bf'));
    v_user_id := gen_random_uuid();

    insert into auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      invited_at,
      confirmation_token,
      confirmation_sent_at,
      recovery_token,
      recovery_sent_at,
      email_change_token_new,
      email_change,
      email_change_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      created_at,
      updated_at,
      phone,
      phone_confirmed_at,
      phone_change,
      phone_change_token,
      phone_change_sent_at,
      email_change_token_current,
      email_change_confirm_status,
      banned_until,
      reauthentication_token,
      reauthentication_sent_at,
      is_sso_user,
      deleted_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      v_encrypted_pw,
      now(),
      null,
      '',
      null,
      '',
      null,
      '',
      '',
      null,
      null,
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('full_name', v_full_name),
      false,
      now(),
      now(),
      null,
      null,
      '',
      '',
      null,
      '',
      0,
      null,
      '',
      null,
      false,
      null
    );

    insert into auth.identities (
      id,
      user_id,
      provider_id,
      identity_data,
      provider,
      last_sign_in_at,
      created_at,
      updated_at
    ) values (
      gen_random_uuid(),
      v_user_id,
      v_user_id::text,
      jsonb_build_object(
        'sub', v_user_id::text,
        'email', v_email,
        'email_verified', true,
        'phone_verified', false
      ),
      'email',
      now(),
      now(),
      now()
    );

    v_auth_email := v_email;
  end if;

  insert into public.profiles (id, email, full_name, is_active)
  values (
    v_user_id,
    lower(btrim(coalesce(v_auth_email, v_email))),
    coalesce(nullif(btrim(v_full_name), ''), split_part(coalesce(v_auth_email, v_email), '@', 1)),
    true
  )
  on conflict (id) do update
  set email = excluded.email,
      full_name = excluded.full_name,
      is_active = true,
      updated_at = now();

  insert into public.user_roles (user_id, role)
  values (v_user_id, 'admin'::public.app_role)
  on conflict (user_id, role) do nothing;
end $$;
