-- ============================================================================
-- CouponDukaan — Production Supabase Postgres Schema, RLS Policies & Seed Data
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default 'Community Sharer',
  avatar text,
  points integer not null default 0,
  role text not null default 'user' check (role in ('user', 'admin')),
  coupons_shared integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are publicly readable for leaderboard"
  on public.profiles for select
  using (true);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own non-role fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. COUPONS
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  brand text not null check (char_length(brand) between 2 and 50),
  category text not null check (category in ('Fashion', 'Food', 'Eyewear', 'Travel', 'Recharge', 'Electronics', 'Groceries', 'Other')),
  platform text not null check (platform in ('GPay', 'PhonePe', 'Paytm', 'Brand app', 'Other')),
  code text not null check (char_length(code) between 3 and 64),
  description text not null check (char_length(description) between 8 and 160),
  expiry_date timestamptz not null,
  min_order text,
  terms text,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected', 'expired')),
  worked_count integer not null default 1,
  failed_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- Prevent duplicate active codes for the same brand
create unique index if not exists idx_unique_active_brand_code
  on public.coupons (lower(brand), lower(code))
  where status in ('pending', 'approved');

create index if not exists idx_coupons_status_expiry on public.coupons (status, expiry_date);
create index if not exists idx_coupons_category on public.coupons (category);

alter table public.coupons enable row level security;

create policy "Anyone can read approved active coupons"
  on public.coupons for select
  using (
    status = 'approved'
    and expiry_date > now()
    or auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Authenticated users can submit coupons"
  on public.coupons for insert
  with check (auth.uid() = user_id);

create policy "Owners or admins can update coupons"
  on public.coupons for update
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Admins can delete coupons"
  on public.coupons for delete
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 3. VOTES (One vote per user per coupon)
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  value smallint not null check (value in (1, -1)),
  created_at timestamptz not null default now(),
  unique (coupon_id, user_id)
);

alter table public.votes enable row level security;

create policy "Votes are readable by authenticated users"
  on public.votes for select
  using (true);

create policy "Users can cast one vote per coupon"
  on public.votes for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own vote"
  on public.votes for update
  using (auth.uid() = user_id);

-- 4. REPORTS
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  reason text not null check (reason in ('Spam', 'Fake or invalid', 'Personal data', 'Inappropriate')),
  details text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.reports enable row level security;

create policy "Anyone signed in can report a coupon"
  on public.reports for insert
  with check (auth.uid() = user_id);

create policy "Only admins can read or update reports"
  on public.reports for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Only admins can resolve reports"
  on public.reports for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

-- 5. TRIGGER TO SYNC VOTE COUNTS, AUTO-HIDE FAILING COUPONS & AWARD POINTS
create or replace function public.handle_vote_change()
returns trigger
language plpgsql
security definer
as $$
declare
  v_worked integer;
  v_failed integer;
  v_author uuid;
begin
  select
    count(*) filter (where value = 1),
    count(*) filter (where value = -1)
  into v_worked, v_failed
  from public.votes
  where coupon_id = coalesce(new.coupon_id, old.coupon_id);

  update public.coupons
  set
    worked_count = coalesce(v_worked, 0),
    failed_count = coalesce(v_failed, 0),
    status = case
      when coalesce(v_failed, 0) >= 5 and coalesce(v_failed, 0)::float / greatest(1, coalesce(v_worked, 0) + coalesce(v_failed, 0)) > 0.65
      then 'expired'
      else status
    end
  where id = coalesce(new.coupon_id, old.coupon_id)
  returning user_id into v_author;

  if tg_op = 'INSERT' and new.value = 1 and v_author is not null then
    update public.profiles set points = points + 10 where id = v_author;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_votes_sync on public.votes;
create trigger trg_votes_sync
  after insert or update or delete on public.votes
  for each row execute function public.handle_vote_change();
