-- LP計測システム データベーススキーマ（マルチテナント版）
-- Supabaseダッシュボード > SQL Editor でこのファイルの内容を実行してください。
-- 会社（companies）ごとにデータが分離されます。新規登録（signup）すると
-- handle_new_user トリガーが自動的に会社とプロフィールを作成します。

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  company_id uuid not null references public.companies (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists profiles_company_id_idx on public.profiles (company_id);

-- 現在ログイン中のユーザーが所属する会社IDを返す。
-- RLSポリシーと products.company_id の default から共通で使う。
create or replace function public.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.profiles where id = auth.uid()
$$;

-- 新規ユーザー作成（サインアップ）時に、自動で会社とプロフィールを作成する。
-- raw_user_meta_data.company_name は supabase.auth.signUp() の options.data から渡す。
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_company_id uuid;
  company_name text;
begin
  company_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'company_name'), ''), '新しい会社');

  insert into public.companies (name) values (company_name)
    returning id into new_company_id;

  insert into public.profiles (id, company_id) values (new.id, new_company_id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default public.current_company_id() references public.companies (id) on delete cascade,
  name text not null,
  memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lps (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null,
  memo text not null default '',
  lp_url text not null,
  -- 遷移先の種類: 'line'（公式LINE） / 'affiliate'（アフィリエイト） / 'other'（その他アプリ等）
  destination_type text not null default 'line' check (destination_type in ('line', 'affiliate', 'other')),
  destination_url text not null,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.access_logs (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps (id) on delete cascade,
  occurred_at timestamptz not null default now()
);

create table if not exists public.click_logs (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps (id) on delete cascade,
  occurred_at timestamptz not null default now()
);

create index if not exists products_company_id_idx on public.products (company_id);
create index if not exists lps_product_id_idx on public.lps (product_id);
create index if not exists access_logs_lp_id_idx on public.access_logs (lp_id);
create index if not exists access_logs_occurred_at_idx on public.access_logs (occurred_at);
create index if not exists click_logs_lp_id_idx on public.click_logs (lp_id);
create index if not exists click_logs_occurred_at_idx on public.click_logs (occurred_at);

-- updated_at 自動更新
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists companies_set_updated_at on public.companies;
create trigger companies_set_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists lps_set_updated_at on public.lps;
create trigger lps_set_updated_at
  before update on public.lps
  for each row execute function public.set_updated_at();

-- Row Level Security
alter table public.companies enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.lps enable row level security;
alter table public.access_logs enable row level security;
alter table public.click_logs enable row level security;

-- companies: 自分の会社だけ閲覧可能。作成はhandle_new_userトリガー経由のみ。
drop policy if exists "authenticated read own company" on public.companies;
create policy "authenticated read own company" on public.companies
  for select to authenticated using (id = public.current_company_id());

-- profiles: 自分自身のプロフィールだけ閲覧可能。
drop policy if exists "authenticated read own profile" on public.profiles;
create policy "authenticated read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

-- products: 自分の会社のデータのみ操作可能
drop policy if exists "authenticated read products" on public.products;
create policy "authenticated read products" on public.products
  for select to authenticated using (company_id = public.current_company_id());

drop policy if exists "authenticated insert products" on public.products;
create policy "authenticated insert products" on public.products
  for insert to authenticated with check (company_id = public.current_company_id());

drop policy if exists "authenticated update products" on public.products;
create policy "authenticated update products" on public.products
  for update to authenticated
  using (company_id = public.current_company_id())
  with check (company_id = public.current_company_id());

drop policy if exists "authenticated delete products" on public.products;
create policy "authenticated delete products" on public.products
  for delete to authenticated using (company_id = public.current_company_id());

-- lps: 自社のプロダクトに属するLPのみ操作可能（company_id列は持たず、products経由で判定）
drop policy if exists "authenticated read lps" on public.lps;
create policy "authenticated read lps" on public.lps
  for select to authenticated using (
    exists (
      select 1 from public.products p
      where p.id = lps.product_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated insert lps" on public.lps;
create policy "authenticated insert lps" on public.lps
  for insert to authenticated with check (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated update lps" on public.lps;
create policy "authenticated update lps" on public.lps
  for update to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = lps.product_id and p.company_id = public.current_company_id()
    )
  )
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated delete lps" on public.lps;
create policy "authenticated delete lps" on public.lps
  for delete to authenticated using (
    exists (
      select 1 from public.products p
      where p.id = lps.product_id and p.company_id = public.current_company_id()
    )
  );

-- lps: 未ログインでも計測用リダイレクト先の参照だけは必要（/t/[id], /go/[id]）。
-- 訪問者は会社の区別なくアクセスするため、会社スコープの対象外。
drop policy if exists "public read lps" on public.lps;
create policy "public read lps" on public.lps
  for select to anon using (true);

-- access_logs: 閲覧・削除・管理者からのinsertは自社データのみ、匿名からのinsertは常に許可
drop policy if exists "authenticated read access_logs" on public.access_logs;
create policy "authenticated read access_logs" on public.access_logs
  for select to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = access_logs.lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated delete access_logs" on public.access_logs;
create policy "authenticated delete access_logs" on public.access_logs
  for delete to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = access_logs.lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated insert access_logs" on public.access_logs;
create policy "authenticated insert access_logs" on public.access_logs
  for insert to authenticated with check (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "anonymous insert access_logs" on public.access_logs;
drop policy if exists "anyone can insert access_logs" on public.access_logs;
create policy "anonymous insert access_logs" on public.access_logs
  for insert to anon with check (true);

-- click_logs: access_logs と同様
drop policy if exists "authenticated read click_logs" on public.click_logs;
create policy "authenticated read click_logs" on public.click_logs
  for select to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = click_logs.lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated delete click_logs" on public.click_logs;
create policy "authenticated delete click_logs" on public.click_logs
  for delete to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = click_logs.lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated insert click_logs" on public.click_logs;
create policy "authenticated insert click_logs" on public.click_logs
  for insert to authenticated with check (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "anonymous insert click_logs" on public.click_logs;
drop policy if exists "anyone can insert click_logs" on public.click_logs;
create policy "anonymous insert click_logs" on public.click_logs
  for insert to anon with check (true);

-- ============================================================
-- プロダクト種別・広告媒体・経由地点（waypoints）の追加
-- 既存データがある前提のため、すべて追加的な変更（alter/create if not exists）
-- ============================================================

-- products: プロダクト種別（求人 / 集客 / インストール）
alter table public.products
  add column if not exists category text not null default 'lead_gen';

alter table public.products
  drop constraint if exists products_category_check;
alter table public.products
  add constraint products_category_check
  check (category in ('recruitment', 'lead_gen', 'install'));

-- lps: 広告媒体（TikTok広告 / インスタ広告 / フェイスブック広告）
alter table public.lps
  add column if not exists ad_platform text not null default 'instagram';
alter table public.lps
  add column if not exists ad_platform_other text not null default '';

alter table public.lps
  drop constraint if exists lps_ad_platform_check;
alter table public.lps
  add constraint lps_ad_platform_check
  check (ad_platform in ('tiktok', 'instagram', 'facebook', 'google', 'other'));

-- waypoints: 誘導元URLと誘導先URLの間に挟む、順番に通過する経由地点
create table if not exists public.waypoints (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps (id) on delete cascade,
  position int not null,
  label text not null default '',
  url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lp_id, position)
);

create table if not exists public.waypoint_logs (
  id uuid primary key default gen_random_uuid(),
  waypoint_id uuid not null references public.waypoints (id) on delete cascade,
  occurred_at timestamptz not null default now()
);

create index if not exists waypoints_lp_id_idx on public.waypoints (lp_id);
create index if not exists waypoint_logs_waypoint_id_idx on public.waypoint_logs (waypoint_id);
create index if not exists waypoint_logs_occurred_at_idx on public.waypoint_logs (occurred_at);

drop trigger if exists waypoints_set_updated_at on public.waypoints;
create trigger waypoints_set_updated_at
  before update on public.waypoints
  for each row execute function public.set_updated_at();

alter table public.waypoints enable row level security;
alter table public.waypoint_logs enable row level security;

-- waypoints: 自社のLPに属する経由地点のみ操作可能（lps→productsを経由して判定）
drop policy if exists "authenticated read waypoints" on public.waypoints;
create policy "authenticated read waypoints" on public.waypoints
  for select to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = waypoints.lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated insert waypoints" on public.waypoints;
create policy "authenticated insert waypoints" on public.waypoints
  for insert to authenticated with check (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated update waypoints" on public.waypoints;
create policy "authenticated update waypoints" on public.waypoints
  for update to authenticated
  using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = waypoints.lp_id and p.company_id = public.current_company_id()
    )
  )
  with check (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = lp_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated delete waypoints" on public.waypoints;
create policy "authenticated delete waypoints" on public.waypoints
  for delete to authenticated using (
    exists (
      select 1 from public.lps l
      join public.products p on p.id = l.product_id
      where l.id = waypoints.lp_id and p.company_id = public.current_company_id()
    )
  );

-- waypoints: 未ログインでも計測用リダイレクト先の参照だけは必要（/wp/[id]）
drop policy if exists "public read waypoints" on public.waypoints;
create policy "public read waypoints" on public.waypoints
  for select to anon using (true);

-- waypoint_logs: 閲覧・削除・管理者からのinsertは自社データのみ、匿名からのinsertは常に許可
drop policy if exists "authenticated read waypoint_logs" on public.waypoint_logs;
create policy "authenticated read waypoint_logs" on public.waypoint_logs
  for select to authenticated using (
    exists (
      select 1 from public.waypoints w
      join public.lps l on l.id = w.lp_id
      join public.products p on p.id = l.product_id
      where w.id = waypoint_logs.waypoint_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated delete waypoint_logs" on public.waypoint_logs;
create policy "authenticated delete waypoint_logs" on public.waypoint_logs
  for delete to authenticated using (
    exists (
      select 1 from public.waypoints w
      join public.lps l on l.id = w.lp_id
      join public.products p on p.id = l.product_id
      where w.id = waypoint_logs.waypoint_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "authenticated insert waypoint_logs" on public.waypoint_logs;
create policy "authenticated insert waypoint_logs" on public.waypoint_logs
  for insert to authenticated with check (
    exists (
      select 1 from public.waypoints w
      join public.lps l on l.id = w.lp_id
      join public.products p on p.id = l.product_id
      where w.id = waypoint_id and p.company_id = public.current_company_id()
    )
  );

drop policy if exists "anonymous insert waypoint_logs" on public.waypoint_logs;
create policy "anonymous insert waypoint_logs" on public.waypoint_logs
  for insert to anon with check (true);

-- ============================================================
-- 複数の誘導元URL・誘導先URL
-- lps.lp_url / destination_url は既存リンク互換用の1件目として残す
-- ============================================================
create table if not exists public.source_urls (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps (id) on delete cascade,
  position int not null,
  label text not null default '',
  url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lp_id, position)
);

create table if not exists public.destination_urls (
  id uuid primary key default gen_random_uuid(),
  lp_id uuid not null references public.lps (id) on delete cascade,
  position int not null,
  label text not null default '',
  url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (lp_id, position)
);

create table if not exists public.source_url_logs (
  id uuid primary key default gen_random_uuid(),
  source_url_id uuid not null references public.source_urls (id) on delete cascade,
  occurred_at timestamptz not null default now()
);

create table if not exists public.destination_url_logs (
  id uuid primary key default gen_random_uuid(),
  destination_url_id uuid not null references public.destination_urls (id) on delete cascade,
  occurred_at timestamptz not null default now()
);

create index if not exists source_urls_lp_id_idx on public.source_urls (lp_id);
create index if not exists destination_urls_lp_id_idx on public.destination_urls (lp_id);
create index if not exists source_url_logs_source_url_id_idx on public.source_url_logs (source_url_id);
create index if not exists destination_url_logs_destination_url_id_idx on public.destination_url_logs (destination_url_id);

drop trigger if exists source_urls_set_updated_at on public.source_urls;
create trigger source_urls_set_updated_at before update on public.source_urls
  for each row execute function public.set_updated_at();
drop trigger if exists destination_urls_set_updated_at on public.destination_urls;
create trigger destination_urls_set_updated_at before update on public.destination_urls
  for each row execute function public.set_updated_at();

-- 既存の誘導を各リストの1件目へ自動移行
insert into public.source_urls (lp_id, position, label, url)
select id, 1, 'メインLP', lp_url from public.lps
on conflict (lp_id, position) do nothing;
insert into public.destination_urls (lp_id, position, label, url)
select id, 1, 'メイン誘導先', destination_url from public.lps
on conflict (lp_id, position) do nothing;

alter table public.source_urls enable row level security;
alter table public.destination_urls enable row level security;
alter table public.source_url_logs enable row level security;
alter table public.destination_url_logs enable row level security;

drop policy if exists "authenticated manage source_urls" on public.source_urls;
create policy "authenticated manage source_urls" on public.source_urls
  for all to authenticated
  using (exists (
    select 1 from public.lps l join public.products p on p.id = l.product_id
    where l.id = source_urls.lp_id and p.company_id = public.current_company_id()
  ))
  with check (exists (
    select 1 from public.lps l join public.products p on p.id = l.product_id
    where l.id = lp_id and p.company_id = public.current_company_id()
  ));
drop policy if exists "public read source_urls" on public.source_urls;
create policy "public read source_urls" on public.source_urls for select to anon using (true);

drop policy if exists "authenticated manage destination_urls" on public.destination_urls;
create policy "authenticated manage destination_urls" on public.destination_urls
  for all to authenticated
  using (exists (
    select 1 from public.lps l join public.products p on p.id = l.product_id
    where l.id = destination_urls.lp_id and p.company_id = public.current_company_id()
  ))
  with check (exists (
    select 1 from public.lps l join public.products p on p.id = l.product_id
    where l.id = lp_id and p.company_id = public.current_company_id()
  ));
drop policy if exists "public read destination_urls" on public.destination_urls;
create policy "public read destination_urls" on public.destination_urls for select to anon using (true);

drop policy if exists "authenticated read source_url_logs" on public.source_url_logs;
create policy "authenticated read source_url_logs" on public.source_url_logs for select to authenticated using (
  exists (
    select 1 from public.source_urls s join public.lps l on l.id = s.lp_id
    join public.products p on p.id = l.product_id
    where s.id = source_url_logs.source_url_id and p.company_id = public.current_company_id()
  )
);
drop policy if exists "anonymous insert source_url_logs" on public.source_url_logs;
create policy "anonymous insert source_url_logs" on public.source_url_logs for insert to anon with check (true);

drop policy if exists "authenticated read destination_url_logs" on public.destination_url_logs;
create policy "authenticated read destination_url_logs" on public.destination_url_logs for select to authenticated using (
  exists (
    select 1 from public.destination_urls d join public.lps l on l.id = d.lp_id
    join public.products p on p.id = l.product_id
    where d.id = destination_url_logs.destination_url_id and p.company_id = public.current_company_id()
  )
);
drop policy if exists "anonymous insert destination_url_logs" on public.destination_url_logs;
create policy "anonymous insert destination_url_logs" on public.destination_url_logs for insert to anon with check (true);
