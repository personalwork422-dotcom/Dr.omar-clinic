-- Clinic OS V2 core schema. Applied to the dedicated V2 Supabase project.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create table public.clinics (
 id uuid primary key default gen_random_uuid(), name text not null, slug text not null unique, created_at timestamptz not null default now()
);
create table public.branches (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 name text not null, address text, phone text, timezone text not null default 'Africa/Cairo',
 is_active boolean not null default true, created_at timestamptz not null default now(), unique(clinic_id,name)
);
create table public.profiles (
 id uuid primary key references auth.users on delete cascade, full_name text not null default '', phone text,
 avatar_url text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.memberships (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid references public.branches on delete set null, user_id uuid not null references auth.users on delete cascade,
 role text not null check(role in ('owner','admin','doctor','assistant','receptionist','finance','patient')),
 is_active boolean not null default true, created_at timestamptz not null default now(), unique(clinic_id,user_id)
);
create table public.patients (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid references public.branches on delete set null, profile_id uuid references public.profiles on delete set null,
 patient_number text not null, full_name text not null, phone text, email text, date_of_birth date,
 gender text check(gender in ('female','male','other','undisclosed')), medical_alerts text, notes text,
 created_by uuid references auth.users, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(clinic_id,patient_number), unique(clinic_id,profile_id)
);
create table public.appointments (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid not null references public.branches, patient_id uuid not null references public.patients,
 dentist_id uuid references auth.users, starts_at timestamptz not null, ends_at timestamptz not null,
 status text not null default 'scheduled' check(status in ('requested','scheduled','checked_in','in_progress','completed','cancelled','no_show')),
 reason text, internal_note text, created_by uuid references auth.users, created_at timestamptz not null default now(), check(ends_at>starts_at)
);
create table public.clinical_notes (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid references public.branches, patient_id uuid not null references public.patients,
 author_id uuid not null references auth.users, note text not null, signed_at timestamptz, created_at timestamptz not null default now()
);
create table public.treatments (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 patient_id uuid not null references public.patients, appointment_id uuid references public.appointments,
 dentist_id uuid references auth.users, title text not null, description text,
 status text not null default 'planned' check(status in ('planned','in_progress','completed','cancelled')),
 estimated_cost numeric(12,2) check(estimated_cost>=0), created_at timestamptz not null default now()
);
create table public.invoices (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid references public.branches, patient_id uuid not null references public.patients,
 invoice_number text not null, status text not null default 'draft' check(status in ('draft','issued','partially_paid','paid','void')),
 subtotal numeric(12,2) not null default 0 check(subtotal>=0), discount numeric(12,2) not null default 0 check(discount>=0),
 total numeric(12,2) not null default 0 check(total>=0), due_at date, created_by uuid references auth.users,
 created_at timestamptz not null default now(), unique(clinic_id,invoice_number)
);
create table public.payments (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 invoice_id uuid not null references public.invoices, amount numeric(12,2) not null check(amount>0),
 method text not null check(method in ('cash','card','bank_transfer','wallet','other')), reference text,
 received_by uuid references auth.users, received_at timestamptz not null default now()
);
create table public.inventory_items (
 id uuid primary key default gen_random_uuid(), clinic_id uuid not null references public.clinics on delete cascade,
 branch_id uuid references public.branches, sku text, name text not null, unit text not null default 'unit',
 quantity numeric(12,2) not null default 0, reorder_level numeric(12,2) not null default 0,
 unit_cost numeric(12,2) not null default 0, updated_at timestamptz not null default now()
);
create table public.audit_logs (
 id bigint generated always as identity primary key, clinic_id uuid not null references public.clinics on delete cascade,
 actor_id uuid references auth.users, action text not null, entity_type text not null, entity_id uuid,
 details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);

create index memberships_user_idx on public.memberships(user_id,is_active);
create index patients_clinic_name_idx on public.patients(clinic_id,full_name);
create index appointments_clinic_start_idx on public.appointments(clinic_id,starts_at);
create index appointments_branch_start_idx on public.appointments(branch_id,starts_at);
create index notes_patient_created_idx on public.clinical_notes(patient_id,created_at desc);
create index invoices_patient_idx on public.invoices(patient_id,created_at desc);
create index payments_invoice_idx on public.payments(invoice_id,received_at desc);

create or replace function private.has_clinic_role(target_clinic uuid, allowed_roles text[] default null)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.memberships m where m.clinic_id=target_clinic and m.user_id=(select auth.uid())
 and m.is_active and (allowed_roles is null or m.role=any(allowed_roles)));
