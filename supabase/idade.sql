-- Papirus: quem respondeu ter menos de 16 anos some da Comunidade para os outros. Nada é apagado.
-- Rode DEPOIS de supabase/social.sql, supabase/comunidade.sql e supabase/treinos.sql, no SQL Editor do mesmo
-- projeto, e clique em "Run". Pode rodar de novo (e rode de novo se um daqueles três for rodado pela primeira vez depois).
--
-- A resposta fica na conta ("pode", ou "nao:" e o dia em que se perguntou; nunca a data de nascimento).
-- Enquanto for "nao:", ninguém além da própria pessoa vê: o perfil, os livros da estante (com texto, comentários e
-- reações), as novidades, os mundos abertos a AU, os pedidos de AU, os desafios que ela criou (quem já participa
-- continua vendo o desafio), a linha dela nos desafios e no placar, e os comentários, reações e "quero ler" que ela
-- deixou nos livros dos outros. Também não chega a ela pedido de amizade, de AU nem seguidor novo.
-- Quando a resposta virar "pode", tudo volta como estava, na hora. Quem ainda não respondeu continua aparecendo.
-- Não muda: a conta, a nuvem, o link de leitura e os convites, que são para qualquer idade.
--
-- Para desfazer: apague as regras "menor de 16 não aparece" e "menor de 16 não recebe pedido", o gatilho
-- "menor de 16 não comenta nem recebe" e a função papirus_esconde_menores.

-- Fora do "public" de propósito: assim ninguém consegue perguntar ao servidor se uma pessoa tem menos de 16.
create schema if not exists papirus_interno;
revoke all on schema papirus_interno from public, anon, authenticated;

create or replace function papirus_interno.menor_de_16(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users a where a.id = u and a.raw_user_meta_data ->> 'comunidade' like 'nao:%')
$$;
revoke all on function papirus_interno.menor_de_16(uuid) from public;
-- As regras abaixo rodam em nome de quem está lendo, com ou sem conta.
grant execute on function papirus_interno.menor_de_16(uuid) to anon, authenticated;

-- "as restrictive": vale junto com as regras que já existem, sem trocar nenhuma.
drop policy if exists "menor de 16 não aparece" on public.papirus_profiles;
create policy "menor de 16 não aparece" on public.papirus_profiles as restrictive for select to anon, authenticated
  using (user_id = auth.uid() or not papirus_interno.menor_de_16(user_id));

-- O texto do livro, os comentários e as reações dele seguem a estante (papirus_book_visible).
drop policy if exists "menor de 16 não aparece" on public.papirus_shelf;
create policy "menor de 16 não aparece" on public.papirus_shelf as restrictive for select to anon, authenticated
  using (owner = auth.uid() or not papirus_interno.menor_de_16(owner));

drop policy if exists "menor de 16 não aparece" on public.papirus_shelf_comments;
create policy "menor de 16 não aparece" on public.papirus_shelf_comments as restrictive for select to anon, authenticated
  using (author = auth.uid() or not papirus_interno.menor_de_16(author));

drop policy if exists "menor de 16 não aparece" on public.papirus_activity;
create policy "menor de 16 não aparece" on public.papirus_activity as restrictive for select to authenticated
  using (actor = auth.uid() or not papirus_interno.menor_de_16(actor));

drop policy if exists "menor de 16 não aparece" on public.papirus_challenges;
create policy "menor de 16 não aparece" on public.papirus_challenges as restrictive for select to authenticated
  using (owner = auth.uid() or public.papirus_in_challenge(id, auth.uid()) or not papirus_interno.menor_de_16(owner));

-- A linha dela nos desafios, e o que ela marcou nos livros dos outros.
do $do$
declare t text;
begin
  foreach t in array array['papirus_challenge_members', 'papirus_challenge_days', 'papirus_shelf_reactions', 'papirus_chapter_reactions'] loop
    execute format('drop policy if exists "menor de 16 não aparece" on public.%I', t);
    execute format('create policy "menor de 16 não aparece" on public.%I as restrictive for select to anon, authenticated using (user_id = auth.uid() or not papirus_interno.menor_de_16(user_id))', t);
  end loop;
end $do$;

-- Quem estava com o perfil aberto não consegue mais pedir nada.
drop policy if exists "menor de 16 não recebe pedido" on public.papirus_friendships;
create policy "menor de 16 não recebe pedido" on public.papirus_friendships as restrictive for insert to authenticated
  with check (not papirus_interno.menor_de_16(addressee));

