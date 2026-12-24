# Dental OS V2

A multi-tenant dental clinic operating system. This repository is the independent V2 implementation.

## Status

Phase 1 foundation: application shell, design system, Supabase schema and secure tenant-aware policies. External credentials are intentionally not committed.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Supabase (Auth, PostgreSQL, Storage)
- Vercel

## Local development

1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your Supabase project URL and anon key.
4. Run `npm run dev`.

Apply SQL migrations in `supabase/migrations` before connecting real clinic data.

## Security

All tenant-owned tables use Row Level Security. Never expose the Supabase service-role key in browser code. See `docs/SECURITY.md` before production use.
