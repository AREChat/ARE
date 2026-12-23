-- 友達・社員の区分：1日以上の未読があれば、閉じていても 1時間ごとに強い通知（2026-12-23）
--  ・いままでの催促（件数・古さのレベル／6時間ごと・5分ごと）は そのまま。そこへ 条件を 足すだけ。
--  ・Supabase への負荷は 増やさない：cron・Edge Function は そのまま（対象の表に 友達・社員の 数人が 増えるだけ）。
--  ・1日を こえてから 最初の通知までは、最大 1時間ほど かかる（対象の表は 1時間に1回 作り直すため）。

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
    and (private.unread_level_v1(st.n, extract(epoch from (now() - st.oldest)) / 86400.0) >= 2
      or (private.seg_of(u.user_id) in ('work', 'friend') and st.oldest < now() - interval '1 day'))
$$;
revoke all on function private.nag_eligible_v1() from public, anon, authenticated;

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
           (private.seg_of(t.user_id) in ('work', 'friend') and st.oldest < now() - interval '1 day') as hourly,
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
    where (lvl >= 2 and (
            ((lvl >= 5 or old7) and (last_at is null or last_at <= now() - interval '4 minutes 30 seconds'))
            or (last_at is null or last_at <= now() - interval '5 hours 55 minutes')))
       or (hourly and (last_at is null or last_at <= now() - interval '59 minutes'))
  ), mark as (
    insert into private.nag_last_v1(user_id, last_at)
    select distinct user_id, now() from due
    on conflict (user_id) do update set last_at = excluded.last_at
    returning 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'user_id', d.user_id, 'endpoint', d.endpoint, 'p256dh', d.p256dh, 'auth', d.auth,
           'unread', d.n, 'level', case when d.old7 or d.hourly then greatest(d.lvl, 4) else d.lvl end)), '[]'::jsonb)
  into res from due d;
  return res;
end;
$$;
revoke all on function public.push_nag_targets() from public, anon, authenticated;
grant execute on function public.push_nag_targets() to service_role;
