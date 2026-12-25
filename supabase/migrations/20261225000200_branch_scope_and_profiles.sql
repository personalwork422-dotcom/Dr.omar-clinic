-- Branch-scoped permissions and automatic profile creation for new auth users.
create or replace function private.has_clinic_branch_role(target_clinic uuid,target_branch uuid,allowed_roles text[] default null)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships m where m.clinic_id=target_clinic and m.user_id=(select auth.uid())
 and m.is_active and (allowed_roles is null or m.role=any(allowed_roles))
 and (m.role in ('owner','admin') or m.branch_id is null or m.branch_id is not distinct from target_branch));
$$;
revoke all on function private.has_clinic_branch_role(uuid,uuid,text[]) from public,anon;
grant execute on function private.has_clinic_branch_role(uuid,uuid,text[]) to authenticated;

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''))
 on conflict(id) do update set full_name=excluded.full_name,updated_at=now();
 return new;
end;
$$;
revoke all on function public.handle_new_auth_user() from public,anon,authenticated;
drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile after insert on auth.users for each row execute function public.handle_new_auth_user();

alter table public.treatments add column if not exists branch_id uuid references public.branches(id);
drop policy if exists "branch members read branches" on public.branches;
create policy "branch members read branches" on public.branches for select to authenticated
using(private.has_clinic_branch_role(clinic_id,id));

drop policy if exists "clinic team read patients" on public.patients;
create policy "clinic team read patients" on public.patients for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']));
drop policy if exists "clinical team create patients" on public.patients;
create policy "clinical team create patients" on public.patients for insert to authenticated
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']));
drop policy if exists "clinical team update patients" on public.patients;
create policy "clinical team update patients" on public.patients for update to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']))
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']));

drop policy if exists "team read appointments" on public.appointments;
create policy "team read appointments" on public.appointments for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']));
drop policy if exists "team manage appointments" on public.appointments;
create policy "team manage appointments" on public.appointments for all to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']))
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','receptionist']));

drop policy if exists "clinical team read notes" on public.clinical_notes;
create policy "clinical team read notes" on public.clinical_notes for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant']));
drop policy if exists "clinical team add notes" on public.clinical_notes;
create policy "clinical team add notes" on public.clinical_notes for insert to authenticated
with check(author_id=(select auth.uid()) and private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor']));

drop policy if exists "clinical team read treatments" on public.treatments;
create policy "clinical team read treatments" on public.treatments for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant']));
drop policy if exists "clinical team manage treatments" on public.treatments;
create policy "clinical team manage treatments" on public.treatments for all to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor']))
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor']));

drop policy if exists "finance team read invoices" on public.invoices;
create policy "finance team read invoices" on public.invoices for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','finance','receptionist']));
drop policy if exists "finance team manage invoices" on public.invoices;
create policy "finance team manage invoices" on public.invoices for all to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','finance']))
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','finance']));

drop policy if exists "team read inventory" on public.inventory_items;
create policy "team read inventory" on public.inventory_items for select to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','doctor','assistant','finance']));
drop policy if exists "admins manage inventory" on public.inventory_items;
create policy "admins manage inventory" on public.inventory_items for all to authenticated
using(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','finance']))
with check(private.has_clinic_branch_role(clinic_id,branch_id,array['owner','admin','finance']));

drop policy if exists "finance team read payments" on public.payments;
create policy "finance team read payments" on public.payments for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance']) and exists(select 1 from public.invoices i where i.id=payments.invoice_id and private.has_clinic_branch_role(i.clinic_id,i.branch_id,array['owner','admin','finance'])));
drop policy if exists "finance team manage payments" on public.payments;
create policy "finance team manage payments" on public.payments for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance']) and exists(select 1 from public.invoices i where i.id=payments.invoice_id and private.has_clinic_branch_role(i.clinic_id,i.branch_id,array['owner','admin','finance'])))
with check(private.has_clinic_role(clinic_id,array['owner','admin','finance']) and exists(select 1 from public.invoices i where i.id=payments.invoice_id and private.has_clinic_branch_role(i.clinic_id,i.branch_id,array['owner','admin','finance'])));