-- Só se supabase/comunidade.sql já foi rodado.
do $do$ begin
  if to_regclass('public.papirus_open_worlds') is not null then
    drop policy if exists "menor de 16 não aparece" on public.papirus_open_worlds;
    create policy "menor de 16 não aparece" on public.papirus_open_worlds as restrictive for select to authenticated
      using (owner = auth.uid() or not papirus_interno.menor_de_16(owner));
  end if;
  if to_regclass('public.papirus_au_requests') is not null then
    -- O pedido mostra o e-mail de quem pediu.
    drop policy if exists "menor de 16 não aparece" on public.papirus_au_requests;
    create policy "menor de 16 não aparece" on public.papirus_au_requests as restrictive for select to authenticated
      using (requester = auth.uid() or not papirus_interno.menor_de_16(requester));
    drop policy if exists "menor de 16 não recebe pedido" on public.papirus_au_requests;
    create policy "menor de 16 não recebe pedido" on public.papirus_au_requests as restrictive for insert to authenticated
      with check (not papirus_interno.menor_de_16(owner));
  end if;
  if to_regclass('public.papirus_follows') is not null then
    drop policy if exists "menor de 16 não recebe pedido" on public.papirus_follows;
    create policy "menor de 16 não recebe pedido" on public.papirus_follows as restrictive for insert to authenticated
      with check (not papirus_interno.menor_de_16(followee));
  end if;
end $do$;

-- Comentar um trecho pela estante passa por uma função que não olha as regras acima: o gatilho segura.
-- (Pelo link de leitura ou por convite, continua: é para qualquer idade.)
create or replace function papirus_interno.comentario_da_estante() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.via = 'estante' and new.author_id is distinct from new.owner_id 
    and (papirus_interno.menor_de_16(new.owner_id) or papirus_interno.menor_de_16(new.author_id)) then
    raise exception 'sem permissão para comentar';
  end if;
  return new;
end
$$;
do $do$ begin
  if to_regclass('public.papirus_feedback') is not null then
    drop policy if exists "menor de 16 não aparece" on public.papirus_feedback;
    create policy "menor de 16 não aparece" on public.papirus_feedback as restrictive for select to authenticated
      using (via <> 'estante' or author_id is null or author_id = auth.uid() or not papirus_interno.menor_de_16(author_id));
    drop trigger if exists "menor de 16 não comenta nem recebe" on public.papirus_feedback;
    create trigger "menor de 16 não comenta nem recebe" before insert on public.papirus_feedback
      for each row execute function papirus_interno.comentario_da_estante();
  end if;
end $do$;

-- O placar também é uma função. É a mesma de supabase/treinos.sql (um teste confere que são iguais), aqui para quem
-- já tinha rodado aquele script antes.
do $do$ begin
  if to_regprocedure('public.papirus_placar_treinos(text, date)') is not null then
create or replace function public.papirus_placar_treinos(escopo text, desde date)
returns table (posicao integer, user_id uuid, handle text, name text, pontos integer, dias integer, treinos integer, palavras integer)
language sql stable security definer set search_path = '' as $$
  with por_dia as (
    select t.user_id, t.day,
      least(60, sum(case when t.minutes > 0 then t.minutes else t.seconds / 60 end))::int as pontos,
      sum(t.words)::int as palavras,
      count(*)::int as n
    from public.papirus_treinos t
    where t.ranked and t.day >= desde
    group by t.user_id, t.day
  ),
  soma as (
    select d.user_id, sum(d.pontos)::int as pontos, count(*)::int as dias, sum(d.n)::int as treinos, sum(d.palavras)::int as palavras
    from por_dia d
    group by d.user_id
  ),
  visiveis as (
    select s.user_id, s.pontos, s.dias, s.treinos, s.palavras, p.handle, p.name
    from soma s
    join public.papirus_profiles p on p.user_id = s.user_id
    where s.user_id = auth.uid()
      or (
        ((escopo = 'amigos' and p.placar in ('amigos', 'todos') and public.papirus_are_friends(s.user_id, auth.uid())) or (escopo = 'todos' and p.placar = 'todos'))
        -- Quem respondeu ter menos de 16 não aparece para os outros (ver idade.sql, que repete esta função).
        and not exists (select 1 from auth.users a where a.id = s.user_id and a.raw_user_meta_data ->> 'comunidade' like 'nao:%')
      )
  ),
  ordem as (
    select (rank() over (order by v.pontos desc, v.dias desc))::int as posicao, v.*
    from visiveis v
  )
  select o.posicao, o.user_id, o.handle, o.name, o.pontos, o.dias, o.treinos, o.palavras
  from ordem o
  where auth.uid() is not null and (o.posicao <= 100 or o.user_id = auth.uid())
  order by o.posicao, o.palavras desc
$$;
  end if;
end $do$;

-- O servidor esconde? O app pergunta antes de prometer isso na tela. Fica por último: só existe se tudo acima deu certo.
create or replace function public.papirus_esconde_menores() returns boolean
language sql stable set search_path = '' as $$ select true $$;
revoke all on function public.papirus_esconde_menores() from public;
grant execute on function public.papirus_esconde_menores() to anon, authenticated;