$$;
create or replace function private.is_patient_owner(target_clinic uuid,target_patient uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.patients p where p.id=target_patient and p.clinic_id=target_clinic and p.profile_id=(select auth.uid()));
$$;
revoke all on function private.has_clinic_role(uuid,text[]) from public,anon;
revoke all on function private.is_patient_owner(uuid,uuid) from public,anon;
grant execute on function private.has_clinic_role(uuid,text[]) to authenticated;
grant execute on function private.is_patient_owner(uuid,uuid) to authenticated;

alter table public.clinics enable row level security;
alter table public.branches enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.clinical_notes enable row level security;
alter table public.treatments enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.inventory_items enable row level security;
alter table public.audit_logs enable row level security;

create policy "profiles read self or clinic colleagues" on public.profiles for select to authenticated
using(id=(select auth.uid()) or exists(select 1 from public.memberships m where m.user_id=profiles.id and private.has_clinic_role(m.clinic_id)));
create policy "profiles update self" on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy "profiles insert self" on public.profiles for insert to authenticated with check(id=(select auth.uid()));
create policy "memberships read self or admins" on public.memberships for select to authenticated
using(user_id=(select auth.uid()) or private.has_clinic_role(clinic_id,array['owner','admin']));
create policy "admins manage memberships" on public.memberships for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin'])) with check(private.has_clinic_role(clinic_id,array['owner','admin']));
create policy "clinic members read clinic" on public.clinics for select to authenticated using(private.has_clinic_role(id));
create policy "clinic owners update clinic" on public.clinics for update to authenticated
using(private.has_clinic_role(id,array['owner','admin'])) with check(private.has_clinic_role(id,array['owner','admin']));
create policy "branch members read branches" on public.branches for select to authenticated using(private.has_clinic_role(clinic_id));
create policy "branch admins manage branches" on public.branches for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin'])) with check(private.has_clinic_role(clinic_id,array['owner','admin']));
create policy "clinic team read patients" on public.patients for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist','finance']));
create policy "patients read own record" on public.patients for select to authenticated using(private.is_patient_owner(clinic_id,id));
create policy "clinical team create patients" on public.patients for insert to authenticated
with check(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']));
create policy "clinical team update patients" on public.patients for update to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']))
with check(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']));
create policy "team read appointments" on public.appointments for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']));
create policy "patients read own appointments" on public.appointments for select to authenticated using(private.is_patient_owner(clinic_id,patient_id));
create policy "team manage appointments" on public.appointments for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']))
with check(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','receptionist']));
create policy "clinical team read notes" on public.clinical_notes for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant']));
create policy "patients read own notes" on public.clinical_notes for select to authenticated using(private.is_patient_owner(clinic_id,patient_id));
create policy "clinical team add notes" on public.clinical_notes for insert to authenticated
with check(author_id=(select auth.uid()) and private.has_clinic_role(clinic_id,array['owner','admin','doctor']));
create policy "clinical team read treatments" on public.treatments for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant']));
create policy "patients read own treatments" on public.treatments for select to authenticated using(private.is_patient_owner(clinic_id,patient_id));
create policy "clinical team manage treatments" on public.treatments for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor'])) with check(private.has_clinic_role(clinic_id,array['owner','admin','doctor']));
create policy "finance team read invoices" on public.invoices for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance','receptionist']));
create policy "patients read own invoices" on public.invoices for select to authenticated using(private.is_patient_owner(clinic_id,patient_id));
create policy "finance team manage invoices" on public.invoices for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance'])) with check(private.has_clinic_role(clinic_id,array['owner','admin','finance']));
create policy "finance team read payments" on public.payments for select to authenticated using(private.has_clinic_role(clinic_id,array['owner','admin','finance']));
create policy "finance team manage payments" on public.payments for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance'])) with check(private.has_clinic_role(clinic_id,array['owner','admin','finance']));
create policy "team read inventory" on public.inventory_items for select to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','doctor','assistant','finance']));
create policy "admins manage inventory" on public.inventory_items for all to authenticated
using(private.has_clinic_role(clinic_id,array['owner','admin','finance'])) with check(private.has_clinic_role(clinic_id,array['owner','admin','finance']));
create policy "admins read audit logs" on public.audit_logs for select to authenticated using(private.has_clinic_role(clinic_id,array['owner','admin']));
create policy "members insert audit logs" on public.audit_logs for insert to authenticated
with check(actor_id=(select auth.uid()) and private.has_clinic_role(clinic_id));

grant select,insert,update on public.profiles to authenticated;
grant select,insert,update,delete on public.clinics,public.branches,public.memberships,public.patients,public.appointments,public.treatments,public.invoices,public.payments,public.inventory_items,public.audit_logs to authenticated;
grant select,insert on public.clinical_notes to authenticated;
