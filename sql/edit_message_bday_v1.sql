-- ⚠ 消さないでください（DO NOT DELETE）
-- このファイルは GitHub から削除・移動・名前変更をしないでください。
-- 理由：Supabase に実行した SQL の記録（正本）です。データベースを作りなおす・確認するときに必要です。
-- 消してしまったときは、git の履歴から戻せます（git log --diff-filter=D -- <このファイルのパス>）。
-- 実行方法: Supabase の SQL Editor に全文を貼って Run（または apply_migration）。
-- ============================================================
-- edit_message：自分が送った「誕生日カード」(type:"bday") も 直せるようにする（2026-12-19）
--   これまで：テキスト(type:text)だけ編集できた（それ以外は only_text_editable）。
--   こんど　：誕生日カードも、名前(1〜30文字)・月(1〜12)・日(1〜31)・生まれた年(0 または 1900〜今年) を直せる。
--   ・保存する中身は サーバー側で {type,name,m,d,y} だけに つくりなおす（よけいな項目は入れさせない）
--   ・自分のメッセージだけ／削除ずみ・停止中のルームは 今までどおり できない
--   ・テキストの編集は 今までと まったく同じ
-- ============================================================
create or replace function public.edit_message(p_message_id uuid, p_content text)
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_me uuid := (select auth.uid()); v_msg public.messages; v_new text := trim(coalesce(p_content, '')); v_type text;
  j jsonb; v_name text; v_m int; v_d int; v_y int;
begin
  if v_me is null then raise exception 'authentication_required'; end if;
  if char_length(v_new) not between 1 and 12000 then raise exception 'message_length_invalid'; end if;
  select * into v_msg from public.messages where id = p_message_id for update;
  if not found or v_msg.sender_id <> v_me or v_msg.deleted_at is not null then raise exception 'not_allowed'; end if;
  if exists (select 1 from public.chat_rooms r where r.id = v_msg.room_id and r.suspended_at is not null) then raise exception 'room_suspended'; end if;
  begin v_type := (v_msg.content::jsonb)->>'type'; exception when others then v_type := 'text'; end;
  if coalesce(v_type, 'text') = 'bday' then
    begin j := v_new::jsonb; exception when others then raise exception 'message_length_invalid'; end;
    if jsonb_typeof(j) <> 'object' or coalesce(j->>'type', '') <> 'bday' then raise exception 'only_text_editable'; end if;
    v_name := trim(coalesce(j->>'name', ''));
    begin v_m := (j->>'m')::int; v_d := (j->>'d')::int; v_y := coalesce((j->>'y')::int, 0);
    exception when others then raise exception 'message_length_invalid'; end;
    if char_length(v_name) not between 1 and 30 or v_m not between 1 and 12 or v_d not between 1 and 31
       or (v_y <> 0 and v_y not between 1900 and extract(year from now())::int) then raise exception 'message_length_invalid'; end if;
    v_new := jsonb_build_object('type', 'bday', 'name', v_name, 'm', v_m, 'd', v_d, 'y', v_y)::text;
  elsif coalesce(v_type, 'text') <> 'text' then
    raise exception 'only_text_editable';
  end if;
  update public.messages set content = v_new, edited_at = now() where id = p_message_id;
end $function$;
