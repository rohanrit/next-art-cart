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
