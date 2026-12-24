# Security and setup baseline

## Local setup

1. Use Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Apply migrations in `supabase/migrations` to a new Supabase project.
6. Run `npm run dev`.

## Production checklist

- Configure Supabase Auth redirect URLs for the deployed domains.
- Keep the service-role key exclusively in trusted server environments. Never prefix it with `VITE_`.
- Configure private Storage buckets and signed URLs for patient documents.
- Review every RLS policy with at least two independent clinic tenants.
- Configure backups, monitoring, rate limits and incident response.
- Obtain appropriate legal and privacy review for the jurisdictions where clinics operate.

## Tenant model

A user receives clinic access through an active row in `public.memberships`. Tenant-owned tables carry `tenant_id`. Policies must check membership in the same tenant. Never trust a tenant ID supplied by the browser without checking membership.

## Clinical records

Clinical notes should be append-only after signing. Corrections should be amendments with authorship and timestamps. Restrict clinical data by role and branch as the permission model matures.

## Current implementation status

The initial frontend is a workspace shell and setup preview. It intentionally displays no fabricated patient or financial records. Authentication flows, invitation workflows, operational CRUD, subscription billing and payment integrations are not yet activated. Tenant bootstrap must be implemented as a trusted server-side operation before real clinic registration is enabled.
