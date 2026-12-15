-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行する SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 管理者が「ログイン失敗の履歴」を 自由に メモ・削除できるようにする（admin_login_events_v1。2026-12-15 作成・本番への適用は 承認のあと）
-- ・元の記録（admin_list_login_events が読むもの）には さわらない。メモと「削除ずみ」の印だけを 別のテーブルに 持つ
--   → 削除した行は 一覧から消える（元の記録は 90日で 自動的に 消える）。まちがえて削除したときは「削除ずみを見る」から 戻せる
-- ・一覧：admin_list_login_events_v2(p_limit, p_show_deleted)  … 元の一覧に memo / deleted / ev_key を足して返す
-- ・メモ：admin_set_login_event_memo(p_login_id, p_occurred_at, p_memo)
-- ・削除／戻す：admin_delete_login_event(p_login_id, p_occurred_at, p_deleted)
create table if not exists private.login_event_notes (
  login_id    text        not null,
  occurred_at timestamptz not null,
  memo        text        not null default '' check (char_length(memo) <= 1000),
  deleted     boolean     not null default false,
  updated_by  uuid,
  updated_at  timestamptz not null default now(),
  primary key (login_id, occurred_at)
);
alter table private.login_event_notes enable row level security;   -- 画面からは 直接さわれない（下の関数だけが 読み書きする）

create or replace function public.admin_list_login_events_v2(p_limit integer default 100, p_show_deleted boolean default false)
returns setof jsonb language plpgsql stable security definer set search_path to '' as $function$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  return query
    select to_jsonb(e) || jsonb_build_object('memo', coalesce(n.memo, ''), 'deleted', coalesce(n.deleted, false))
    from public.admin_list_login_events(least(greatest(coalesce(p_limit, 100), 1), 500)) e
    left join private.login_event_notes n on n.login_id = (to_jsonb(e) ->> 'login_id') and n.occurred_at = ((to_jsonb(e) ->> 'occurred_at')::timestamptz)
    where p_show_deleted or not coalesce(n.deleted, false);
end $function$;

create or replace function public.admin_set_login_event_memo(p_login_id text, p_occurred_at timestamptz, p_memo text)
returns void language plpgsql security definer set search_path to '' as $function$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  insert into private.login_event_notes(login_id, occurred_at, memo, updated_by, updated_at)
  values (p_login_id, p_occurred_at, left(coalesce(p_memo, ''), 1000), uid, now())
  on conflict (login_id, occurred_at) do update set memo = excluded.memo, updated_by = uid, updated_at = now();
end $function$;

create or replace function public.admin_delete_login_event(p_login_id text, p_occurred_at timestamptz, p_deleted boolean default true)
returns void language plpgsql security definer set search_path to '' as $function$
declare uid uuid := (select auth.uid());
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  insert into private.login_event_notes(login_id, occurred_at, deleted, updated_by, updated_at)
  values (p_login_id, p_occurred_at, coalesce(p_deleted, true), uid, now())
  on conflict (login_id, occurred_at) do update set deleted = coalesce(p_deleted, true), updated_by = uid, updated_at = now();
end $function$;

revoke all on function public.admin_list_login_events_v2(integer, boolean) from public, anon;
revoke all on function public.admin_set_login_event_memo(text, timestamptz, text) from public, anon;
revoke all on function public.admin_delete_login_event(text, timestamptz, boolean) from public, anon;
grant execute on function public.admin_list_login_events_v2(integer, boolean) to authenticated;
grant execute on function public.admin_set_login_event_memo(text, timestamptz, text) to authenticated;
grant execute on function public.admin_delete_login_event(text, timestamptz, boolean) to authenticated;
