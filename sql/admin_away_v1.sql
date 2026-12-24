-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
--
-- 管理者の おやすみ期間（2026-12-24 追加）
--  ・日本時間 2026/12/25 0:00 〜 2027/1/4 23:59 は、管理者を offline で保存し、最終ログインは 12/24 23:59 のままにする
--  ・2027/1/5 0:00 からは、何もしなくても いつもどおり（sql/admin_busy_v1.sql と同じ busy）にもどる
--  ・画面側も同じ期間を chat-presence.js の ADMIN_AWAY で持つ

create or replace function private.admin_away_v1(p_at timestamptz)
returns boolean
language sql
immutable
set search_path to ''
as $function$
  select p_at >= timestamptz '2026-12-25 00:00:00+09' and p_at < timestamptz '2027-01-05 00:00:00+09';
$function$;
revoke all on function private.admin_away_v1(timestamptz) from public, anon, authenticated;

create or replace function public.set_my_presence(p_status text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_status text := p_status;
  v_seen timestamptz := now();
begin
  if (select auth.uid()) is null then raise exception 'authentication_required'; end if;
  if p_status is null or p_status not in ('online','away','busy','in_call','offline') then raise exception 'invalid_status'; end if;
  if private.is_admin_user((select auth.uid())) then
    if private.admin_away_v1(now()) then
      v_status := 'offline';
      v_seen := timestamptz '2026-12-24 23:59:00+09';
    elsif v_status <> 'offline' then
      v_status := 'busy';
    end if;
  end if;
  update public.profiles set presence_status = v_status, last_seen_at = v_seen where id = (select auth.uid());
end $function$;

-- 12/25 0:00（日本時間＝12/24 15:00 GMT）に、管理者の記録を 1回だけ そろえる（アプリを開いていなくても 12/24 23:59 になる）。
-- 終わったら、この予約は 自分で消える。
select cron.schedule('admin-away-start-20261225', '0 15 24 12 *', $job$
  update public.profiles set presence_status = 'offline', last_seen_at = timestamptz '2026-12-24 23:59:00+09'
   where private.is_admin_user(id) and private.admin_away_v1(now());
  select cron.unschedule('admin-away-start-20261225');
$job$);
