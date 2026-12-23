-- Papirus: a pessoa apaga a própria conta, sozinha, pelo app.
-- Rode DEPOIS dos outros scripts, no SQL Editor do mesmo projeto, e clique em "Run". Pode rodar de novo.
-- Sem este script, o botão "Apagar a conta" não aparece: o app mostra o contato.
--
-- O que sai: o login, os universos na nuvem, os links e convites, o Codex ao vivo dos universos da conta, o perfil,
-- a estante (com o texto dos livros), amigos, comentários, reações, leituras, desafios criados e treinos.
-- As imagens saem antes, pelo app (o Supabase só deixa apagar arquivos pela API); se sobrar alguma, a função para.
-- O que fica: as denúncias que OUTRAS pessoas fizeram sobre a conta (só quem cuida do servidor vê).
-- Cada um só apaga a si mesmo: a função não recebe de quem é a conta, usa a de quem está entrando.

-- O servidor sabe apagar contas? (o app pergunta antes de mostrar o botão)
create or replace function public.papirus_can_delete_account() returns boolean
language sql stable set search_path = '' as $$ select true $$;

create or replace function public.papirus_delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  my_email text;
  left_images bigint := 0;
begin
  if me is null then
    raise exception 'entre na sua conta para apagar';
  end if;
  select lower(email) into my_email from auth.users where id = me;
  if to_regclass('storage.objects') is not null then
    select count(*) into left_images from storage.objects where bucket_id = 'papirus-imagens' and owner_id = me::text;
    if left_images > 0 then
      raise exception 'ainda há imagens da conta no servidor';
    end if;
  end if;

  -- O que não está preso ao login por chave (só some se for apagado aqui). Cada parte só se o script dela foi rodado.
  if to_regclass('public.papirus_codex') is not null then
    -- O Codex não tem dono, tem chave: ela mora no universo. Só apaga com a chave certa, como o app faz.
    delete from public.papirus_codex c
    using (
      select distinct g -> 'share' ->> 'id' as id, g -> 'share' ->> 'key' as key
      from public.papirus_universes u
      cross join lateral jsonb_array_elements(
        case when jsonb_typeof(u.data -> 'universe' -> 'groups') = 'array' then u.data -> 'universe' -> 'groups' else '[]'::jsonb end
      ) g
      where u.user_id = me and jsonb_typeof(g -> 'share') = 'object'
    ) s
    where c.id::text = s.id and c.key_hash = extensions.crypt(s.key, c.key_hash);
  end if;
  if to_regclass('public.papirus_members') is not null and my_email is not null then
    -- Convites que outras pessoas fizeram para este e-mail.
    delete from public.papirus_members where email = my_email;
  end if;
  if to_regclass('public.papirus_feedback') is not null then
    -- Comentários que a pessoa deixou para outros autores.
    delete from public.papirus_feedback where author_id = me;
  end if;

  -- O login. O resto cai junto ("on delete cascade" em cada tabela).
  delete from auth.users where id = me;
end
$$;

revoke all on function public.papirus_can_delete_account(), public.papirus_delete_account() from public, anon;
grant execute on function public.papirus_can_delete_account(), public.papirus_delete_account() to authenticated;

-- A conta ainda existe? O aparelho que ficou aberto segue com a chave por até uma hora depois de a conta ser apagada:
-- sem esta conferência, ele ainda poria imagens que ninguém mais conseguiria tirar.
create or replace function public.papirus_account_exists() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users where id = auth.uid())
$$;
revoke all on function public.papirus_account_exists() from public, anon;
grant execute on function public.papirus_account_exists() to authenticated;

-- A mesma regra de supabase/imagens.sql, para quem já tinha rodado aquele script antes.
do $do$ begin
  if to_regprocedure('public.papirus_image_usage()') is not null then
    drop policy if exists "papirus imagens: enviar" on storage.objects;
    create policy "papirus imagens: enviar" on storage.objects
      for insert to authenticated
      with check (
        bucket_id = 'papirus-imagens'
        and name ~ '^[0-9a-f]{32}$'
        and public.papirus_account_exists()
        and public.papirus_image_usage() < 100 * 1024 * 1024
      );
  end if;
end $do$;
