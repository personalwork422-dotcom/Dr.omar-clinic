# Initial owner setup

The V2 database starts with the clinic and its Main branch only. No patient, appointment, staff or financial records are fabricated.

## Create the first owner account

1. Open the deployed Clinic OS URL and choose **Create an account** using the clinic owner's work email.
2. Confirm the email using the Supabase Auth confirmation message.
3. In the Supabase SQL editor for the V2 project, run the following statement after replacing the email with the exact account email:

```sql
insert into public.memberships (clinic_id, branch_id, user_id, role, is_active)
select c.id, b.id, u.id, 'owner', true
from public.clinics c
join public.branches b on b.clinic_id = c.id and b.name = 'Main branch'
join auth.users u on lower(u.email) = lower('OWNER_EMAIL_HERE')
where c.slug = 'dr-omar-dental'
on conflict (clinic_id, user_id) do update
set role = 'owner', branch_id = excluded.branch_id, is_active = true;
```

4. Sign in again. The account will be recognized as the clinic owner.
5. Add staff accounts through the clinic's approved invitation process. Do not let staff choose their own role during public sign-up.

## Current boundaries

- Patient and staff accounts share Supabase Auth. The membership role controls which workspace modules are shown; database RLS is the actual security boundary.
- The initial database includes branch-aware clinic, patient, appointment, clinical-note, treatment, invoice, payment, inventory and audit tables.
- The first owner must be provisioned by a trusted clinic administrator using the SQL above. Public sign-up cannot grant itself staff privileges.
- Clinical, billing, inventory, team-management and settings pages are staged modules; their full create/edit workflows are not yet implemented.
- Before real patient data is entered, complete clinic profile details, privacy/legal review, backups, storage policies and staff invitation workflows.
