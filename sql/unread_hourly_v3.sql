-- ⚠ 消さないでください（DO NOT DELETE）。Supabase に実行した SQL の記録（正本）です。
-- 未読メールを 1時間ごとに（2026-12-16）
--  ・いまメールを送っているアカウント（private.unread_mail_targets）のうち、
--      「未読が 5件以上たまっている」または「いちばん古い未読が 2日以上たっている」人 → 1時間ごとに メールを送る
--      それ以外の人（未読 1〜4件・2日未満）→ 今までどおり 6時間ごと（日本時間 1・7・13・19時）
--  ・同じ人に 同じ1時間の枠では 2通 送らない（private.unread_mail_sent_v1）。管理者・家庭の区分の人は 今までどおり 対象外。
--  ・cron を「毎時 0分」に変更（確認は 対象の人の分だけ。未読がなければ 何もしません）。
--  ・もういちど流しても大丈夫。元に戻すときは unread_escalate_v2.sql の最後の cron（6時間ごと）を流す。
-- ※ メールの文面・宛先は 変えません（GAS 側 unread-mail.gs は そのまま）。

create or replace function private.unread_mail_run_v1(p_dry boolean default false, p_force boolean default false)
returns jsonb language plpgsql security definer set search_path = ''
as $function$
declare
  items jsonb;
  cfg_url text; cfg_token text; req_id bigint;
  jst_now timestamp := now() at time zone 'Asia/Tokyo';
  jst_today date := jst_now::date;
  jst_hour int := extract(hour from jst_now)::int;
  slot text := case when jst_hour >= 17 or jst_hour < 5 then 'night' when jst_hour < 10 then 'morning' else 'noon' end;
  v_win text := to_char(date_trunc('hour', jst_now), 'YYYY-MM-DD"T"HH24');
begin
  select coalesce(jsonb_agg(q.x), '[]'::jsonb) into items from (
    select jsonb_build_object(
             'uid', t.user_id,
             'email', t.email,
             'name', coalesce(p.display_name, ''),
             'n', s.n,
             'days', greatest(0, jst_today - (s.oldest at time zone 'Asia/Tokyo')::date),
             'adminN', s.admin_n,
             'adminDays', case when s.admin_oldest is null then null
                               else greatest(0, jst_today - (s.admin_oldest at time zone 'Asia/Tokyo')::date) end
           ) as x
    from private.unread_mail_targets t
    join public.profiles p on p.id = t.user_id
    cross join lateral private.unread_stats_v1(t.user_id) s
    where t.enabled
      and s.n >= 1
      and not private.is_admin_user(t.user_id)
      and private.seg_of(t.user_id) <> 'home'
      -- 1時間ごと：未読が 5件以上、または いちばん古い未読が 2日以上の人。それ以外の人は 今までどおり 6時間ごと（日本時間 1・7・13・19時）
      and (p_dry or p_force or (
            not exists (select 1 from private.unread_mail_sent_v1 d where d.user_id = t.user_id and d.win = v_win)
            and (s.n >= 5 or s.oldest <= now() - interval '2 days' or jst_hour in (1, 7, 13, 19))))
  ) q;
  if p_dry then return items; end if;
  if jsonb_array_length(items) = 0 then
    insert into private.unread_mail_runlog(slot, targets, outcome) values (slot, 0, 'no_unread_or_done');
    return items;
  end if;
  select url, token into cfg_url, cfg_token from private.aibot_cfg where id = 1;
  if coalesce(cfg_url, '') = '' or coalesce(cfg_token, '') = '' then
    insert into private.unread_mail_runlog(slot, targets, outcome) values (slot, jsonb_array_length(items), 'no_gas');
    return jsonb_build_object('error', 'no_gas');
  end if;
  select net.http_post(
    url := cfg_url,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('action', 'unreadmail', 'op', 'send', 'token', cfg_token, 'slot', slot, 'win', v_win,
                               'items', (select jsonb_agg(e - 'uid') from jsonb_array_elements(items) e)),
    timeout_milliseconds := 30000) into req_id;
  insert into private.unread_mail_sent_v1(user_id, win)
    select (e->>'uid')::uuid, v_win from jsonb_array_elements(items) e
    on conflict (user_id, win) do update set sent_at = now();
  delete from private.unread_mail_sent_v1 where sent_at < now() - interval '3 days';
  insert into private.unread_mail_runlog(slot, targets, outcome, request_id) values (slot, jsonb_array_length(items), 'queued', req_id);
  delete from private.unread_mail_runlog where ran_at < now() - interval '60 days';
  return jsonb_build_object('queued', jsonb_array_length(items), 'slot', slot, 'win', v_win, 'request_id', req_id);
exception when others then
  insert into private.unread_mail_runlog(slot, targets, outcome) values (slot, null, 'error: ' || left(sqlerrm, 200));
  raise;
end;
$function$;
revoke all on function private.unread_mail_run_v1(boolean, boolean) from public, anon, authenticated;

-- ---------- 毎時 0分（UTC の 毎時 0分＝日本時間でも 毎時 0分） ----------
select cron.unschedule('unread-mail-6h') where exists (select 1 from cron.job where jobname = 'unread-mail-6h');
select cron.unschedule('unread-mail-hourly') where exists (select 1 from cron.job where jobname = 'unread-mail-hourly');
select cron.schedule('unread-mail-hourly', '0 * * * *', 'select private.unread_mail_run_v1()');
