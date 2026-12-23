-- Mock leads and orders spanning 2026-03-01 through 2027-12-31.
-- Creates 101 leads and converts roughly half into quotations/orders.
-- Existing triggers populate tasks, email outbox, admin notifications,
-- order items, and workflow-related rows.
--
-- Safe to re-run: exits early when mock leads already exist.
-- Cleanup:
--   delete from public.admin_notifications where message like '%MOCK-%';
--   delete from public.orders where customer_email like 'mock.%@example.test';
--   delete from public.quotations
--     where lead_id in (select id from public.leads where email like 'mock.%@example.test');
--   delete from public.leads where email like 'mock.%@example.test';
--   delete from public.products where product_code like 'mock-%';

begin;

insert into public.products (
  product_code, name, description, category, product_type, unit_price,
  pricing_details, is_active, sort_order
)
values
  ('mock-art-print', 'Mock Art Print', 'Mock catalogue item for dashboard testing.', 'Mock', 'physical', 499.00, 'Mock price', true, 900),
  ('mock-canvas', 'Mock Canvas', 'Mock catalogue item for dashboard testing.', 'Mock', 'physical', 899.00, 'Mock price', true, 901),
  ('mock-mug', 'Mock Mug', 'Mock catalogue item for dashboard testing.', 'Mock', 'physical', 299.00, 'Mock price', true, 902),
  ('mock-tote', 'Mock Tote Bag', 'Mock catalogue item for dashboard testing.', 'Mock', 'physical', 399.00, 'Mock price', true, 903),
  ('mock-sticker-pack', 'Mock Sticker Pack', 'Mock catalogue item for dashboard testing.', 'Mock', 'physical', 149.00, 'Mock price', true, 904)
on conflict (product_code) do nothing;

do $$
declare
  v_total constant integer := 101;
  v_span_days integer;
  v_i integer;
  v_lead_date date;
  v_lead_ts timestamptz;
  v_target_date date;
  v_lead_id uuid;
  v_quotation_id uuid;
  v_order_id uuid;
  v_admin_id uuid;
  v_quote_created timestamptz;
  v_quote_submitted timestamptz;
  v_quote_approved timestamptz;
  v_original_due date;
  v_lead_status public.lead_status;
  v_stage text;
  v_stage_idx integer;
  v_substep text;
  v_stage_updated timestamptz;
  v_product_id uuid;
  v_product_code text;
  v_product_name text;
  v_product_desc text;
  v_product_price numeric(12, 2);
  v_item_count integer;
  v_j integer;
  v_name text;
  v_first text;
  v_last text;
  v_city text;
  v_state text;
  v_pincode text;
  v_theme public.enquiry_theme;
  v_source text;
  v_interests public.enquiry_interest[];
  v_convert boolean;
