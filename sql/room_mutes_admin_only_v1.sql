-- 「このチャットの通知を止める」（room_mutes）を、管理者だけが新しく止められるようにする（2026-12-13）
--  ・見る／再開（削除）は 本人だけ（今まで止めていた人も、再開はできる）
--  ・止める（追加・更新）は 本人かつ 管理者だけ
--  ARE-dev・本番で 実行ずみ。もう一度 実行しても 同じ結果になります。
begin;
drop policy if exists room_mutes_own on public.room_mutes;
drop policy if exists room_mutes_sel on public.room_mutes;
drop policy if exists room_mutes_del on public.room_mutes;
drop policy if exists room_mutes_ins on public.room_mutes;
drop policy if exists room_mutes_upd on public.room_mutes;
create policy room_mutes_sel on public.room_mutes for select to authenticated using (user_id = (select auth.uid()));
create policy room_mutes_del on public.room_mutes for delete to authenticated using (user_id = (select auth.uid()));
create policy room_mutes_ins on public.room_mutes for insert to authenticated with check (user_id = (select auth.uid()) and public.is_current_user_admin());
create policy room_mutes_upd on public.room_mutes for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and public.is_current_user_admin());
commit;
