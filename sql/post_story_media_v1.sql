-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 投稿・ストーリーの「複数の写真/動画」「投稿の編集」「ストーリーの機能（アンケート・質問・カウントダウン・リアクション・見た人）」（post_story_media_v1）
-- 方針（Supabase をふやさない）：
--   ・1つめの写真/動画は これまでどおり image_path。2つめ以降は media_extra（text[]）に入れる。→ 古い画面でも 1つめは見える。
--   ・ストーリーの かざり（文字の色・スタンプ・アンケート・質問・カウントダウン・フィルター）は meta（jsonb）に 1つだけ入れる。
--   ・アンケートの票・質問の答え・リアクション・見た人は story_acts（1人1種類につき1行）。画面からは直接さわれず、下の関数だけで読み書きする。
--   ・画像をドライブへ移す処理／ゴミ掃除／期限切れの掃除は、media_extra も 見るように 直す（使われている画像を うっかり消さない）。

-- ---------- 列 ----------
alter table public.posts              add column if not exists media_extra text[] not null default '{}'::text[];
alter table public.posts              add column if not exists edited_at timestamptz;
alter table public.scheduled_posts    add column if not exists media_extra text[] not null default '{}'::text[];
alter table public.stories            add column if not exists media_extra text[] not null default '{}'::text[];
alter table public.stories            add column if not exists meta jsonb;
alter table public.scheduled_stories  add column if not exists media_extra text[] not null default '{}'::text[];
alter table public.scheduled_stories  add column if not exists meta jsonb;

-- ---------- ストーリーの反応（票・答え・リアクション・見た人） ----------
create table if not exists public.story_acts (
  story_id   uuid not null references public.stories(id) on delete cascade,
  user_id    uuid not null,
  kind       text not null check (kind in ('vote','react','answer','view')),
  value      text not null default '',
  created_at timestamptz not null default now(),
  primary key (story_id, user_id, kind)
);
alter table public.story_acts enable row level security;
revoke all on public.story_acts from anon, authenticated;
create index if not exists story_acts_user_idx on public.story_acts (user_id);

-- ---------- 道具 ----------
create or replace function private.media_paths_ok_v1(p_me uuid, p_paths text[], p_max int default 10)
returns boolean language plpgsql immutable set search_path to '' as $$
declare x text;
begin
  if p_paths is null then return true; end if;
  if coalesce(array_length(p_paths, 1), 0) > p_max then return false; end if;
  foreach x in array p_paths loop
    if x is null or x !~ ('^' || p_me::text || '/[A-Za-z0-9._-]{1,150}$') then return false; end if;
  end loop;
  return true;
end $$;

-- ストーリーの meta：使ってよい名前だけ残し、大きさも かぎる
create or replace function private.story_meta_clean_v1(p jsonb)
returns jsonb language plpgsql immutable set search_path to '' as $$
declare r jsonb;
begin
  if p is null or p = 'null'::jsonb then return null; end if;
  if jsonb_typeof(p) <> 'object' then raise exception 'invalid_meta'; end if;
  if octet_length(p::text) > 4000 then raise exception 'meta_too_large'; end if;
  r := jsonb_strip_nulls(jsonb_build_object('tx', p->'tx', 'st', p->'st', 'poll', p->'poll', 'q', p->'q', 'cd', p->'cd', 'fl', p->'fl'));
  if r = '{}'::jsonb then return null; end if;
  return r;
end $$;

-- ---------- 投稿：複数の写真/動画 ----------
create or replace function public.create_post_media(p_body text, p_paths text[], p_visibility text default 'public')
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := trim(coalesce(p_body, '')); v_vis text := coalesce(p_visibility, 'public');
        v_paths text[] := coalesce(p_paths, '{}'::text[]); v_n int := coalesce(array_length(p_paths, 1), 0); v_id uuid;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if char_length(v_body) > 500 then raise exception 'post_too_long'; end if;
  if v_body = '' and v_n = 0 then raise exception 'post_empty'; end if;
  if v_vis not in ('public','followers','private') then raise exception 'invalid_visibility'; end if;
  if not private.media_paths_ok_v1(v_me, v_paths, 10) then raise exception 'invalid_image_path'; end if;
  if (select count(*) from public.posts p where p.author_id = v_me and p.created_at > now() - interval '1 hour') >= 20 then raise exception 'rate_limited'; end if;
  insert into public.posts (author_id, body, image_path, media_extra, visibility)
  values (v_me, v_body, case when v_n >= 1 then v_paths[1] end, case when v_n >= 2 then v_paths[2:v_n] else '{}'::text[] end, v_vis) returning id into v_id;
  return v_id;
