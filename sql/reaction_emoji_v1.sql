-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- リアクションの絵文字：画面（chat-posts.js の POST_REACTIONS_ALL・106種）と、サーバーで許す絵文字をそろえる（2026-12-05）
-- ・これまで：チャットは 8種、投稿は 6種 しか許しておらず、ピッカーの ほかの絵文字を 押すと invalid_emoji で失敗していた。
-- ・画面の一覧を変えたら、このリストも同じに直すこと（tools/check-reaction-emoji.js が ずれを見つける）。
create or replace function public.toggle_reaction(p_message_id uuid, p_emoji text)
 returns boolean
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_me uuid := (select auth.uid()); v_room uuid; v_deleted timestamptz;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if p_emoji is null or p_emoji not in ('👍','👎','👏','🙌','👐','🤲','🙏','✍️','💪','🤝','👋','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💖','💗','💘','💝','💕','💞','💓','💔','😀','😄','😁','😆','😅','😂','🤣','☺️','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤔','🤨','😐','😑','😶','🙄','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤭','🤫','🤥','😴','🤤','😪','🎉','🎊','✨','🎈','🎁','🥳','🔥','💯','😮','😲','😯','😎','👀') then raise exception 'invalid_emoji'; end if;
  select m.room_id, m.deleted_at into v_room, v_deleted from public.messages m where m.id = p_message_id;
  if v_room is null or v_deleted is not null then raise exception 'not_allowed'; end if;
  if not exists (select 1 from public.chat_room_members x where x.room_id = v_room and x.user_id = v_me) then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.chat_rooms r where r.id = v_room and r.suspended_at is not null) then raise exception 'room_suspended'; end if;
  if exists (select 1 from public.message_reactions r where r.message_id = p_message_id and r.user_id = v_me and r.emoji = p_emoji) then
    delete from public.message_reactions r where r.message_id = p_message_id and r.user_id = v_me and r.emoji = p_emoji;
    return false;
  end if;
  insert into public.message_reactions (message_id, room_id, user_id, emoji) values (p_message_id, v_room, v_me, p_emoji);
  return true;
end $function$;

alter table public.post_reactions drop constraint if exists post_reactions_reaction_check;
alter table public.post_reactions add constraint post_reactions_reaction_check check (reaction = any (array['👍','👎','👏','🙌','👐','🤲','🙏','✍️','💪','🤝','👋','❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💖','💗','💘','💝','💕','💞','💓','💔','😀','😄','😁','😆','😅','😂','🤣','☺️','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤔','🤨','😐','😑','😶','🙄','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬','😳','🥵','🥶','😱','😨','😰','😥','😓','🤗','🤭','🤫','🤥','😴','🤤','😪','🎉','🎊','✨','🎈','🎁','🥳','🔥','💯','😮','😲','😯','😎','👀']::text[]));
