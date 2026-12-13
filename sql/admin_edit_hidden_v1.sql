-- 管理者が文章・投稿を編集しても「編集済み」を出さない（2026-12-14）
-- 仕組み：編集した人が管理者のときは、edited_at を前の値のまま変えない（BEFORE UPDATE）。
--   ・メッセージは edit_message、投稿は edit_my_post が edited_at を now() にする。その直後にここで元に戻す。
--   ・通知の判定は edited_at が変わったときだけ動くので、管理者の編集は今までどおり通知なし。
--   ・ストーリーズには edited_at が無く、編集済みは表示していないので、変更なし。
-- すでに管理者の編集で付いてしまった edited_at は、最後に空に戻す（他のトリガーは止めてから戻し、すぐ有効に戻す）。
begin;

create or replace function private.trg_admin_edit_hidden_v1()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
    if new.edited_at is distinct from old.edited_at and private.is_admin_user((select auth.uid())) then
        new.edited_at := old.edited_at;
    end if;
    return new;
end $$;
revoke all on function private.trg_admin_edit_hidden_v1() from public, anon, authenticated, service_role;

drop trigger if exists zz_admin_edit_hidden_v1 on public.messages;
create trigger zz_admin_edit_hidden_v1 before update on public.messages
  for each row execute function private.trg_admin_edit_hidden_v1();
drop trigger if exists zz_admin_edit_hidden_v1 on public.posts;
create trigger zz_admin_edit_hidden_v1 before update on public.posts
  for each row execute function private.trg_admin_edit_hidden_v1();

-- 既存分（管理者本人の送信・投稿だけ）
alter table public.messages disable trigger user;
update public.messages set edited_at = null where edited_at is not null and private.is_admin_user(sender_id);
alter table public.messages enable trigger user;
alter table public.posts disable trigger user;
update public.posts set edited_at = null where edited_at is not null and private.is_admin_user(author_id);
alter table public.posts enable trigger user;

commit;