end $$;

create or replace function public.schedule_post_media(p_body text, p_paths text[], p_visibility text, p_send_at timestamptz)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := trim(coalesce(p_body, '')); v_vis text := coalesce(p_visibility, 'public');
        v_paths text[] := coalesce(p_paths, '{}'::text[]); v_n int := coalesce(array_length(p_paths, 1), 0); v_id uuid;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if char_length(v_body) > 500 then raise exception 'post_too_long'; end if;
  if v_body = '' and v_n = 0 then raise exception 'post_empty'; end if;
  if v_vis not in ('public','followers','private') then raise exception 'invalid_visibility'; end if;
  if not private.media_paths_ok_v1(v_me, v_paths, 10) then raise exception 'invalid_image_path'; end if;
  if p_send_at is null or p_send_at < now() + interval '30 seconds' or p_send_at > now() + interval '30 days' then raise exception 'send_at_out_of_range'; end if;
  if (select count(*) from public.scheduled_posts s where s.author_id = v_me and s.status = 'pending') >= 30 then raise exception 'too_many_scheduled'; end if;
  insert into public.scheduled_posts (author_id, body, image_path, media_extra, visibility, send_at)
  values (v_me, v_body, case when v_n >= 1 then v_paths[1] end, case when v_n >= 2 then v_paths[2:v_n] else '{}'::text[] end, v_vis, p_send_at) returning id into v_id;
  return v_id;
end $$;

-- 投稿の編集：文章・公開範囲・写真/動画（外す・足す・順番）。かえすのは「外された」ファイルのパス（画面が 保存場所から消す）
create or replace function public.edit_my_post(p_post_id uuid, p_body text, p_visibility text, p_paths text[] default null)
returns text[] language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := trim(coalesce(p_body, '')); v_vis text := coalesce(p_visibility, 'public');
        r record; v_old text[]; v_new text[]; v_n int; v_removed text[]; x text;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  select * into r from public.posts where id = p_post_id and author_id = v_me and deleted_at is null for update;
  if not found then raise exception 'not_allowed'; end if;
  v_old := array_remove(array[r.image_path] || r.media_extra, null);
  v_new := coalesce(p_paths, v_old);
  v_n := coalesce(array_length(v_new, 1), 0);
  if v_n > 10 then raise exception 'too_many_media'; end if;
  foreach x in array v_new loop
    if not (x = any(v_old)) and not private.media_paths_ok_v1(v_me, array[x], 1) then raise exception 'invalid_image_path'; end if;
  end loop;
  if char_length(v_body) > 500 then raise exception 'post_too_long'; end if;
  if v_body = '' and v_n = 0 then raise exception 'post_empty'; end if;
  if v_vis not in ('public','followers','private') then raise exception 'invalid_visibility'; end if;
  v_removed := coalesce(array(select o from unnest(v_old) o where not (o = any(v_new))), '{}'::text[]);
  update public.posts set body = v_body, visibility = v_vis, edited_at = now(),
         image_path = case when v_n >= 1 then v_new[1] end,
         media_extra = case when v_n >= 2 then v_new[2:v_n] else '{}'::text[] end
   where id = p_post_id;
  return v_removed;
end $$;

