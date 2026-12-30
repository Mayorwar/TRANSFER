-- ============================================================
-- TRANSFER — Supabase Postgres Schema
-- Run this once in your Supabase Dashboard -> SQL Editor
-- ============================================================

create table if not exists public.transfer_users (
  id text primary key,
  full_name text not null,
  email text not null unique,
  phone text not null unique,
  bvn text not null,
  account_number text not null unique,
  password_hash text not null,
  face_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.transfer_sessions (
  token text primary key,
  user_id text not null references public.transfer_users(id) on delete cascade,
  face_verified boolean not null default false,
  face_verified_at timestamptz,
  verification_method text,
  created_at timestamptz not null default now()
);

create table if not exists public.transfer_states (
  user_id text primary key references public.transfer_users(id) on delete cascade,
  state jsonb not null,
  last_credit_alert jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_transfer_users_account_number
  on public.transfer_users (account_number);

create index if not exists idx_transfer_users_phone
  on public.transfer_users (phone);

create index if not exists idx_transfer_sessions_user_id
  on public.transfer_sessions (user_id);

-- Lock down tables with RLS so anon/browser clients cannot read other users' data.
-- Only the Vercel Serverless API using SUPABASE_SERVICE_ROLE_KEY (service_role) can access these tables.
alter table public.transfer_users enable row level security;
alter table public.transfer_sessions enable row level security;
alter table public.transfer_states enable row level security;

-- Explicitly grant full table privileges to service_role (required on newer Supabase projects)
grant usage on schema public to service_role, postgres, authenticator;
grant all privileges on table public.transfer_users to service_role, postgres;
grant all privileges on table public.transfer_sessions to service_role, postgres;
grant all privileges on table public.transfer_states to service_role, postgres;
notify pgrst, 'reload schema';
