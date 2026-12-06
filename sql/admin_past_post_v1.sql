-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 管理者だけが「過去の日付」で投稿できる（予約投稿・いますぐ投稿は、これまでどおり create_post_media / schedule_post_media）
-- 管理者かどうかは、サーバー側（private.current_is_admin）で必ず確かめる。画面のボタンは、そのうえの 見た目だけ。
create or replace function public.admin_create_post_at(p_body text, p_paths text[], p_visibility text, p_created_at timestamptz)
returns uuid language plpgsql security definer set search_path to '' as $$
declare v_me uuid := (select auth.uid()); v_body text := trim(coalesce(p_body, '')); v_vis text := coalesce(p_visibility, 'public');
        v_paths text[] := coalesce(p_paths, '{}'::text[]); v_n int := coalesce(array_length(p_paths, 1), 0); v_id uuid;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if not private.current_is_admin() then raise exception 'admin_only'; end if;
  if char_length(v_body) > 500 then raise exception 'post_too_long'; end if;
  if v_body = '' and v_n = 0 then raise exception 'post_empty'; end if;
  if v_vis not in ('public','followers','private') then raise exception 'invalid_visibility'; end if;
  if not private.media_paths_ok_v1(v_me, v_paths, 10) then raise exception 'invalid_image_path'; end if;
  if p_created_at is null or p_created_at >= now() or p_created_at < timestamptz '2020-01-01' then raise exception 'past_date_out_of_range'; end if;
  insert into public.posts (author_id, body, image_path, media_extra, visibility, created_at)
  values (v_me, v_body, case when v_n >= 1 then v_paths[1] end, case when v_n >= 2 then v_paths[2:v_n] else '{}'::text[] end, v_vis, p_created_at) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.admin_create_post_at(text, text[], text, timestamptz) from public, anon;
grant execute on function public.admin_create_post_at(text, text[], text, timestamptz) to authenticated;