-- ---------- ストーリー：複数の写真/動画＋かざり ----------
create or replace function public.create_story_media(p_body text, p_paths text[], p_bg text default 'blue', p_meta jsonb default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := nullif(trim(coalesce(p_body, '')), '');
        v_paths text[] := coalesce(p_paths, '{}'::text[]); v_n int := coalesce(array_length(p_paths, 1), 0); v_meta jsonb; v_id uuid;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  v_meta := private.story_meta_clean_v1(p_meta);
  if v_body is null and v_n = 0 and v_meta is null then raise exception 'story_empty'; end if;
  if v_body is not null and char_length(v_body) > 200 then raise exception 'story_too_long'; end if;
  if not private.media_paths_ok_v1(v_me, v_paths, 10) then raise exception 'invalid_image_path'; end if;
  if coalesce(p_bg, 'blue') not in ('blue','pink','green','orange','purple') then raise exception 'invalid_bg'; end if;
  if (select count(*) from public.stories s where s.user_id = v_me and s.expires_at > now()) >= 10 then raise exception 'too_many_stories'; end if;
  insert into public.stories (user_id, body, image_path, media_extra, bg, meta)
  values (v_me, v_body, case when v_n >= 1 then v_paths[1] end, case when v_n >= 2 then v_paths[2:v_n] else '{}'::text[] end, coalesce(p_bg, 'blue'), v_meta) returning id into v_id;
  return v_id;
end $$;

create or replace function public.schedule_story_media(p_body text, p_paths text[], p_bg text, p_send_at timestamptz, p_meta jsonb default null)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := nullif(trim(coalesce(p_body, '')), '');
        v_paths text[] := coalesce(p_paths, '{}'::text[]); v_n int := coalesce(array_length(p_paths, 1), 0); v_meta jsonb; v_id uuid;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  v_meta := private.story_meta_clean_v1(p_meta);
  if v_body is null and v_n = 0 and v_meta is null then raise exception 'story_empty'; end if;
  if v_body is not null and char_length(v_body) > 200 then raise exception 'story_too_long'; end if;
  if not private.media_paths_ok_v1(v_me, v_paths, 10) then raise exception 'invalid_image_path'; end if;
  if coalesce(p_bg, 'blue') not in ('blue','pink','green','orange','purple') then raise exception 'invalid_bg'; end if;
  if p_send_at is null or p_send_at < now() + interval '30 seconds' or p_send_at > now() + interval '30 days' then raise exception 'send_at_out_of_range'; end if;
  if (select count(*) from public.scheduled_stories s where s.user_id = v_me and s.status = 'pending') >= 30 then raise exception 'too_many_scheduled'; end if;
  insert into public.scheduled_stories (user_id, body, image_path, media_extra, bg, meta, send_at)
  values (v_me, v_body, case when v_n >= 1 then v_paths[1] end, case when v_n >= 2 then v_paths[2:v_n] else '{}'::text[] end, coalesce(p_bg, 'blue'), v_meta, p_send_at) returning id into v_id;
  return v_id;
end $$;

-- ---------- ストーリーの反応 ----------
-- kind: vote（アンケート a/b）／react（リアクション絵文字）／answer（質問への答え）／view（見た）
create or replace function public.story_act(p_story_id uuid, p_kind text, p_value text default '')
returns void language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_owner uuid; v_exp timestamptz; v_val text := left(coalesce(p_value, ''), 100);
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if p_kind not in ('vote','react','answer','view') then raise exception 'invalid_kind'; end if;
  select s.user_id, s.expires_at into v_owner, v_exp from public.stories s where s.id = p_story_id;
  if not found then raise exception 'not_found'; end if;
  if v_owner <> v_me then
    if v_exp <= now() or not exists (select 1 from public.follows f where f.follower_id = v_me and f.followee_id = v_owner) then raise exception 'not_allowed'; end if;
  end if;
  if p_kind = 'vote' and v_val not in ('a','b') then raise exception 'invalid_value'; end if;
  if p_kind = 'react' and (char_length(v_val) < 1 or char_length(v_val) > 8) then raise exception 'invalid_value'; end if;
  if p_kind = 'answer' then v_val := trim(v_val); if char_length(v_val) < 1 then raise exception 'invalid_value'; end if; end if;
  if p_kind = 'view' then if v_owner = v_me then return; end if; v_val := ''; end if;
  if (select count(*) from public.story_acts a where a.user_id = v_me and a.created_at > now() - interval '1 hour') >= 300 then raise exception 'rate_limited'; end if;
  insert into public.story_acts (story_id, user_id, kind, value) values (p_story_id, v_me, p_kind, v_val)
  on conflict (story_id, user_id, kind) do update set value = excluded.value, created_at = now();
end $$;

-- ストーリーのまとめ（票・リアクション・見た人の数。「見た人の数」は 持ち主だけ）。自分の答えもかえす
create or replace function public.story_summary(p_ids uuid[])
returns table(story_id uuid, kind text, value text, n bigint, mine boolean)
language plpgsql stable security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 50 then raise exception 'too_many_ids'; end if;
  return query
    select a.story_id, a.kind, a.value, count(*)::bigint, coalesce(bool_or(a.user_id = v_me), false)
      from public.story_acts a join public.stories s on s.id = a.story_id
     where a.story_id = any(p_ids) and a.kind in ('vote','react','view')
       and (s.user_id = v_me or (s.expires_at > now() and exists (select 1 from public.follows f where f.follower_id = v_me and f.followee_id = s.user_id)))
       and (a.kind <> 'view' or s.user_id = v_me)
     group by a.story_id, a.kind, a.value
    union all
    select a.story_id, 'answer'::text, a.value, 1::bigint, true
      from public.story_acts a where a.story_id = any(p_ids) and a.kind = 'answer' and a.user_id = v_me;
end $$;

-- 持ち主だけ：だれが 何を したか（質問の答え・リアクション・票・見た人）
create or replace function public.story_owner_detail(p_story_id uuid)
returns table(kind text, user_id uuid, value text, created_at timestamptz)
language plpgsql stable security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid());
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if not exists (select 1 from public.stories s where s.id = p_story_id and s.user_id = v_me) then raise exception 'not_allowed'; end if;
  return query select a.kind, a.user_id, a.value, a.created_at from public.story_acts a where a.story_id = p_story_id order by a.created_at desc limit 300;