begin
  if exists (select 1 from public.leads where email like 'mock.%@example.test') then
    raise notice 'Mock leads already exist; skipping.';
    return;
  end if;

  select p.id into v_admin_id
  from public.profiles p
  join public.user_roles ur on ur.user_id = p.id and ur.role = 'admin'
  where p.is_active
  order by p.created_at
  limit 1;

  v_span_days := date '2027-12-31' - date '2026-03-01';

  for v_i in 1..v_total loop
    v_lead_date := date '2026-03-01'
      + floor(((v_i - 1) * v_span_days::numeric) / (v_total - 1))::integer
      + (floor(random() * 5) - 2)::integer;

    if v_lead_date < date '2026-03-01' then
      v_lead_date := date '2026-03-01';
    end if;
    if v_lead_date > date '2027-12-31' then
      v_lead_date := date '2027-12-31';
    end if;

    v_lead_ts := (v_lead_date + time '09:00')::timestamptz
      + (floor(random() * 10) * interval '1 hour');

    v_target_date := v_lead_date + (20 + floor(random() * 71))::integer;
    if v_target_date > date '2027-12-31' then
      v_target_date := date '2027-12-31';
    end if;

    v_first := (array['Aarav','Vivaan','Aditya','Diya','Ananya','Ishaan','Myra','Kabir','Saanvi','Reyansh'])[1 + ((v_i - 1) % 10)];
    v_last := (array['Sharma','Patel','Iyer','Nair','Reddy','Mehta','Kapoor','Bose','Khan','Rao'])[1 + ((v_i - 1) % 10)];
    v_name := v_first || ' ' || v_last;
    v_city := (array['Mumbai','Delhi','Bengaluru','Chennai','Pune'])[1 + ((v_i - 1) % 5)];
    v_state := case v_city
      when 'Mumbai' then 'Maharashtra'
      when 'Delhi' then 'Delhi'
      when 'Bengaluru' then 'Karnataka'
      when 'Chennai' then 'Tamil Nadu'
      else 'Maharashtra'
    end;
    v_pincode := (array['400001','110001','560001','600001','411001'])[1 + ((v_i - 1) % 5)];
    v_theme := (array['Default','Modern','Minimal','Black & White']::public.enquiry_theme[])[1 + ((v_i - 1) % 4)];
    v_source := (array['website_form','whatsapp','instagram','referral','walk_in'])[1 + ((v_i - 1) % 5)];
    v_interests := case (v_i % 4)
      when 0 then array['door_magnets']::public.enquiry_interest[]
      when 1 then array['pixie_dust_gifts']::public.enquiry_interest[]
      when 2 then array['pixie_dust_bags']::public.enquiry_interest[]
      else array['other']::public.enquiry_interest[]
    end;

    v_lead_status := case
      when v_i % 11 = 0 then 'lost'::public.lead_status
      when v_i % 3 = 0 then 'qualified'::public.lead_status
      when v_i % 2 = 0 then 'contacted'::public.lead_status
      else 'new'::public.lead_status
    end;

    insert into public.leads (
      enquiry_number, name, email, phone, whatsapp_number, country_code,
      product_interest, product_type, description, quantity, target_date, travel_date,
      delivery_area, delivery_city, delivery_state, delivery_country, delivery_pincode,
      theme, interests, source, status, notes, owner_id, created_by, created_at, updated_at
    ) values (
      'MOCK-ENQ-' || lpad(v_i::text, 3, '0'),
      v_name,
      'mock.' || lpad(v_i::text, 3, '0') || '@example.test',
      '+91 90000 ' || lpad(v_i::text, 5, '0'),
      '+91 90000 ' || lpad(v_i::text, 5, '0'),
      '+91',
      'Mock art keepsake',
      'physical',
      'Mock enquiry generated for dashboard testing.',
      (5 + floor(random() * 46))::integer,
      v_target_date,
      case when v_i % 4 = 0 then v_target_date + 7 else null end,
      'Mock Area ' || v_i::text,
      v_city,
      v_state,
      'India',
      v_pincode,
      v_theme,
      v_interests,
      v_source,
      v_lead_status,
      'Mock data - safe to delete.',
      v_admin_id,
      v_admin_id,
      v_lead_ts,
      v_lead_ts
    )
    returning id into v_lead_id;

    update public.tasks
    set created_at = v_lead_ts,
        updated_at = v_lead_ts
    where lead_id = v_lead_id;

    update public.customer_email_outbox
    set created_at = v_lead_ts + interval '5 minutes',
        sent_at = v_lead_ts + interval '10 minutes',
        delivery_status = 'sent',
        attempt_count = 1
    where lead_id = v_lead_id
      and event_type = 'enquiry_received';

    update public.admin_notifications
    set created_at = v_lead_ts + interval '1 minute'
    where metadata->>'leadId' = v_lead_id::text
      and event_type = 'new_lead';

    v_convert := (v_i % 2 = 0) and (v_target_date - v_lead_date >= 14);

    if v_convert then
      v_quote_created := v_lead_ts + interval '1 day' + (floor(random() * 12) * interval '1 hour');
      v_quote_submitted := v_quote_created + interval '1 day' + (floor(random() * 12) * interval '1 hour');
      v_quote_approved := v_quote_submitted + interval '1 day' + (floor(random() * 12) * interval '1 hour');

      v_original_due := v_target_date - case when v_i % 4 = 0 then (1 + (v_i % 3)) else 0 end;

      insert into public.quotations (
        quotation_number, lead_id, status, currency, due_date, delivery_terms,
        customer_message, created_by, submitted_at, approved_at, created_at, updated_at
      ) values (
        'MOCK-QUO-' || lpad(v_i::text, 3, '0'),
        v_lead_id,
        'draft',
        'INR',
        v_original_due,
        'Mock delivery terms: please allow 7 working days for completion and delivery.',
        'Mock quotation generated for dashboard testing.',
        v_admin_id,
        null,
        null,
        v_quote_created,
        v_quote_created
      )
      returning id into v_quotation_id;

      v_item_count := 1 + floor(random() * 3)::integer;

      for v_j in 1..v_item_count loop
        select id, product_code, name, description, unit_price
        into v_product_id, v_product_code, v_product_name, v_product_desc, v_product_price
        from public.products
        where product_code like 'mock-%'
        order by product_code
        offset ((v_i + v_j) % 5)
        limit 1;

        if v_product_id is null then
          select id, product_code, name, description, unit_price
          into v_product_id, v_product_code, v_product_name, v_product_desc, v_product_price
          from public.products
          order by product_code
          limit 1;
        end if;

        insert into public.quotation_items (
          quotation_id, product_id, product_code, product_name, description,
          quantity, unit_price, sort_order, created_at
        ) values (
          v_quotation_id,
          v_product_id,
          v_product_code,
          v_product_name,
          v_product_desc,
          (1 + floor(random() * 40))::integer,
          v_product_price,
          v_j - 1,
          v_quote_created
        );
      end loop;

      update public.quotations
      set status = 'submitted',
          submitted_at = v_quote_submitted,
          updated_at = v_quote_submitted
      where id = v_quotation_id;

      update public.customer_email_outbox
      set created_at = v_quote_submitted + interval '5 minutes',
          sent_at = v_quote_submitted + interval '10 minutes',
          delivery_status = 'sent',
          attempt_count = 1
      where quotation_id = v_quotation_id
        and event_type = 'quotation_shared';

      update public.admin_notifications
      set created_at = v_quote_submitted + interval '1 minute'
      where metadata->>'quotationId' = v_quotation_id::text
        and event_type = 'quotation_submitted';

      update public.quotations
      set status = 'approved',
          approved_at = v_quote_approved,
          due_date = v_target_date,
          updated_at = v_quote_approved
      where id = v_quotation_id;

      select id into v_order_id
      from public.orders
      where quotation_id = v_quotation_id;

      if v_order_id is not null then
        v_stage_idx := 1 + ((v_i - 1) % 5);
        v_stage := (array['design','printing','packaging','delivery','completed'])[v_stage_idx];

        if v_stage = 'completed' and v_target_date > current_date then
          v_stage := 'delivery';
        end if;

        v_substep := case v_stage
          when 'design' then 'design_draft'
          when 'printing' then 'printing_approved'
          when 'packaging' then case when v_i % 2 = 0 then 'packaging_verify_client' else 'packaging_verify_products' end
          when 'delivery' then case when v_i % 2 = 0 then 'delivery_track' else 'delivery_dispatch' end
          when 'completed' then 'completed'
        end;

        v_stage_updated := case v_stage
          when 'design' then v_quote_approved + interval '1 day'
          when 'printing' then v_quote_approved + interval '3 days'
          when 'packaging' then v_quote_approved + interval '5 days'
          when 'delivery' then v_quote_approved + interval '7 days'
          when 'completed' then (v_target_date + interval '16 hours')::timestamptz
        end;

        update public.orders
        set order_number = 'MOCK-ORD-' || lpad(v_i::text, 3, '0'),
            workflow_stage = v_stage,
            workflow_substep = v_substep,
            stage_updated_at = v_stage_updated,
            completed_at = case when v_stage = 'completed' then (v_target_date + interval '16 hours')::timestamptz else null end,
            status = case when v_stage = 'completed' then 'completed'::public.order_status else 'new'::public.order_status end,
            delivery_method = case when v_stage in ('delivery','completed') then 'courier' else '' end,
            carrier_name = case when v_stage in ('delivery','completed') then 'Mock Courier' else '' end,
            tracking_number = case when v_stage in ('delivery','completed') then 'MOCK-TRK-' || lpad(v_i::text, 3, '0') else '' end,
            dispatched_at = case when v_stage in ('delivery','completed') then v_quote_approved + interval '6 days' else null end,
            dispatch_notes = case when v_stage in ('delivery','completed') then 'Mock dispatch for dashboard testing.' else '' end,
            created_at = v_quote_approved,
            updated_at = v_stage_updated
        where id = v_order_id;

        update public.order_items
        set created_at = v_quote_approved
        where order_id = v_order_id;

        update public.tasks
        set created_at = v_lead_ts,
            completed_at = v_quote_approved,
            updated_at = v_quote_approved
        where lead_id = v_lead_id;

        update public.leads
        set status = 'converted'::public.lead_status,
            updated_at = v_quote_approved
        where id = v_lead_id;

        update public.customer_email_outbox
        set created_at = v_quote_approved + interval '5 minutes',
            sent_at = v_quote_approved + interval '10 minutes',
            delivery_status = 'sent',
            attempt_count = 1,
            metadata = jsonb_set(metadata, '{orderNumber}', to_jsonb('MOCK-ORD-' || lpad(v_i::text, 3, '0')))
        where order_id = v_order_id
          and event_type = 'order_created';

        update public.admin_notifications
        set created_at = v_quote_approved + interval '1 minute'
        where metadata->>'quotationId' = v_quotation_id::text
          and event_type = 'quotation_approved';

        update public.admin_notifications
        set created_at = v_quote_approved + interval '1 minute',
            message = 'Order created: MOCK-ORD-' || lpad(v_i::text, 3, '0') || ' from quotation MOCK-QUO-' || lpad(v_i::text, 3, '0'),
            metadata = jsonb_set(metadata, '{orderNumber}', to_jsonb('MOCK-ORD-' || lpad(v_i::text, 3, '0')))
        where metadata->>'orderId' = v_order_id::text
          and event_type = 'order_created';

        insert into public.order_stage_events (
          order_id, stage, substep, action, note, created_by, created_at
        ) values (
          v_order_id, 'design', 'design_draft', 'advance',
          'Design draft prepared and shared with the customer.',
          v_admin_id, v_quote_approved + interval '1 day'
        );

        if v_stage in ('printing','packaging','delivery','completed') then
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'printing', 'printing_share', 'advance',
            'Approved design shared with the printing partner.',
            v_admin_id, v_quote_approved + interval '2 days'
          );
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'printing', 'printing_approved', 'advance',
            'Printed products received and quality-approved.',
            v_admin_id, v_quote_approved + interval '3 days'
          );
        end if;

        if v_stage in ('packaging','delivery','completed') then
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'packaging', 'packaging_verify_products', 'advance',
            'Products and quantities verified.',
            v_admin_id, v_quote_approved + interval '5 days'
          );
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'packaging', 'packaging_verify_client', 'advance',
            'Client details and customization requirements verified.',
            v_admin_id, v_quote_approved + interval '5 days 12 hours'
          );
        end if;

        if v_stage in ('delivery','completed') then
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'delivery', 'delivery_dispatch', 'advance',
            'Courier details saved and delivery document generated.',
            v_admin_id, v_quote_approved + interval '6 days'
          );
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'delivery', 'delivery_track', 'advance',
            'Delivery partner link shared for tracking and approval.',
            v_admin_id, v_quote_approved + interval '7 days'
          );
        end if;

        if v_stage = 'completed' then
          insert into public.order_stage_events (
            order_id, stage, substep, action, note, created_by, created_at
          ) values (
            v_order_id, 'completed', 'completed', 'complete',
            'Order marked delivered.',
            v_admin_id, (v_target_date + interval '16 hours')::timestamptz
          );
        end if;
      end if;
    end if;
  end loop;

  raise notice 'Mock data created: % leads across 2026-03-01 to 2027-12-31.', v_total;
end;
$$;

commit;
