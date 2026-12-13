-- 「おやすみ時間」（この時間はプッシュ通知を送らない）の廃止（2026-12-13）
-- 理由：時間帯の設定が残っていると、サーバーが通知を送らず、「通知が来ない」原因になっていたため。
-- やること：
--   ① 通知の送り先を決める 4 つの関数から、「おやすみ時間中の人を除く」条件を外す
--   ② 判定用の関数 private.in_quiet_hours_v1 を消す
--   ③ 設定の表 public.notification_preferences を消す（中身は「おやすみ時間」の設定だけ）
-- 実行する場所：まず ARE-dev で確かめてから、本番（運用）で実行する。
-- もういちど流しても大丈夫（create or replace / drop if exists）。

begin;

-- ---------- ① 新着メッセージの送り先 ----------
create or replace function public.push_targets(p_message uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    m record;
    res jsonb;
begin
    select id, room_id, sender_id, content, deleted_at into m from public.messages where id = p_message;
    if not found or m.deleted_at is not null then return '{}'::jsonb; end if;
    select jsonb_build_object(
        'room_id', m.room_id,
        'content', m.content,
        'sender', (select display_name from public.profiles where id = m.sender_id),
        'room', (select case when is_group then name else null end from public.chat_rooms where id = m.room_id),
        'subs', coalesce((
            select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'show_body', s.show_body))
            from public.chat_room_members rm
            join public.push_subscriptions s on s.user_id = rm.user_id
            where rm.room_id = m.room_id and rm.user_id <> m.sender_id
              and not exists(select 1 from public.room_mutes x where x.user_id = rm.user_id and x.room_id = m.room_id)
              and not exists(select 1 from public.user_blocks b where b.user_id = rm.user_id and b.target_id = m.sender_id)
        ), '[]'::jsonb)
    ) into res;
    return res;
end;
$$;

-- ---------- ① 通話の着信の送り先 ----------
create or replace function public.call_push_targets(p_room uuid, p_caller uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_group boolean;
    v_recent int;
    res jsonb;
begin
    select is_group into v_group from public.chat_rooms where id = p_room;
    if not found or coalesce(v_group, true) then return '{}'::jsonb; end if;
    if not exists (select 1 from public.chat_room_members where room_id = p_room and user_id = p_caller) then return '{}'::jsonb; end if;
    delete from private.call_push_log where at < now() - interval '1 hour';
    select count(*) into v_recent from private.call_push_log where caller = p_caller and at > now() - interval '60 seconds';
    if v_recent >= 6 then return jsonb_build_object('limited', true); end if;
    insert into private.call_push_log(caller, room) values (p_caller, p_room);
    select jsonb_build_object(
        'caller', (select display_name from public.profiles where id = p_caller),
        'subs', coalesce((
            select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
                                                'silent', coalesce(private.is_admin_user(s.user_id), false)))
            from public.chat_room_members rm
            join public.push_subscriptions s on s.user_id = rm.user_id
            where rm.room_id = p_room and rm.user_id <> p_caller
              and not exists(select 1 from public.room_mutes x where x.user_id = rm.user_id and x.room_id = p_room)
              and not exists(select 1 from public.user_blocks b where b.user_id = rm.user_id and b.target_id = p_caller)
        ), '[]'::jsonb)
    ) into res;
    return res;
end;
$$;

-- ---------- ① 朝のお知らせの送り先 ----------
create or replace function public.push_morning_targets()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare res jsonb;
begin
    select coalesce(jsonb_agg(jsonb_build_object(
        'user_id', s.user_id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth,
        'unread', coalesce(u.n, 0))), '[]'::jsonb)
    into res
    from public.push_subscriptions s
    left join lateral (
        select count(*)::int as n
        from public.chat_room_members rm
        join public.messages m on m.room_id = rm.room_id
        where rm.user_id = s.user_id
          and m.sender_id <> s.user_id
          and m.deleted_at is null
          and (rm.last_read_at is null or m.created_at > rm.last_read_at)
          and not exists (select 1 from public.room_mutes x where x.user_id = s.user_id and x.room_id = rm.room_id)
    ) u on true
    where not private.is_admin_user(s.user_id)
      and coalesce(private.seg_of(s.user_id), 'other') <> 'home';
    return res;
end;
$$;

-- ---------- ① 未読の催促の送り先 ----------
create or replace function public.push_nag_targets()
returns jsonb
language plpgsql
security definer
set search_path = ''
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

-- ---------- ② 判定用の関数を消す ----------
drop function if exists private.in_quiet_hours_v1(uuid);

-- ---------- ③ 設定の表を消す ----------
drop table if exists public.notification_preferences;

commit;
