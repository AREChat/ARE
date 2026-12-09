-- 未読の催促 v2（2026-12-09）
--  ① 催促メール：6時間ごと（日本時間 1時・7時・13時・19時）。Supabase が「いつ・だれに」を決めて記録する（同じ6時間の枠では 1人1通まで）
--  ② 閉じていても届く強い通知（プッシュ）：未読がふえるほど 強く・間隔を短く
--       強さ（レベル）：件数 1〜2＝1 ／ 3〜5＝2 ／ 6〜9＝3 ／ 10〜19＝4 ／ 20以上＝5、いちばん古い未読 2日＝2 ／ 4日＝3 ／ 7日＝4 ／ 14日＝5（強いほう）
--       レベル1：通知なし（メールだけ） ／ レベル2〜4：6時間ごと ／ レベル5、または 1週間以上の未読：5分ごと
--       バイブ：レベルが上がるほど 長く強く（アプリ側 sw.js）
--  ・管理者・家庭の区分・おやすみ時間中の人は 除く（今までどおり）
--  ・Supabase への負荷：5分ごとの確認は「対象の人の表が空でなければ」だけ。表は 1時間に 1回 作り直す。送る直前の確認も 数人分だけ。

create or replace function private.unread_level_v1(n int, days numeric)
returns int language sql immutable
as $$
  select case when coalesce(n, 0) <= 0 then 0 else greatest(
    case when n >= 20 then 5 when n >= 10 then 4 when n >= 6 then 3 when n >= 3 then 2 else 1 end,
    case when days >= 14 then 5 when days >= 7 then 4 when days >= 4 then 3 when days >= 2 then 2 else 1 end) end
$$;
revoke all on function private.unread_level_v1(int, numeric) from public, anon, authenticated;

-- 最後に強い通知を出した時刻（人ごと）
create table if not exists private.nag_last_v1 (
  user_id uuid primary key,
  last_at timestamptz not null default now()
);
alter table private.nag_last_v1 enable row level security;
revoke all on private.nag_last_v1 from anon, authenticated;

-- 対象：プッシュを登録している人のうち、レベル2以上（管理者・家庭は除く）
create or replace function private.nag_eligible_v1()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select u.user_id from (
    select distinct s.user_id from public.push_subscriptions s
    where not private.is_admin_user(s.user_id) and private.seg_of(s.user_id) <> 'home'
  ) u
  cross join lateral private.unread_stats_v1(u.user_id) st
  where st.n > 0
    and private.unread_level_v1(st.n, extract(epoch from (now() - st.oldest)) / 86400.0) >= 2
$$;
revoke all on function private.nag_eligible_v1() from public, anon, authenticated;

-- 送る直前の確認：いまのレベルと、前回からの時間で「今 送る人」だけ返す（返した人は、送った時刻を記録）
create or replace function public.push_nag_targets()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare res jsonb;
begin
  with cand as (
    select s.user_id, s.endpoint, s.p256dh, s.auth, st.n,
           private.unread_level_v1(st.n, extract(epoch from (now() - st.oldest)) / 86400.0) as lvl,
           (st.oldest < now() - interval '7 days') as old7,
           l.last_at
    from private.nag_targets_v1 t
    join public.push_subscriptions s on s.user_id = t.user_id
    cross join lateral private.unread_stats_v1(t.user_id) st
    left join private.nag_last_v1 l on l.user_id = t.user_id
    where st.n > 0
      and not private.is_admin_user(t.user_id)
      and private.seg_of(t.user_id) <> 'home'
      and not private.in_quiet_hours_v1(t.user_id)
  ), due as (
    select * from cand
    where lvl >= 2 and (
      ((lvl >= 5 or old7) and (last_at is null or last_at <= now() - interval '4 minutes 30 seconds'))
      or (last_at is null or last_at <= now() - interval '5 hours 55 minutes'))
  ), mark as (
    insert into private.nag_last_v1(user_id, last_at)
    select distinct user_id, now() from due
    on conflict (user_id) do update set last_at = excluded.last_at
    returning 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', d.user_id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth,
           'unread', d.n, 'level', case when d.old7 then greatest(d.lvl, 4) else d.lvl end)), '[]'::jsonb)
  into res from due d;
  return res;
end;
$$;
revoke all on function public.push_nag_targets() from public, anon, authenticated;
grant execute on function public.push_nag_targets() to service_role;

-- ---------- メールの実行記録（いつ・どの枠で・何人に・どうなったか） ----------
create table if not exists private.unread_mail_runlog (
  id bigserial primary key,
  ran_at timestamptz not null default now(),
  slot text, dry boolean not null default false, targets int, outcome text, request_id bigint
);
revoke all on private.unread_mail_runlog from public, anon, authenticated;

-- 同じ 6時間の枠で、同じ人に 2通 送らないための記録
create table if not exists private.unread_mail_sent_v1 (
  user_id uuid not null,
  win text not null,                    -- 例：2026-12-09T19（日本時間の 枠のはじまり）
  sent_at timestamptz not null default now(),
  primary key (user_id, win)
);
revoke all on private.unread_mail_sent_v1 from public, anon, authenticated;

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
      and (p_dry or p_force or not exists (select 1 from private.unread_mail_sent_v1 d where d.user_id = t.user_id and d.win = v_win))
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
drop function if exists private.unread_mail_run_v1(boolean);

-- ---------- 6時間ごと（日本時間 1・7・13・19時） ----------
select cron.unschedule('unread-mail-3times') where exists (select 1 from cron.job where jobname = 'unread-mail-3times');
select cron.schedule('unread-mail-6h', '0 16,22,4,10 * * *', 'select private.unread_mail_run_v1()');
