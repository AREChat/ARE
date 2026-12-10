-- 未読の催促（2026-12-09）
--  ① 毎日 朝7時・昼12時・夜9時（日本時間）：未読がある人へ、催促メールを GAS（AIbot の中の unread-mail.gs）経由で送る。未読がたまり、日がたつほど文面を強くする
--  ② 未読のいちばん古いものが 1週間をこえた人へ：5分ごとに「未読件数があります」のプッシュ（閉じていても届く）
-- Supabase への負荷を小さくするため：
--  ・メールは 6時間ごと（1日4回）・対象は登録した数人だけ（1回の計算のみ）。
--  ・5分ごとの確認は、「対象の人の表（nag_targets_v1）が空でないか」を見るだけ。空なら何もしない。
--  ・対象の人の表は、1時間に1回だけ作り直す（プッシュを登録している人だけが見る対象）。
-- ※ メールアドレスは、公開しない（private スキーマ）。このファイルには書かない。

-- ---------- メールの宛先（アドレスは別に入れる。アプリからは見えない） ----------
create table if not exists private.unread_mail_targets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 200),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
alter table private.unread_mail_targets enable row level security;
revoke all on private.unread_mail_targets from anon, authenticated;

-- ---------- 5分ごとの催促の対象 ----------
create table if not exists private.nag_targets_v1 (
  user_id uuid primary key,
  since timestamptz not null default now()
);
alter table private.nag_targets_v1 enable row level security;
revoke all on private.nag_targets_v1 from anon, authenticated;

-- ---------- 未読の数え方（どちらの催促も、これを使う） ----------
-- n＝未読の件数／oldest＝いちばん古い未読の時刻／admin_n・admin_oldest＝そのうち、管理者から来たもの
create or replace function private.unread_stats_v1(p_user uuid)
returns table(n int, oldest timestamptz, admin_n int, admin_oldest timestamptz)
language sql stable security definer set search_path = ''
as $$
  select count(*)::int,
         min(m.created_at),
         (count(*) filter (where private.is_admin_user(m.sender_id)))::int,
         min(m.created_at) filter (where private.is_admin_user(m.sender_id))
  from public.chat_room_members rm
  join public.messages m on m.room_id = rm.room_id
  where rm.user_id = p_user
    and m.sender_id <> p_user
    and m.deleted_at is null
    and coalesce(m.is_auto_reply, false) = false
    and (m.expires_at is null or m.expires_at > now())
    and (rm.last_read_at is null or m.created_at > rm.last_read_at)
    and not exists (select 1 from public.room_mutes x where x.user_id = p_user and x.room_id = rm.room_id)
$$;
revoke all on function private.unread_stats_v1(uuid) from public, anon, authenticated;

-- ---------- ① 朝7時のメール ----------
-- p_dry = true のときは、送らずに「送る内容」だけ返す
create or replace function private.unread_mail_run_v1(p_dry boolean default false)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  items jsonb;
  cfg_url text; cfg_token text;
  jst_today date := (now() at time zone 'Asia/Tokyo')::date;
  jst_hour int := extract(hour from (now() at time zone 'Asia/Tokyo'))::int;
  slot text := case when jst_hour < 10 then 'morning' when jst_hour < 17 then 'noon' else 'night' end;
begin
  select coalesce(jsonb_agg(q.x), '[]'::jsonb) into items from (
    select jsonb_build_object(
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
  ) q;
  if p_dry or jsonb_array_length(items) = 0 then return items; end if;
  select url, token into cfg_url, cfg_token from private.aibot_cfg where id = 1;
  if coalesce(cfg_url, '') = '' or coalesce(cfg_token, '') = '' then return jsonb_build_object('error', 'no_gas'); end if;
  perform net.http_post(
    url := cfg_url,
    headers := jsonb_build_object('Content-Type', 'text/plain;charset=utf-8'),
    body := jsonb_build_object('action', 'unreadmail', 'op', 'send', 'token', cfg_token, 'slot', slot, 'items', items),
    timeout_milliseconds := 30000);
  return jsonb_build_object('queued', jsonb_array_length(items));
end;
$$;
revoke all on function private.unread_mail_run_v1(boolean) from public, anon, authenticated;

-- ---------- ② 1週間をこえた人への、5分ごとの催促 ----------
-- プッシュを登録している人のうち、「1週間より古い未読」がある人（管理者・家庭は除く）
create or replace function private.nag_eligible_v1()
returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select distinct s.user_id
  from public.push_subscriptions s
  where not private.is_admin_user(s.user_id)
    and private.seg_of(s.user_id) <> 'home'
    and exists (
      select 1
      from public.chat_room_members rm
      join public.messages m on m.room_id = rm.room_id
      where rm.user_id = s.user_id
        and m.sender_id <> s.user_id
        and m.deleted_at is null
        and coalesce(m.is_auto_reply, false) = false
        and (m.expires_at is null or m.expires_at > now())
        and m.created_at < now() - interval '7 days'
        and (rm.last_read_at is null or m.created_at > rm.last_read_at)
        and not exists (select 1 from public.room_mutes x where x.user_id = s.user_id and x.room_id = rm.room_id))
$$;
revoke all on function private.nag_eligible_v1() from public, anon, authenticated;

create or replace function private.nag_refresh_v1()
returns int
language plpgsql security definer set search_path = ''
as $$
declare k int;
begin
  delete from private.nag_targets_v1 where user_id not in (select * from private.nag_eligible_v1());
  insert into private.nag_targets_v1(user_id) select * from private.nag_eligible_v1() on conflict do nothing;
  select count(*) into k from private.nag_targets_v1;
  return k;
end;
$$;
revoke all on function private.nag_refresh_v1() from public, anon, authenticated;

-- 送る直前に、もういちど「いまも 1週間より古い未読があるか」を確かめて、宛先（プッシュの登録）を返す（edge function「nag-push」用）
create or replace function public.push_nag_targets()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare res jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', s.user_id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'unread', st.n)), '[]'::jsonb)
  into res
  from private.nag_targets_v1 t
  join public.push_subscriptions s on s.user_id = t.user_id
  cross join lateral private.unread_stats_v1(t.user_id) st
  where st.n > 0
    and st.oldest < now() - interval '7 days'
    and not private.is_admin_user(t.user_id)
    and private.seg_of(t.user_id) <> 'home'
    and not private.in_quiet_hours_v1(t.user_id);
  return res;
end;
$$;
revoke all on function public.push_nag_targets() from public, anon, authenticated;
grant execute on function public.push_nag_targets() to service_role;
-- ※ 2026-12-09 以降の内容は sql/unread_escalate_v2.sql（6時間ごと・強さ別の催促）に引きついでいます