end $$;

-- ---------- 予約の配達：2つめ以降の写真・かざりも いっしょに ----------
create or replace function public.deliver_due_scheduled_content()
returns integer language plpgsql security definer set search_path to '' as $$
declare r record; n int := 0; v_new uuid;
begin
  for r in select s.* from public.scheduled_posts s
           where s.status = 'pending' and s.send_at <= now()
           order by s.send_at limit 100 for update skip locked loop
    begin
      insert into public.posts (author_id, body, image_path, media_extra, visibility)
      values (r.author_id, r.body, r.image_path, r.media_extra, r.visibility) returning id into v_new;
      update public.scheduled_posts set status = 'sent', sent_at = now(), post_id = v_new where id = r.id;
      n := n + 1;
    exception when others then
      update public.scheduled_posts set status = 'failed', error = left(sqlerrm, 200) where id = r.id;
    end;
  end loop;
  for r in select s.* from public.scheduled_stories s
           where s.status = 'pending' and s.send_at <= now()
           order by s.send_at limit 100 for update skip locked loop
    begin
      insert into public.stories (user_id, body, image_path, media_extra, bg, meta)
      values (r.user_id, r.body, r.image_path, r.media_extra, r.bg, r.meta) returning id into v_new;
      update public.scheduled_stories set status = 'sent', sent_at = now(), story_id = v_new where id = r.id;
      n := n + 1;
    exception when others then
      update public.scheduled_stories set status = 'failed', error = left(sqlerrm, 200) where id = r.id;
    end;
  end loop;
  return n;
end $$;

-- ---------- ゴミ掃除・移し替え・期限切れ掃除：2つめ以降も「使われている」と数える ----------
create or replace function public.admin_storage_orphan_paths_v1()
returns table(bucket_id text, object_name text, size_bytes bigint)
language sql security definer set search_path to '' as $$
    select o.bucket_id, o.name,
           case when o.metadata ->> 'size' ~ '^[0-9]+$' then (o.metadata ->> 'size')::bigint else 0 end
    from storage.objects o
    where o.bucket_id = 'post-images'
      and o.created_at < now() - interval '1 day'
      and not exists (select 1 from public.posts p where p.image_path = o.name or o.name = any(p.media_extra))
      and not exists (select 1 from public.stories s where s.image_path = o.name or o.name = any(s.media_extra))
      and not exists (select 1 from public.scheduled_posts sp where (sp.image_path = o.name or o.name = any(sp.media_extra)) and sp.status in ('pending','failed'))
      and not exists (select 1 from public.scheduled_stories ss where (ss.image_path = o.name or o.name = any(ss.media_extra)) and ss.status in ('pending','failed'))
    order by o.created_at
    limit 1000;
$$;

create or replace function public.admin_storage_report_v1()
returns table(bucket_id text, object_count bigint, total_bytes bigint, orphan_count bigint, orphan_bytes bigint)
language sql security definer set search_path to '' as $$
    with o as (
        select x.bucket_id, x.name,
               case when x.metadata ->> 'size' ~ '^[0-9]+$' then (x.metadata ->> 'size')::bigint else 0 end as sz,
               case
                 when x.bucket_id = 'post-images' then x.created_at < now() - interval '1 day'
                      and not exists (select 1 from public.posts p where p.image_path = x.name or x.name = any(p.media_extra))
                      and not exists (select 1 from public.stories s where s.image_path = x.name or x.name = any(s.media_extra))
                 when x.bucket_id = 'chat-attachments' then x.created_at < now() - interval '1 day'
                      and x.name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[^/]+$' and x.name not like '%.emptyFolderPlaceholder'
                      and not private.storage_path_in_use_v1(x.name)
                 else false
               end as orphan
        from storage.objects x
    )
    select o.bucket_id, count(*)::bigint, coalesce(sum(o.sz), 0)::bigint,
           (count(*) filter (where o.orphan))::bigint,
           coalesce(sum(o.sz) filter (where o.orphan), 0)::bigint
    from o group by o.bucket_id order by o.bucket_id;
