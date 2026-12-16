-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。
-- すべての機能は 常にオン（2026-12-16）。
--  ・既存ユーザー・新規ユーザー関係なく、アプリの更新後は すべての機能スイッチが オンになる（画面側で そろえる）。
--  ・オフにしたい人は、管理者に「オフ申請」を出す。管理者が「承認」したスイッチだけ、本人がオフにできる。「却下」すると オンのまま。
--  ・管理者は、自分のスイッチを いつでも自由にオン／オフできる（申請も承認も いらない）。
--  ・申請の記録：public.feature_off_requests（本人は 自分の分を読むだけ。入れる・変える・消すのは 関数だけ）
--     状態：pending（承認待ち）／approved（承認＝オフにできる）／rejected（却下＝オンのまま）
-- 実行する場所：まず ARE-dev で確かめてから、本番（運用）で実行する。もういちど流しても大丈夫。

create table if not exists public.feature_off_requests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  feature_key text not null check (char_length(feature_key) between 1 and 40),
  status      text not null default 'pending' check (status in ('pending','approved','rejected')),
  reason      text check (reason is null or char_length(reason) <= 200),
  created_at  timestamptz not null default now(),
  decided_at  timestamptz,
  decided_by  uuid,
  unique (user_id, feature_key)
);
alter table public.feature_off_requests enable row level security;
revoke all on public.feature_off_requests from anon, authenticated;
grant select on public.feature_off_requests to authenticated;

drop policy if exists feature_off_requests_read on public.feature_off_requests;
create policy feature_off_requests_read on public.feature_off_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin_user((select auth.uid())));

create index if not exists feature_off_requests_status_idx on public.feature_off_requests (status, created_at);

-- 本人：オフ申請を出す（すでに承認ずみなら そのまま。却下のあとは また出せる）
create or replace function public.request_feature_off(p_key text, p_reason text default null)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare cur text;
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if p_key is null or char_length(btrim(p_key)) = 0 or char_length(p_key) > 40 then raise exception 'invalid_key'; end if;
  select status into cur from public.feature_off_requests where user_id = (select auth.uid()) and feature_key = p_key;
  if cur = 'approved' then return 'approved'; end if;
  insert into public.feature_off_requests(user_id, feature_key, status, reason, created_at)
  values ((select auth.uid()), p_key, 'pending', left(p_reason, 200), now())
  on conflict (user_id, feature_key) do update
    set status = 'pending', reason = excluded.reason, created_at = now(), decided_at = null, decided_by = null;
  return 'pending';
end;
$$;
revoke all on function public.request_feature_off(text, text) from public, anon;
grant execute on function public.request_feature_off(text, text) to authenticated;

-- 本人：自分の申請の状態（承認されたものだけ、オフにできる）
create or replace function public.my_feature_permits()
returns table(feature_key text, status text)
language sql
security definer
set search_path = ''
stable
as $$
  select r.feature_key, r.status from public.feature_off_requests r where r.user_id = (select auth.uid());
$$;
revoke all on function public.my_feature_permits() from public, anon;
grant execute on function public.my_feature_permits() to authenticated;

-- 管理者：申請の一覧（承認待ちを先に）
create or replace function public.admin_list_feature_off_requests(p_limit int default 100)
returns table(id uuid, user_id uuid, user_name text, feature_key text, status text, reason text, created_at timestamptz, decided_at timestamptz)
language plpgsql
security definer
set search_path = ''
stable
as $$
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if not private.is_admin_user((select auth.uid())) then raise exception 'admin_required'; end if;
  return query
    select r.id, r.user_id, coalesce(p.display_name, 'ユーザー'), r.feature_key, r.status, r.reason, r.created_at, r.decided_at
    from public.feature_off_requests r
    left join public.profiles p on p.id = r.user_id
    order by (r.status = 'pending') desc, coalesce(r.decided_at, r.created_at) desc
    limit greatest(1, least(coalesce(p_limit, 100), 300));
end;
$$;
revoke all on function public.admin_list_feature_off_requests(int) from public, anon;
grant execute on function public.admin_list_feature_off_requests(int) to authenticated;

-- 管理者：承認する／却下する（承認したあとでも、却下にすれば 取り消せる＝本人は オンにもどる）
create or replace function public.admin_decide_feature_off(p_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if not private.is_admin_user((select auth.uid())) then raise exception 'admin_required'; end if;
  update public.feature_off_requests
     set status = case when coalesce(p_approve, false) then 'approved' else 'rejected' end,
         decided_at = now(), decided_by = (select auth.uid())
   where id = p_id;
  if not found then raise exception 'request_not_found'; end if;
end;
$$;
revoke all on function public.admin_decide_feature_off(uuid, boolean) from public, anon;
grant execute on function public.admin_decide_feature_off(uuid, boolean) to authenticated;

-- 管理者：申請がなくても、ユーザーごと・機能ごとに オフを許可する／取り消す
create or replace function public.admin_set_feature_off(p_user uuid, p_key text, p_allowed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if not private.is_admin_user((select auth.uid())) then raise exception 'admin_required'; end if;
  if p_user is null or p_key is null or char_length(btrim(p_key)) = 0 or char_length(p_key) > 40 then raise exception 'invalid_args'; end if;
  insert into public.feature_off_requests(user_id, feature_key, status, decided_at, decided_by)
  values (p_user, p_key, case when coalesce(p_allowed, false) then 'approved' else 'rejected' end, now(), (select auth.uid()))
  on conflict (user_id, feature_key) do update
    set status = excluded.status, decided_at = now(), decided_by = (select auth.uid());
end;
$$;
revoke all on function public.admin_set_feature_off(uuid, text, boolean) from public, anon;
grant execute on function public.admin_set_feature_off(uuid, text, boolean) to authenticated;
