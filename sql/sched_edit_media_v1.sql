-- 予約中の投稿・ストーリーの編集で、写真・動画（最大20個）の追加／削除／並べかえをできるようにする。
-- ・update_scheduled_post / update_scheduled_story に p_paths（省略可）を足す。省略（null）なら今までどおり、写真・動画は変えない。
-- ・返り値：保存先から消してよいパス（外したもの）の配列。画面側が Storage から消す。
-- ・古い画面（引数 4 つ）から呼んでも、そのまま動く。
-- ・dev / 本番どちらにも同じものを流す。

drop function if exists public.update_scheduled_post(uuid, text, text, timestamptz);
drop function if exists public.update_scheduled_story(uuid, text, text, timestamptz);

create or replace function public.update_scheduled_post(p_id uuid, p_body text, p_visibility text, p_send_at timestamptz, p_paths text[] default null)
returns text[] language plpgsql security definer set search_path to '' as $$
declare
  v_me uuid := (select auth.uid());
  v_body text := trim(coalesce(p_body, ''));
  v_vis text := coalesce(p_visibility, 'public');
  r record; v_old text[]; v_new text[]; v_n int; v_removed text[]; x text;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  select * into r from public.scheduled_posts
   where id = p_id and author_id = v_me and status in ('pending','failed') for update;
  if not found then raise exception 'not_found'; end if;
  v_old := array_remove(array[r.image_path] || r.media_extra, null);
  v_new := coalesce(p_paths, v_old);
  v_n := coalesce(array_length(v_new, 1), 0);
  if v_n > 20 then raise exception 'too_many_media'; end if;
  foreach x in array v_new loop
    if not (x = any(v_old)) and not private.media_paths_ok_v1(v_me, array[x], 1) then raise exception 'invalid_image_path'; end if;
  end loop;
  if char_length(v_body) > 500 then raise exception 'post_too_long'; end if;
  if v_body = '' and v_n = 0 then raise exception 'post_empty'; end if;
  if v_vis not in ('public','followers','private') then raise exception 'invalid_visibility'; end if;
  if p_send_at is null or p_send_at < now() + interval '30 seconds' or p_send_at > now() + interval '30 days' then
    raise exception 'send_at_out_of_range';
  end if;
  v_removed := coalesce(array(select o from unnest(v_old) o where not (o = any(v_new))), '{}'::text[]);
  update public.scheduled_posts
     set body = v_body, visibility = v_vis, send_at = p_send_at, status = 'pending', error = null,
         image_path = case when v_n >= 1 then v_new[1] end,
         media_extra = case when v_n >= 2 then v_new[2:v_n] else '{}'::text[] end
   where id = p_id and author_id = v_me;
  return v_removed;
end $$;

create or replace function public.update_scheduled_story(p_id uuid, p_body text, p_bg text, p_send_at timestamptz, p_paths text[] default null)
returns text[] language plpgsql security definer set search_path to '' as $$
declare
  v_me uuid := (select auth.uid());
  v_body text := nullif(trim(coalesce(p_body, '')), '');
  r record; v_old text[]; v_new text[]; v_n int; v_removed text[]; x text;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  select * into r from public.scheduled_stories
   where id = p_id and user_id = v_me and status in ('pending','failed') for update;
  if not found then raise exception 'not_found'; end if;
  v_old := array_remove(array[r.image_path] || r.media_extra, null);
  v_new := coalesce(p_paths, v_old);
  v_n := coalesce(array_length(v_new, 1), 0);
  if v_n > 20 then raise exception 'too_many_media'; end if;
  foreach x in array v_new loop
    if not (x = any(v_old)) and not private.media_paths_ok_v1(v_me, array[x], 1) then raise exception 'invalid_image_path'; end if;
  end loop;
  if v_body is null and v_n = 0 and r.meta is null then raise exception 'story_empty'; end if;
  if v_body is not null and char_length(v_body) > 200 then raise exception 'story_too_long'; end if;
  if coalesce(p_bg, 'blue') not in ('blue','pink','green','orange','purple') then raise exception 'invalid_bg'; end if;
  if p_send_at is null or p_send_at < now() + interval '30 seconds' or p_send_at > now() + interval '30 days' then
    raise exception 'send_at_out_of_range';
  end if;
  v_removed := coalesce(array(select o from unnest(v_old) o where not (o = any(v_new))), '{}'::text[]);
  update public.scheduled_stories
     set body = v_body, bg = coalesce(p_bg, 'blue'), send_at = p_send_at, status = 'pending', error = null,
         image_path = case when v_n >= 1 then v_new[1] end,
         media_extra = case when v_n >= 2 then v_new[2:v_n] else '{}'::text[] end
   where id = p_id and user_id = v_me;
  return v_removed;
end $$;

revoke all on function public.update_scheduled_post(uuid, text, text, timestamptz, text[]) from public, anon;
revoke all on function public.update_scheduled_story(uuid, text, text, timestamptz, text[]) from public, anon;
grant execute on function public.update_scheduled_post(uuid, text, text, timestamptz, text[]) to authenticated;
grant execute on function public.update_scheduled_story(uuid, text, text, timestamptz, text[]) to authenticated;