$$;

-- 期限切れストーリーの掃除：2つめ以降のファイルも、同じ id の行として 返す（掃除の関数は 1行ごとに image_path を消す）
create or replace function public.claim_expired_stories_for_cleanup()
returns table(id uuid, user_id uuid, image_path text)
language sql security definer set search_path to '' as $$
    select s.id, s.user_id, e.p
    from public.stories s
    cross join lateral unnest(array[s.image_path] || s.media_extra) as e(p)
    where s.expires_at <= now() - interval '7 days'
      and exists(select 1 from public.story_local_saves a where a.story_id = s.id and a.user_id = s.user_id)
    order by s.expires_at
    limit 200;
$$;

create or replace function private.media_archive_targets_v1()
returns table(bucket text, object_path text, kind text, ref_id text, owner_name text, created_at timestamptz, file_name text, mime_type text, size_bytes bigint)
language sql stable security definer set search_path to '' as $$
  select o.bucket_id::text, o.name::text, 'chat'::text, m.id::text, coalesce(pr.display_name, '')::text, m.created_at,
         coalesce(private.file_archive_json_v1(m.content) ->> 'name', '')::text,
         coalesce(nullif(private.file_archive_json_v1(m.content) ->> 'mimeType', ''), o.metadata ->> 'mimetype', '')::text,
         (o.metadata ->> 'size')::bigint
    from storage.objects o
    join lateral (
      select m2.id, m2.created_at, m2.sender_id, m2.content
        from public.messages m2
       where m2.deleted_at is null
         and position(o.name in m2.content) > 0
         and private.file_archive_json_v1(m2.content) ->> 'path' = o.name
         and private.file_archive_json_v1(m2.content) ->> 'type' = 'image'
       order by m2.created_at limit 1
    ) m on true
    left join public.profiles pr on pr.id = m.sender_id
   where o.bucket_id = 'chat-attachments' and coalesce((o.metadata ->> 'size')::bigint, 0) > 0
  union all
  select o.bucket_id::text, o.name::text, 'post'::text, ''::text, coalesce(pr.display_name, '')::text, o.created_at, ''::text,
         coalesce(o.metadata ->> 'mimetype', '')::text, (o.metadata ->> 'size')::bigint
    from storage.objects o
    left join public.profiles pr on pr.id::text = split_part(o.name, '/', 1)
   where o.bucket_id = 'post-images' and coalesce((o.metadata ->> 'size')::bigint, 0) > 0
     and (exists (select 1 from public.posts x where x.image_path = o.name or o.name = any(x.media_extra))
       or exists (select 1 from public.stories x where x.image_path = o.name or o.name = any(x.media_extra))
       or exists (select 1 from public.scheduled_posts x where x.image_path = o.name or o.name = any(x.media_extra))
       or exists (select 1 from public.scheduled_stories x where x.image_path = o.name or o.name = any(x.media_extra)))
  union all
  select o.bucket_id::text, o.name::text, 'avatar'::text, pr.id::text, coalesce(pr.display_name, '')::text, o.created_at, ''::text,
         coalesce(o.metadata ->> 'mimetype', '')::text, (o.metadata ->> 'size')::bigint
    from storage.objects o
    join public.profiles pr on position('/storage/v1/object/public/avatars/' || o.name in coalesce(pr.avatar_url, '')) > 0
                           and pr.avatar_url like 'https://kzrrnuzzvwijujhlbtln.supabase.co/%'
   where o.bucket_id = 'avatars' and coalesce((o.metadata ->> 'size')::bigint, 0) > 0
$$;

create or replace function private.media_archive_apply_v1(p_bucket text, p_path text, p_drive text)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare
  v_msgs int := 0; v_posts int := 0; v_sposts int := 0; v_stories int := 0; v_sstories int := 0; v_avatars int := 0; v_k int := 0;
  v_uid text := split_part(coalesce(p_path, ''), '/', 1);
  v_ext text := lower(regexp_replace(coalesce(p_path, ''), '^.*\.([A-Za-z0-9]{1,5})$', '\1'));
  v_new text;
