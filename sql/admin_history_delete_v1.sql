-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 管理者：不正報告・NG・ウイルス画面の「履歴」を消せるようにする（管理者だけが実行できる。ふつうのユーザーは not_allowed）
-- 流し方：Supabase の SQL エディタに ぜんぶ貼って Run（何度流しても大丈夫）
--   ・NG の記録（ng_log）…… 1件／ユーザー1人ぶん／ぜんぶ、を消せる（NG の回数 ng_state は 消さない。回数を戻すのは「赦免」）
--   ・通報（reports）…… 1件／処理ずみ（対応済み・問題なし）ぜんぶ／すべて、を消せる
--   ・ウイルス画面の記録（other_flags）…… ウイルス画面を解除した人の記録を消す／1人ぶんを消す（消すと その人の画面ロックも解けます）

create or replace function public.admin_ng_log_delete_v1(p_ids bigint[] default null, p_user uuid default null, p_all boolean default false)
returns integer language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); n integer := 0;
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  if p_ids is not null and cardinality(p_ids) > 0 then
    delete from public.ng_log where id = any(p_ids);
  elsif p_user is not null then
    delete from public.ng_log where user_id = p_user;
  elsif p_all is true then
    delete from public.ng_log;
  else
    raise exception 'nothing_selected';
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.admin_reports_delete_v1(p_ids uuid[] default null, p_scope text default null)
returns integer language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); n integer := 0;
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  if p_ids is not null and cardinality(p_ids) > 0 then
    delete from public.reports where id = any(p_ids);
  elsif p_scope = 'resolved' then
    delete from public.reports where status in ('done', 'dismissed');
  elsif p_scope = 'all' then
    delete from public.reports;
  else
    raise exception 'nothing_selected';
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.admin_other_flags_delete_v1(p_user uuid default null, p_released_only boolean default false)
returns integer language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); n integer := 0;
begin
  if uid is null or not private.is_admin_user(uid) then raise exception 'not_allowed'; end if;
  if p_user is not null then
    delete from private.other_flags where user_id = p_user;
    get diagnostics n = row_count;
    delete from private.other_send_counts where user_id = p_user;
    return n;
  elsif p_released_only is true then
    delete from private.other_flags where virus = false;
  else
    raise exception 'nothing_selected';
  end if;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.admin_ng_log_delete_v1(bigint[], uuid, boolean) from public, anon;
revoke all on function public.admin_reports_delete_v1(uuid[], text) from public, anon;
revoke all on function public.admin_other_flags_delete_v1(uuid, boolean) from public, anon;
grant execute on function public.admin_ng_log_delete_v1(bigint[], uuid, boolean) to authenticated;
grant execute on function public.admin_reports_delete_v1(uuid[], text) to authenticated;
grant execute on function public.admin_other_flags_delete_v1(uuid, boolean) to authenticated;
