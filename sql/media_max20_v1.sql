-- 投稿・ストーリーの写真・動画を、1つにつき 10個 → 20個 までにする（サーバー側の上限）。
-- 「media_paths_ok_v1(..., 10)」と「v_n > 10」を使っている関数を、20 に書きかえる。何度流しても同じ結果になる。
-- sched_edit_media_v1.sql のあとに流す（予約の編集の関数も 20 になる）。
do $$
declare r record; def text;
begin
  for r in
    select p.oid from pg_proc p
     where p.pronamespace in ('public'::regnamespace)
       and p.prokind = 'f'
       and (pg_get_functiondef(p.oid) ~ 'media_paths_ok_v1\(v_me, v_paths, 10\)' or pg_get_functiondef(p.oid) ~ 'v_n > 10')
  loop
    def := pg_get_functiondef(r.oid);
    def := replace(def, 'media_paths_ok_v1(v_me, v_paths, 10)', 'media_paths_ok_v1(v_me, v_paths, 20)');
    def := replace(def, 'v_n > 10', 'v_n > 20');
    execute def;
  end loop;
end $$;
