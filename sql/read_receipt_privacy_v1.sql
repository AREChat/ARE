-- 既読の時刻（chat_room_members.last_read_at）を、ほかの参加者から読めないようにする（2026-12-14）
--  今まで：同じチャットの参加者なら、表を直接読む／変更通知を受けることで、ほかの人の last_read_at が見えた。
--          → 画面には出ないが、道具を使えば「管理者がいつ読んだか」「既読をオフにした人がいつ読んだか」が分かった。
--  これから：
--   ・chat_room_members の行は、本人の行だけ読める（変更通知も本人の行だけ届く）。
--   ・チャット一覧に要る「同じ部屋のメンバーのだれか」（room_id と user_id だけ）は、関数 get_room_member_ids で渡す。
--   ・相手の既読は、今までどおり get_room_reads だけで渡す（管理者には常に、一般ユーザーには「相手が既読オン かつ 相手が管理者でない」ときだけ）。
--  実行の順番：画面（chat.bundle.js）を先に公開してから、この SQL を流す。
--    古い画面のままこの SQL を流すと、チャット一覧で相手が見つからず、一覧が空や「削除ずみユーザー」になる。
--  ARE-dev → 本番 の順で実行。もう一度 実行しても 同じ結果になります。（まだ どちらにも 実行していません）
begin;

create or replace function public.get_room_member_ids(p_room_ids uuid[])
returns table(room_id uuid, user_id uuid)
language sql
stable
security definer
set search_path to ''
as $$
  select m.room_id, m.user_id
    from public.chat_room_members m
   where m.room_id = any (p_room_ids[1:1000])          -- 一度に 1000 部屋まで
     and exists (select 1 from public.chat_room_members me
                  where me.room_id = m.room_id and me.user_id = (select auth.uid()));
$$;
revoke all on function public.get_room_member_ids(uuid[]) from public, anon;
grant execute on function public.get_room_member_ids(uuid[]) to authenticated;

drop policy if exists "Members can view room members" on public.chat_room_members;
drop policy if exists chat_room_members_own_select on public.chat_room_members;
create policy chat_room_members_own_select on public.chat_room_members
  for select to authenticated using (user_id = (select auth.uid()));

commit;

-- 確かめ方（読み取りだけ）：
--  select policyname, qual from pg_policies where schemaname='public' and tablename='chat_room_members';
--   → chat_room_members_own_select / (user_id = ( SELECT auth.uid() AS uid)) の1行だけ
-- もとに戻すとき：
--  begin;
--  drop policy if exists chat_room_members_own_select on public.chat_room_members;
--  create policy "Members can view room members" on public.chat_room_members for select to authenticated using (public.is_room_member(room_id));
--  commit;
