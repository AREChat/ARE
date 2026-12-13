-- ⚠ 消さないでください（DO NOT DELETE）
-- 通知の「本文を表示する」のオンオフをなくし、つねに本文を表示する（2026-12-13）。
--  ・登録ずみの端末の show_body を すべて true にそろえる（古い画面が false を入れても、送るときは true にする）
--  ・push_targets は、show_body を つねに true で返す
-- 実行する場所：ARE-dev → 本番（運用）。もういちど流しても大丈夫。
update public.push_subscriptions set show_body = true where show_body is distinct from true;
alter table public.push_subscriptions alter column show_body set default true;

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
            select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'show_body', true))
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
