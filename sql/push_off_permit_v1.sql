-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。
-- 通知は、一度オンにしたら、本人はオフにできない（2026-12-13）。
--  ・オフにしたい人は、管理者に申告する。管理者が「通知オフを許可」すると、その人の画面に「通知をオフにする」ボタンが出る。
--  ・許可は 1回きり：本人がオフにしたら、許可は使いきり（push_off_use）。もういちどオフにするには、また 許可がいる。
--  ・許可の印：public.push_off_permits（本人は 自分の分を読むだけ。入れる・消すのは 関数だけ）
-- 実行する場所：まず ARE-dev で確かめてから、本番（運用）で実行する。もういちど流しても大丈夫。

create table if not exists public.push_off_permits (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  granted_by uuid,
  granted_at timestamptz not null default now()
);
alter table public.push_off_permits enable row level security;
revoke all on public.push_off_permits from anon, authenticated;
grant select on public.push_off_permits to authenticated;

drop policy if exists push_off_permits_read on public.push_off_permits;
create policy push_off_permits_read on public.push_off_permits
  for select to authenticated
  using (user_id = (select auth.uid()) or private.is_admin_user((select auth.uid())));

-- 管理者：通知オフを 許可する／取り消す
create or replace function public.admin_set_push_off_permit(p_user uuid, p_allowed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if not private.is_admin_user((select auth.uid())) then raise exception 'admin_required'; end if;
  if p_user is null then raise exception 'invalid_user'; end if;
  if coalesce(p_allowed, false) then
    insert into public.push_off_permits(user_id, granted_by, granted_at)
    values (p_user, (select auth.uid()), now())
    on conflict (user_id) do update set granted_by = excluded.granted_by, granted_at = excluded.granted_at;
  else
    delete from public.push_off_permits where user_id = p_user;
  end if;
end;
$$;
revoke all on function public.admin_set_push_off_permit(uuid, boolean) from public, anon;
grant execute on function public.admin_set_push_off_permit(uuid, boolean) to authenticated;

-- 本人：許可を使う（許可があれば 消して true、なければ false。管理者は いつでも true）。通知をオフにする直前に 呼ぶ
create or replace function public.push_off_use()
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare n int;
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if private.is_admin_user((select auth.uid())) then return true; end if;
  delete from public.push_off_permits where user_id = (select auth.uid());
  get diagnostics n = row_count;
  return n > 0;
end;
$$;
revoke all on function public.push_off_use() from public, anon;
grant execute on function public.push_off_use() to authenticated;
