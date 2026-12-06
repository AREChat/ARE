-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 「編集したよ」「投稿・ストーリーズをアップしたよ」のお知らせ（2026-12-05）
--   ・メッセージを編集したとき → 同じ部屋の人に「○○さんがメッセージを編集しました」
--   ・投稿・ストーリーズをアップしたとき → 見られる人に「○○さんが…をアップロードしました」
--   ・投稿・ストーリーズを編集したとき → 見られる人に「○○さんが…を編集しました」
--   ・★ 管理者が「編集」しても お知らせは出さない（管理者以外の人の編集だけ）。管理者かどうかは サーバーの中だけで調べる（画面には出ない）
--   ・画面（chat-notify.js の nfOnNotice）は、この表の INSERT を リアルタイムで受けとって、ポップアップ＋音で知らせる
--   ・お知らせは1日で自動で消える（表は小さいまま）。Supabase の読み書きは「イベントが起きたときの1行」だけ。
--   ・Supabase の SQL エディタで、このファイルを そのまま 流す（何度流しても大丈夫）。

create table if not exists public.notice_events (
    id bigint generated always as identity primary key,
    kind text not null check (kind in ('msg_edit','post_new','post_edit','story_new','story_edit')),
    actor_id uuid not null,
    room_id uuid,
    ref_id uuid not null,
    created_at timestamptz not null default now()
);
create index if not exists notice_events_created_idx on public.notice_events (created_at);

alter table public.notice_events enable row level security;
revoke all on public.notice_events from anon, authenticated;
grant select on public.notice_events to authenticated;

-- 読めるのは「見られる人」だけ（自分のお知らせは除く）。行の内容は、元の表（messages / posts / stories）の見える範囲に合わせる
drop policy if exists notice_events_read on public.notice_events;
create policy notice_events_read on public.notice_events for select to authenticated using (
    actor_id <> (select auth.uid())
    and (
        (kind = 'msg_edit' and exists (select 1 from public.chat_room_members x where x.room_id = notice_events.room_id and x.user_id = (select auth.uid())))
        or (kind in ('post_new','post_edit') and public.can_view_post(notice_events.ref_id, (select auth.uid())))
        or (kind in ('story_new','story_edit') and exists (select 1 from public.stories s where s.id = notice_events.ref_id))
    )
);

-- 書きこむのは下の「きっかけ（トリガー）」だけ
create or replace function private.notice_add(p_kind text, p_actor uuid, p_room uuid, p_ref uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
    if p_actor is null then return; end if;
    insert into public.notice_events (kind, actor_id, room_id, ref_id) values (p_kind, p_actor, p_room, p_ref);
    if random() < 0.05 then delete from public.notice_events where created_at < now() - interval '1 day'; end if;
end $$;

-- 編集した人が管理者のときは、お知らせを出さない（auth.uid() が空＝サーバーの作業のときも出さない）
create or replace function private.notice_editor()
returns uuid language sql stable security definer set search_path = '' as $$
    select case when u is null or private.is_admin_user(u) then null else u end from (select (select auth.uid()) as u) t
$$;

create or replace function private.trg_notice_msg_edit() returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if new.edited_at is not null and new.edited_at is distinct from old.edited_at and new.deleted_at is null then
        perform private.notice_add('msg_edit', private.notice_editor(), new.room_id, new.id);
    end if;
    return new;
end $$;
drop trigger if exists notice_msg_edit on public.messages;
create trigger notice_msg_edit after update of edited_at on public.messages for each row execute function private.trg_notice_msg_edit();

create or replace function private.trg_notice_post() returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if tg_op = 'INSERT' then
        if new.deleted_at is null and coalesce(new.visibility, '') <> 'private' then
            perform private.notice_add('post_new', new.author_id, null, new.id);
        end if;
    elsif new.edited_at is not null and new.edited_at is distinct from old.edited_at and new.deleted_at is null and coalesce(new.visibility, '') <> 'private' then
        perform private.notice_add('post_edit', private.notice_editor(), null, new.id);
    end if;
    return new;
end $$;
drop trigger if exists notice_post_new on public.posts;
create trigger notice_post_new after insert on public.posts for each row execute function private.trg_notice_post();
drop trigger if exists notice_post_edit on public.posts;
create trigger notice_post_edit after update of edited_at on public.posts for each row execute function private.trg_notice_post();

create or replace function private.trg_notice_story() returns trigger language plpgsql security definer set search_path = '' as $$
begin
    if tg_op = 'INSERT' then
        perform private.notice_add('story_new', new.user_id, null, new.id);
    elsif (new.body, new.image_path, new.bg, new.media_extra, new.meta) is distinct from (old.body, old.image_path, old.bg, old.media_extra, old.meta) then
        perform private.notice_add('story_edit', private.notice_editor(), null, new.id);
    end if;
    return new;
end $$;
drop trigger if exists notice_story_new on public.stories;
create trigger notice_story_new after insert on public.stories for each row execute function private.trg_notice_story();
drop trigger if exists notice_story_edit on public.stories;
create trigger notice_story_edit after update on public.stories for each row execute function private.trg_notice_story();

-- リアルタイムの対象に入れる
do $$ begin
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notice_events') then
        alter publication supabase_realtime add table public.notice_events;
    end if;
end $$;
