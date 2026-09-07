-- Public newsletter sign-ups are written server-side through /api/newsletter.
create table if not exists public.newsletter_subscribers(
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'subscribed' check(status in('subscribed','unsubscribed')),
  source text not null default 'footer',
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists newsletter_subscribers_status_idx
  on public.newsletter_subscribers(status,subscribed_at desc);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "newsletter admin read" on public.newsletter_subscribers;
create policy "newsletter admin read" on public.newsletter_subscribers
  for select using(public.is_admin());
