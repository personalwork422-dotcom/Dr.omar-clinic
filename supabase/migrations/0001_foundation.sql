-- Dental OS V2 tenant-aware foundation. Review docs/SECURITY.md before production.
create extension if not exists pgcrypto;
create type public.membership_role as enum ('owner','admin','doctor','assistant','receptionist','finance','patient');
create type public.membership_status as enum ('invited','active','suspended');
create type public.appointment_status as enum ('pending','confirmed','checked_in','in_progress','completed','cancelled','no_show');

create table public.tenants (
 id uuid primary key default gen_random_uuid(),
 name text not null check (char_length(name) between 2 and 160),
 slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 country_code text not null default 'EG',
 currency_code text not null default 'EGP',
 timezone text not null default 'Africa/Cairo',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 phone text,
 avatar_path text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.branches (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 name text not null,
 address text,
 phone text,
 is_active boolean not null default true,
 created_at timestamptz not null default now(),
 unique(tenant_id,id)
);
create table public.memberships (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role public.membership_role not null,
 status public.membership_status not null default 'invited',
 branch_id uuid,
 created_at timestamptz not null default now(),
 unique(tenant_id,user_id),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id)
);
create table public.patients (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 branch_id uuid,
 patient_number text not null,
 full_name text not null check(char_length(full_name) between 2 and 180),
 date_of_birth date,
 phone text,
 email text,
 address text,
 emergency_contact jsonb not null default '{}'::jsonb,
 medical_alerts text,
 archived_at timestamptz,
 created_by uuid references auth.users(id),
 portal_user_id uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(tenant_id,patient_number),
 unique(tenant_id,id),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id)
);
create table public.patient_medical_histories (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 patient_id uuid not null,
 allergies text[] not null default '{}',
 conditions text[] not null default '{}',
 medications text[] not null default '{}',
 notes text,
 recorded_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 foreign key(tenant_id,patient_id) references public.patients(tenant_id,id)
);
create table public.appointments (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 branch_id uuid,
 patient_id uuid not null,
 doctor_user_id uuid references auth.users(id),
 starts_at timestamptz not null,
 ends_at timestamptz not null,
 status public.appointment_status not null default 'pending',
 service_name text,
 internal_notes text,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(ends_at>starts_at),
 foreign key(tenant_id,branch_id) references public.branches(tenant_id,id),
 foreign key(tenant_id,patient_id) references public.patients(tenant_id,id)
);
create table public.dental_chart_entries (
 id uuid primary key default gen_random_uuid(),
 tenant_id uuid not null references public.tenants(id) on delete cascade,
 patient_id uuid not null,
 tooth_code text not null,
 surface text,
 condition_code text not null,
 note text,
 recorded_by uuid references auth.users(id),
 recorded_at timestamptz not null default now(),
 foreign key(tenant_id,patient_id) references public.patients(tenant_id,id)
);
create index patients_tenant_name_idx on public.patients(tenant_id,full_name);
create index patients_tenant_phone_idx on public.patients(tenant_id,phone);
create index appointments_tenant_start_idx on public.appointments(tenant_id,starts_at);
create index chart_patient_recorded_idx on public.dental_chart_entries(tenant_id,patient_id,recorded_at desc);
create index memberships_user_status_idx on public.memberships(user_id,status);

-- Private helper functions avoid recursive membership RLS checks.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_tenant_member(target_tenant uuid)
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select auth.uid() is not null and exists(
  select 1 from public.memberships m
  where m.tenant_id=target_tenant and m.user_id=auth.uid() and m.status='active'
 );
$$;

create or replace function private.has_tenant_role(target_tenant uuid, allowed_roles public.membership_role[])
returns boolean
language sql stable security definer
set search_path = ''
as $$
 select auth.uid() is not null and exists(
  select 1 from public.memberships m
  where m.tenant_id=target_tenant and m.user_id=auth.uid()
    and m.status='active' and m.role=any(allowed_roles)
 );
$$;

revoke all on function private.is_tenant_member(uuid) from public;
revoke all on function private.has_tenant_role(uuid,public.membership_role[]) from public;
grant execute on function private.is_tenant_member(uuid) to authenticated;
grant execute on function private.has_tenant_role(uuid,public.membership_role[]) to authenticated;

alter table public.tenants enable row level security;
alter table public.profiles enable row level security;
alter table public.memberships enable row level security;
alter table public.branches enable row level security;
alter table public.patients enable row level security;
alter table public.patient_medical_histories enable row level security;
alter table public.appointments enable row level security;
alter table public.dental_chart_entries enable row level security;

create policy "Members read their tenant" on public.tenants for select to authenticated using(private.is_tenant_member(id));
create policy "Users read own profile" on public.profiles for select to authenticated using(id=(select auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy "Users read own membership or owners read tenant memberships" on public.memberships
 for select to authenticated using(user_id=(select auth.uid()) or private.has_tenant_role(tenant_id,array['owner','admin']::public.membership_role[]));
create policy "Owners manage memberships" on public.memberships for all to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin']::public.membership_role[])) with check(private.has_tenant_role(tenant_id,array['owner','admin']::public.membership_role[]));
create policy "Members read branches" on public.branches for select to authenticated using(private.is_tenant_member(tenant_id));
create policy "Owners manage branches" on public.branches for all to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin']::public.membership_role[])) with check(private.has_tenant_role(tenant_id,array['owner','admin']::public.membership_role[]));
create policy "Staff read tenant patients" on public.patients for select to authenticated
 using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist','finance']::public.membership_role[]));
create policy "Patients read their own portal profile" on public.patients for select to authenticated
 using(portal_user_id=(select auth.uid()));
create policy "Staff create patients" on public.patients for insert to authenticated with check(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist']::public.membership_role[]));
create policy "Staff update patients" on public.patients for update to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist']::public.membership_role[])) with check(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist']::public.membership_role[]));
create policy "Clinical team read medical history" on public.patient_medical_histories for select to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant']::public.membership_role[]));
create policy "Clinical team add medical history" on public.patient_medical_histories for insert to authenticated with check(private.has_tenant_role(tenant_id,array['owner','admin','doctor']::public.membership_role[]));
create policy "Staff read tenant appointments" on public.appointments for select to authenticated
 using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist','finance']::public.membership_role[]));
create policy "Patients read their own appointments" on public.appointments for select to authenticated
 using(exists(select 1 from public.patients p where p.id=patient_id and p.tenant_id=appointments.tenant_id and p.portal_user_id=(select auth.uid())));
create policy "Authorized staff manage appointments" on public.appointments for all to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist']::public.membership_role[])) with check(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant','receptionist']::public.membership_role[]));
create policy "Clinical team read dental chart" on public.dental_chart_entries for select to authenticated using(private.has_tenant_role(tenant_id,array['owner','admin','doctor','assistant']::public.membership_role[]));
create policy "Doctors add dental chart entries" on public.dental_chart_entries for insert to authenticated with check(private.has_tenant_role(tenant_id,array['owner','admin','doctor']::public.membership_role[]));

-- Tenant creation and owner membership must be bootstrapped by a trusted server-side function.
-- Never allow anonymous clients to insert tenant or membership rows.

-- Explicit table grants; RLS remains the row-level authorization boundary.
grant select on public.tenants, public.memberships, public.branches to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update on public.patients to authenticated;
grant select, insert on public.patient_medical_histories to authenticated;
grant select, insert, update, delete on public.appointments to authenticated;
grant select, insert on public.dental_chart_entries to authenticated;
