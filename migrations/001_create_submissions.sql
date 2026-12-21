create table if not exists submissions (
  id uuid primary key,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  status text not null check (status in ('pending', 'approved', 'rejected')),
  name text not null,
  x_handle text not null,
  x_url text not null,
  industry_id text not null,
  industry_other text,
  collaborators jsonb not null default '[]'::jsonb,
  summary text not null,
  source_url text not null,
  platform_url text,
  stances jsonb not null default '[]'::jsonb,
  approved_vliver jsonb,
  admin_note text
);

create index if not exists submissions_status_created_at_idx
  on submissions (status, created_at desc);

create index if not exists submissions_x_handle_lower_idx
  on submissions (lower(x_handle));

create table if not exists app_settings (
  key text primary key,
  value text not null
);
