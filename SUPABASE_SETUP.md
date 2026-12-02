# RupeeRoot — Supabase & Netlify Setup Guide

## 1. Create a Supabase Project
1. Create a new project at https://supabase.com/dashboard.
2. Open **SQL Editor** and run the two migration files in order:
   1. `supabase/migrations/202612010001_initial_schema.sql`
   2. `supabase/migrations/202612010002_rls_policies.sql`

## 2. Configure Authentication URLs
In Supabase **Authentication → URL Configuration**:
- **Site URL:** `https://rupeeroot.netlify.app`
- **Redirect URLs:**
  - `https://rupeeroot.netlify.app/**`
  - `http://localhost:5173/**`

## 3. Environment Variables
Copy `.env.example` to `.env.local` for local development:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

> **Security:** Never expose your Supabase `service_role` or secret key in frontend code or `VITE_*` variables. Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` belong in the client.

## 4. Netlify Production Configuration
In Netlify **Project configuration → Environment variables**, add:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Then trigger a new deploy (`npm run build` publishes `dist/` with SPA redirects and security headers from `netlify.toml`).