begin
  if p_drive is null or p_drive !~ '^[A-Za-z0-9_-]{10,100}$' then raise exception 'bad drive id'; end if;
  if p_path is null or p_path = '' or p_path like '%..%' then raise exception 'bad path'; end if;
  if v_ext !~ '^[a-z0-9]{1,5}$' or v_ext = lower(p_path) then v_ext := 'jpg'; end if;
  v_new := v_uid || '/drive-' || p_drive || '.' || v_ext;

  if p_bucket = 'chat-attachments' then
    update public.messages m
       set content = ((private.file_archive_json_v1(m.content) - 'path')
                      || jsonb_build_object('url', 'https://lh3.googleusercontent.com/d/' || p_drive || '=w1280', 'drive', p_drive))::text
     where position(p_path in m.content) > 0
       and private.file_archive_json_v1(m.content) ->> 'path' = p_path
       and private.file_archive_json_v1(m.content) ->> 'type' = 'image';
    get diagnostics v_msgs = row_count;
  elsif p_bucket = 'post-images' then
    update public.posts set image_path = v_new where image_path = p_path;                get diagnostics v_posts = row_count;
    update public.posts set media_extra = array_replace(media_extra, p_path, v_new) where p_path = any(media_extra);   get diagnostics v_k = row_count; v_posts := v_posts + v_k;
    update public.scheduled_posts set image_path = v_new where image_path = p_path;      get diagnostics v_sposts = row_count;
    update public.scheduled_posts set media_extra = array_replace(media_extra, p_path, v_new) where p_path = any(media_extra);   get diagnostics v_k = row_count; v_sposts := v_sposts + v_k;
    update public.stories set image_path = v_new where image_path = p_path;              get diagnostics v_stories = row_count;
    update public.stories set media_extra = array_replace(media_extra, p_path, v_new) where p_path = any(media_extra);   get diagnostics v_k = row_count; v_stories := v_stories + v_k;
    update public.scheduled_stories set image_path = v_new where image_path = p_path;    get diagnostics v_sstories = row_count;
    update public.scheduled_stories set media_extra = array_replace(media_extra, p_path, v_new) where p_path = any(media_extra);   get diagnostics v_k = row_count; v_sstories := v_sstories + v_k;
  elsif p_bucket = 'avatars' then
    update public.profiles set avatar_url = 'https://lh3.googleusercontent.com/d/' || p_drive || '=s384'
     where position('/storage/v1/object/public/avatars/' || p_path in coalesce(avatar_url, '')) > 0
       and avatar_url like 'https://kzrrnuzzvwijujhlbtln.supabase.co/%';
    get diagnostics v_avatars = row_count;
  else
    raise exception 'bad bucket';
  end if;
  return jsonb_build_object('messages', v_msgs, 'posts', v_posts, 'scheduled_posts', v_sposts, 'stories', v_stories, 'scheduled_stories', v_sstories, 'avatars', v_avatars);
end $$;

-- ---------- 実行できる人 ----------
revoke all on function private.media_paths_ok_v1(uuid, text[], int) from public, anon, authenticated;
revoke all on function private.story_meta_clean_v1(jsonb) from public, anon, authenticated;
revoke all on function public.create_post_media(text, text[], text) from public, anon;
revoke all on function public.schedule_post_media(text, text[], text, timestamptz) from public, anon;
revoke all on function public.edit_my_post(uuid, text, text, text[]) from public, anon;
revoke all on function public.create_story_media(text, text[], text, jsonb) from public, anon;
revoke all on function public.schedule_story_media(text, text[], text, timestamptz, jsonb) from public, anon;
revoke all on function public.story_act(uuid, text, text) from public, anon;
revoke all on function public.story_summary(uuid[]) from public, anon;
revoke all on function public.story_owner_detail(uuid) from public, anon;
grant execute on function public.create_post_media(text, text[], text) to authenticated;
grant execute on function public.schedule_post_media(text, text[], text, timestamptz) to authenticated;
grant execute on function public.edit_my_post(uuid, text, text, text[]) to authenticated;
grant execute on function public.create_story_media(text, text[], text, jsonb) to authenticated;
grant execute on function public.schedule_story_media(text, text[], text, timestamptz, jsonb) to authenticated;
grant execute on function public.story_act(uuid, text, text) to authenticated;
grant execute on function public.story_summary(uuid[]) to authenticated;
grant execute on function public.story_owner_detail(uuid) to authenticated;
