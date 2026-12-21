alter table submissions
  add column if not exists stances jsonb not null default '[]'::jsonb;
