-- Analytics 2: estrutura do banco, sem dados.
-- Acesso: nada é liberado sem login. O papel fica em crm_usuarios.role:
--   admin             tudo
--   gestor_comercial  operação (produtos, vendas, estoque, tarefas...), sem financeiro
--   atendente ou sem cadastro: nada
-- Notas e assistente são de cada usuário.

-- Nada novo nasce aberto para quem não fez login
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- ===== Usuários e papéis =====
create table public.crm_usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text,
  email text,
  role text not null default 'atendente' check (role in ('admin','gestor_comercial','atendente')),
  criado_em timestamptz default now(),
  ativo boolean not null default true,
  desativado_em timestamptz,
  desativado_por uuid
);

create function public.crm_papel() returns text
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select role from public.crm_usuarios where id = auth.uid() and ativo
$$;
create function public.is_admin() returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(public.crm_papel() = 'admin', false)
$$;
create function public._crm_eh_gestao() returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce(public.crm_papel() in ('admin','gestor_comercial'), false)
$$;

-- Ninguém muda o próprio papel, e o sistema nunca fica sem administrador
create function public.crm_usuarios_guard() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_claims text := nullif(current_setting('request.jwt.claims', true), '');
  v_painel boolean;
  v_perde_admin boolean;
begin
  -- painel do Supabase (sem login do app) ou chave de serviço
  v_painel := v_claims is null or coalesce(v_claims::jsonb->>'role', '') = 'service_role';
  if not v_painel then
    if not public.is_admin() then raise exception 'sem_permissao'; end if;
    if tg_op = 'UPDATE' and new.id = auth.uid() and (new.role is distinct from old.role or new.ativo is distinct from old.ativo) then
      raise exception 'Voce nao pode alterar o proprio perfil';
    end if;
  end if;
  if tg_op in ('UPDATE','DELETE') and old.role = 'admin' and old.ativo then
    v_perde_admin := tg_op = 'DELETE';
    if tg_op = 'UPDATE' then v_perde_admin := new.role <> 'admin' or not new.ativo; end if;
    if v_perde_admin then
      perform pg_advisory_xact_lock(792025001);
      if (select count(*) from public.crm_usuarios where role = 'admin' and ativo) <= 1 then
        raise exception 'O sistema precisa de pelo menos um administrador ativo';
      end if;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger trg_crm_usuarios_guard before insert or update or delete on public.crm_usuarios
  for each row execute function public.crm_usuarios_guard();

-- ===== Tabelas do sistema: id + dados (jsonb) =====
do $$
declare t text;
begin
  -- id numérico
  foreach t in array array['config','lojas','produtos','metricas','vendas','playbooks','validacoes','prospeccoes','checklists',
                           'fin_contas','fin_caixas','fin_movs','fin_compras','fin_obrigacoes','plano_mensal','caixa_anotacoes','mapa_fontes'] loop
    execute format('create table public.%I (id bigint primary key, dados jsonb not null default ''{}''::jsonb, atualizado_em timestamptz not null default now())', t);
  end loop;
  -- id em texto
  foreach t in array array['estoque','metas_lojas','objetivos_lojas','acoes_lojas','acoes_check','tarefas','membros_equipe',
                           'projetos','proj_estrategias','proj_simulacoes','fornecedores','forn_compras','agenda_eventos',
                           'contas_mes','fin_entradas_prog','fin_cartoes','fin_parcelas','fin_cc_metas','fin_debitos_reserva',
                           'fin_emprestimos','fin_subcats_custom','emp_config','proximas_compras'] loop
    execute format('create table public.%I (id text primary key, dados jsonb not null default ''{}''::jsonb, atualizado_em timestamptz not null default now())', t);
  end loop;
  -- quem gravou por último (o aplicativo envia o usuário nestas tabelas)
  foreach t in array array['checklists','emp_config','mapa_fontes','acoes_lojas','acoes_check','prospeccoes','plano_mensal',
                           'proximas_compras','caixa_anotacoes','fin_cartoes','fin_parcelas','fin_cc_metas','fin_subcats_custom'] loop
    execute format('alter table public.%I add column user_id uuid default auth.uid() references auth.users(id) on delete set null', t);
  end loop;
  -- particulares: cada usuário tem os seus
  foreach t in array array['notas','assistente_conversas'] loop
    execute format('create table public.%I (id bigint not null, user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, dados jsonb, atualizado_em timestamptz not null default now(), primary key (id, user_id))', t);
  end loop;
  foreach t in array array['notas_pastas','assistente_config'] loop
    execute format('create table public.%I (id text not null, user_id uuid not null default auth.uid() references auth.users(id) on delete cascade, dados jsonb, atualizado_em timestamptz not null default now(), primary key (id, user_id))', t);
  end loop;
end $$;
create index on public.vendas (atualizado_em);
create index on public.fin_movs (atualizado_em);
create index on public.vendas ((dados->>'_crmContatoId'));

-- ===== Lojas, cidades e clientes =====
create table public.crm_cidades (
  id bigint generated by default as identity primary key,
  nome text not null unique,
  uf text not null default '',
  cor text not null default '#64748b' check (cor ~ '^#[0-9a-fA-F]{6}$'),
  apelidos text[] not null default '{}',
  negocios text[] not null default '{}',
  ativa boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create table public.loja_cidades (
  loja_id bigint not null references public.lojas(id) on delete cascade,
  cidade_id bigint not null references public.crm_cidades(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (loja_id, cidade_id)
);
create index on public.loja_cidades (cidade_id);
create table public.crm_negocio_loja (
  negocio text primary key,
  loja_id bigint references public.lojas(id) on delete set null,
  atualizado_em timestamptz not null default now()
);
create index on public.crm_negocio_loja (loja_id);
create table public.crm_contatos (
  id bigint primary key,
  nome text not null,
  telefone text, cidade text, negocio text, origem text, observacoes text, loja_origem text,
  arquivado boolean not null default false,
  criado_em timestamptz default now()
);

-- ===== Estoque por variação =====
create table public.crm_cat_config (
  chave text primary key,
  valor jsonb not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid()
);
insert into public.crm_cat_config (chave, valor) values ('estoque_unificado', 'true');
create table public.crm_cat_variacoes (
  id bigint generated by default as identity primary key,
  produto_rowid text not null,
  modelo text, cor_nome text,
  cor_hex text check (cor_hex is null or cor_hex ~ '^#[0-9a-fA-F]{6}$'),
  preco numeric(12,2) check (preco is null or preco >= 0),
  sku text,
  ativo boolean not null default true,
  ordem integer not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.crm_cat_variacoes (produto_rowid);
create table public.crm_cat_estoque (
  variacao_id bigint primary key references public.crm_cat_variacoes(id) on delete cascade,
  cidade_id bigint references public.crm_cidades(id) on delete restrict,
  loja_id bigint,
  quantidade integer not null default 0 check (quantidade >= 0),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid
);
create index on public.crm_cat_estoque (cidade_id);
create table public.crm_cat_movimentos (
  id bigint generated by default as identity primary key,
  variacao_id bigint not null,
  cidade_id bigint, loja_id bigint,
  delta integer not null,
  saldo_apos integer not null,
  motivo text not null check (motivo in ('entrada','ajuste','venda','venda_analytics','devolucao','migracao','saida','estorno')),
  obs text, venda_ref text,
  usuario uuid default auth.uid(),
  quando timestamptz not null default now()
);
create index on public.crm_cat_movimentos (variacao_id, quando desc);

-- ===== Comissões e registros =====
create table public.crm_comissoes (
  id bigint generated by default as identity primary key,
  venda_id bigint not null unique,
  vendedor_user_id uuid not null references public.crm_usuarios(id),
  contato_id bigint, cliente_nome text, loja text, produto_nome text,
  quantidade integer not null default 1,
  valor_venda numeric(12,2) not null default 0,
  comissao_unit numeric(12,2) not null default 0,
  comissao_total numeric(12,2) not null default 0,
  data_venda date not null default current_date,
  status text not null default 'a_pagar' check (status in ('a_pagar','paga','cancelada')),
  paga_em timestamptz, paga_por uuid, obs text,
  criado_por uuid default auth.uid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.crm_comissoes (vendedor_user_id);
create table public.lojas_log (
  id bigint generated by default as identity primary key,
  loja_id bigint, acao text not null, detalhe jsonb,
  user_id uuid default auth.uid(), em timestamptz not null default now()
);
create table public.audit_exclusoes (
  id bigint generated by default as identity primary key,
  tabela text not null, registro_id text, dados jsonb,
  user_id uuid default auth.uid(), papel text, em timestamptz not null default now()
);

create function public._audit_exclusao() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  insert into public.audit_exclusoes(tabela, registro_id, dados, papel)
  values (tg_table_name, old.id::text, to_jsonb(old), coalesce(public.crm_papel(), current_user));
  return old;
end $$;
create trigger trg_audit_exclusao after delete on public.vendas for each row execute function public._audit_exclusao();
create trigger trg_audit_exclusao after delete on public.fin_movs for each row execute function public._audit_exclusao();
create trigger trg_audit_exclusao after delete on public.fin_caixas for each row execute function public._audit_exclusao();
create trigger trg_audit_exclusao after delete on public.fin_obrigacoes for each row execute function public._audit_exclusao();

-- Cidades do Cadastro (config.cidades) alimentam a lista usada nas lojas
create function public._config_cidades() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v text[];
begin
  if jsonb_typeof(new.dados->'cidades') <> 'array' then return null; end if;
  select coalesce(array_agg(btrim(x)), '{}') into v from jsonb_array_elements_text(new.dados->'cidades') x where btrim(x) <> '';
  insert into public.crm_cidades (nome, ordem)
    select distinct on (n) n, o::int from unnest(v) with ordinality u(n, o) order by n, o
    on conflict (nome) do update set ativa = true, ordem = excluded.ordem, atualizado_em = now();
  update public.crm_cidades set ativa = false, atualizado_em = now() where ativa and not (nome = any(v));
  return null;
end $$;
create trigger trg_config_cidades after insert or update on public.config
  for each row execute function public._config_cidades();

-- ===== Funções de estoque =====
create function public._est_norm(t text) returns text
language sql immutable set search_path to 'public', 'pg_temp' as $$
  select lower(translate(btrim(coalesce(t,'')),
    'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç',
    'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc'))
$$;
create function public._est_ativo(p_prod text) returns boolean
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select coalesce((select valor = 'true'::jsonb from public.crm_cat_config where chave = 'estoque_unificado'), false)
$$;
create function public._est_loja_id(p_prod text) returns bigint
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select l.id from public.produtos p join public.lojas l
      on l.id::text = p.dados->>'loja'
      or (public._est_norm(l.dados->>'nome') <> '' and public._est_norm(l.dados->>'nome') = public._est_norm(p.dados->>'loja'))
   where p.id::text = p_prod
   order by (l.id::text = p.dados->>'loja') desc limit 1
$$;
create function public._est_cidade_loja(p_prod text) returns bigint
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select c.id from public.lojas l
    join public.crm_cidades c
      on public._est_norm(c.nome) = public._est_norm(l.dados->>'cidade')
      or exists (select 1 from unnest(c.apelidos) a where public._est_norm(a) = public._est_norm(l.dados->>'cidade'))
   where l.id = public._est_loja_id(p_prod) and public._est_norm(l.dados->>'cidade') <> ''
   limit 1
$$;
create function public._est_var_chaves(p_prod text) returns table(variacao_id bigint, chave text)
language sql stable security definer set search_path to 'public', 'pg_temp' as $$
  select id,
         case when row_number() over (partition by lower(base) order by ordem, id) > 1
              then base || ' #' || id else base end
    from (select id, ordem, coalesce(nullif(btrim(cor_nome),''), nullif(btrim(modelo),''), 'Sem cor') base
            from public.crm_cat_variacoes where produto_rowid = p_prod) x
$$;

-- Monta a linha de "estoque" que o aplicativo lê, a partir das variações
create function public._est_espelho(p_prod text) returns void
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_old jsonb; v_cores jsonb; v_total int; v_por jsonb; v_hist jsonb; v_legado jsonb; v_n int;
  v_loja bigint; v_lnome text;
begin
  if p_prod is null or not public._est_ativo(p_prod) then return; end if;
  select count(*) into v_n from public.crm_cat_variacoes where produto_rowid = p_prod;
  if v_n = 0 then return; end if;
  v_loja := public._est_loja_id(p_prod);
  select dados->>'nome' into v_lnome from public.lojas where id = v_loja;

  select dados into v_old from public.estoque where id = p_prod;
  v_legado := coalesce(v_old->'historico_legado',
                case when coalesce((v_old->>'gerenciado')::boolean, false) then '[]'::jsonb
                     else coalesce(v_old->'historico', '[]'::jsonb) end);

  select coalesce(jsonb_object_agg(s.chave, jsonb_build_object(
            'quantidade', s.q, 'hex', coalesce(s.cor_hex, '#94a3b8'),
            'variacao_id', s.variacao_id, 'por_cidade', s.pc, 'historico', '[]'::jsonb)), '{}'::jsonb),
         coalesce(sum(s.q), 0)::int
    into v_cores, v_total
    from (select k.variacao_id, k.chave, v.cor_hex,
                 coalesce(sum(e.quantidade), 0)::int q,
                 coalesce(jsonb_agg(jsonb_build_object('cidade_id', c.id, 'cidade', c.nome, 'quantidade', e.quantidade)
                                    order by c.ordem) filter (where c.id is not null), '[]'::jsonb) pc
            from public._est_var_chaves(p_prod) k
            join public.crm_cat_variacoes v on v.id = k.variacao_id
            left join public.crm_cat_estoque e on e.variacao_id = k.variacao_id
            left join public.crm_cidades c on c.id = e.cidade_id
           group by 1, 2, 3) s;

  if v_n = 1 and exists (select 1 from public._est_var_chaves(p_prod) where chave = 'Sem cor') then
    v_cores := '{}'::jsonb;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('cidade_id', c.id, 'cidade', c.nome, 'quantidade', x.q) order by c.ordem), '[]'::jsonb)
    into v_por
    from (select e.cidade_id, sum(e.quantidade)::int q
            from public.crm_cat_estoque e join public.crm_cat_variacoes v on v.id = e.variacao_id
           where v.produto_rowid = p_prod and e.cidade_id is not null group by 1) x
    join public.crm_cidades c on c.id = x.cidade_id;

  select v_legado || coalesce(jsonb_agg(h.item order by h.quando), '[]'::jsonb)
    into v_hist
    from (select m.quando,
                 jsonb_build_object(
                   'data', to_char(m.quando at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
                   'tipo', case when m.delta >= 0 then 'entrada' else 'saida' end,
                   'qtd', abs(m.delta), 'obs', coalesce(m.obs, m.motivo), 'motivo', m.motivo,
                   'cor', k.chave, 'loja', l.dados->>'nome', 'cidade', coalesce(l.dados->>'nome', c.nome), 'mov_id', m.id) item
            from public.crm_cat_movimentos m
            join public._est_var_chaves(p_prod) k on k.variacao_id = m.variacao_id
            left join public.lojas l on l.id = m.loja_id
            left join public.crm_cidades c on c.id = m.cidade_id
           order by m.quando desc limit 300) h;

  insert into public.estoque (id, dados, atualizado_em)
  values (p_prod, jsonb_build_object('quantidade', v_total, 'cores', v_cores, 'por_cidade', v_por,
                                     'loja_id', v_loja, 'loja', v_lnome,
                                     'gerenciado', true, 'historico', v_hist, 'historico_legado', v_legado), now())
  on conflict (id) do update set dados = excluded.dados, atualizado_em = now();
end $$;

create function public._est_trg_cat_estoque() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_prod text;
begin
  select produto_rowid into v_prod from public.crm_cat_variacoes
   where id = case when tg_op = 'DELETE' then old.variacao_id else new.variacao_id end;
  perform public._est_espelho(v_prod);
  return null;
end $$;
create trigger trg_est_cat_estoque after insert or update or delete on public.crm_cat_estoque
  for each row execute function public._est_trg_cat_estoque();
create trigger trg_est_cat_mov after insert on public.crm_cat_movimentos
  for each row execute function public._est_trg_cat_estoque();

-- Produto que muda de loja leva o estoque junto
create function public._est_trg_produto_loja() returns trigger
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if new.dados->>'loja' is distinct from old.dados->>'loja' then
    update public.crm_cat_estoque e
       set loja_id = public._est_loja_id(new.id::text), cidade_id = public._est_cidade_loja(new.id::text), atualizado_em = now()
      from public.crm_cat_variacoes v
     where v.id = e.variacao_id and v.produto_rowid = new.id::text;
  end if;
  return null;
end $$;
create trigger trg_est_produto_loja after update on public.produtos
  for each row execute function public._est_trg_produto_loja();

create function public._est_aplicar(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_prod  text   := nullif(btrim(p->>'produto_id'), '');
  v_cor   text   := nullif(btrim(p->>'cor'), '');
  v_delta int    := coalesce(nullif(p->>'delta', '')::int, 0);
  v_mot   text   := nullif(btrim(p->>'motivo'), '');
  v_obs   text   := nullif(btrim(coalesce(p->>'obs', '')), '');
  v_ref   text   := nullif(p->>'venda_ref', '');
  v_hex   text   := case when p->>'hex' ~ '^#[0-9a-fA-F]{6}$' then p->>'hex' end;
  v_nome text; v_nvar int; v_var bigint; v_antes int; v_depois int; v_cid bigint; v_cidnome text;
  v_loja bigint; v_lnome text; v_leg jsonb; v_q int; v_tot int;
begin
  if v_prod is null then raise exception 'produto_obrigatorio'; end if;
  if v_delta = 0 then return jsonb_build_object('ok', true, 'noop', true, 'produto_id', v_prod); end if;
  v_mot := coalesce(v_mot, case when v_delta > 0 then 'entrada' else 'saida' end);
  if v_mot not in ('entrada','saida','ajuste','venda','venda_analytics','devolucao','estorno') then
    raise exception 'motivo_invalido: %', v_mot;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('estoque|' || v_prod, 0));

  select dados->>'nome' into v_nome from public.produtos where id::text = v_prod;
  v_nome := coalesce(v_nome, 'Produto ' || v_prod);
  select count(*) into v_nvar from public.crm_cat_variacoes where produto_rowid = v_prod;
  v_loja := public._est_loja_id(v_prod);
  select dados->>'nome' into v_lnome from public.lojas where id = v_loja;
  v_cid := public._est_cidade_loja(v_prod);
  select nome into v_cidnome from public.crm_cidades where id = v_cid;

  -- produto sem loja: saldo simples, sem variações
  if not public._est_ativo(v_prod)
     or (v_nvar = 0 and exists (select 1 from public.estoque where id = v_prod))
     or (v_nvar = 0 and v_loja is null) then
    select dados into v_leg from public.estoque where id = v_prod for update;
    v_leg := coalesce(v_leg, jsonb_build_object('quantidade', 0, 'historico', '[]'::jsonb));
    if v_cor is not null and (v_leg->'cores') ? v_cor then
      v_q := coalesce((v_leg->'cores'->v_cor->>'quantidade')::int, 0) + v_delta;
      if v_q < 0 then raise exception 'estoque_insuficiente: % (%): disponível %', v_nome, v_cor, v_q - v_delta; end if;
      v_leg := jsonb_set(v_leg, array['cores', v_cor, 'quantidade'], to_jsonb(v_q));
      select coalesce(sum((value->>'quantidade')::int), 0) into v_tot from jsonb_each(v_leg->'cores');
      v_leg := jsonb_set(v_leg, '{quantidade}', to_jsonb(v_tot));
    elsif v_cor is not null and v_delta > 0 then
      v_leg := jsonb_set(v_leg, '{cores}', coalesce(v_leg->'cores', '{}'::jsonb)
                 || jsonb_build_object(v_cor, jsonb_build_object('quantidade', v_delta, 'hex', coalesce(v_hex, '#94a3b8'), 'historico', '[]'::jsonb)));
      select coalesce(sum((value->>'quantidade')::int), 0) into v_tot from jsonb_each(v_leg->'cores');
      v_leg := jsonb_set(v_leg, '{quantidade}', to_jsonb(v_tot));
    else
      v_q := coalesce((v_leg->>'quantidade')::int, 0) + v_delta;
      if v_q < 0 then raise exception 'estoque_insuficiente: %: disponível %', v_nome, v_q - v_delta; end if;
      v_leg := jsonb_set(v_leg, '{quantidade}', to_jsonb(v_q));
    end if;
    v_leg := jsonb_set(v_leg, '{historico}', coalesce(v_leg->'historico', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
               'data', to_char(now() at time zone 'America/Sao_Paulo', 'DD/MM/YYYY'),
               'tipo', case when v_delta >= 0 then 'entrada' else 'saida' end,
               'qtd', abs(v_delta), 'obs', coalesce(v_obs, v_mot), 'cor', v_cor)));
    insert into public.estoque (id, dados, atualizado_em) values (v_prod, v_leg, now())
      on conflict (id) do update set dados = excluded.dados, atualizado_em = now();
    return jsonb_build_object('ok', true, 'legado', true, 'produto_id', v_prod, 'quantidade', (v_leg->>'quantidade')::int);
  end if;

  if v_cor is null then
    select k.variacao_id into v_var from public._est_var_chaves(v_prod) k where k.chave = 'Sem cor' limit 1;
    if v_var is null and v_nvar = 1 then
      select id into v_var from public.crm_cat_variacoes where produto_rowid = v_prod;
    end if;
    if v_var is null and v_nvar > 1 and nullif(p->>'variacao_id', '') is null then
      raise exception 'escolha_a_cor: % tem mais de uma variação', v_nome;
    end if;
  else
    select k.variacao_id into v_var from public._est_var_chaves(v_prod) k where lower(k.chave) = lower(v_cor) limit 1;
  end if;
  if nullif(p->>'variacao_id', '') is not null then
    select id into v_var from public.crm_cat_variacoes where id = (p->>'variacao_id')::bigint and produto_rowid = v_prod;
    if v_var is null then raise exception 'variacao_inexistente: % (id %)', v_nome, p->>'variacao_id'; end if;
  end if;
  if v_var is null then
    if v_delta < 0 then raise exception 'variacao_inexistente: % (%)', v_nome, coalesce(v_cor, 'Sem cor'); end if;
    insert into public.crm_cat_variacoes (produto_rowid, cor_nome, cor_hex, ordem)
      values (v_prod, v_cor, v_hex, v_nvar) returning id into v_var;
  end if;
  if v_loja is null then raise exception 'loja_obrigatoria: % não tem loja cadastrada', v_nome; end if;

  select quantidade into v_antes from public.crm_cat_estoque where variacao_id = v_var for update;
  v_antes := coalesce(v_antes, 0);
  v_depois := v_antes + v_delta;
  if v_depois < 0 then
    raise exception 'estoque_insuficiente: % (%) na loja %: disponível %', v_nome, coalesce(v_cor, 'sem cor'), coalesce(v_lnome, '?'), v_antes;
  end if;
  insert into public.crm_cat_estoque (variacao_id, cidade_id, loja_id, quantidade, atualizado_em, atualizado_por)
    values (v_var, v_cid, v_loja, v_depois, now(), auth.uid())
    on conflict (variacao_id) do update
      set quantidade = excluded.quantidade, loja_id = excluded.loja_id, cidade_id = excluded.cidade_id,
          atualizado_em = now(), atualizado_por = auth.uid();
  insert into public.crm_cat_movimentos (variacao_id, cidade_id, loja_id, delta, saldo_apos, motivo, obs, venda_ref)
    values (v_var, v_cid, v_loja, v_delta, v_depois, v_mot, v_obs, v_ref);
  return jsonb_build_object('ok', true, 'produto_id', v_prod, 'variacao_id', v_var,
                            'loja_id', v_loja, 'loja', v_lnome, 'cidade_id', v_cid, 'cidade', v_cidnome,
                            'antes', v_antes, 'depois', v_depois);
end $$;

create function public.estoque_aplicar(p_itens jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_res jsonb := '[]'::jsonb; it jsonb;
begin
  if not public._crm_eh_gestao() then raise exception 'sem_permissao'; end if;
  if jsonb_typeof(p_itens) is distinct from 'array' then raise exception 'itens_invalidos'; end if;
  for it in select value from jsonb_array_elements(p_itens) loop
    v_res := v_res || jsonb_build_array(public._est_aplicar(it));
  end loop;
  return jsonb_build_object('ok', true, 'itens', v_res);
end $$;

-- ===== Funções de venda =====
create function public.venda_financeiro_claim(p_id bigint) returns boolean
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
begin
  if not public.is_admin() then raise exception 'sem_permissao'; end if;
  update public.vendas
     set dados = (dados - 'pendenteFinanceiro') || jsonb_build_object('financeiroEm', now()), atualizado_em = now()
   where id = p_id and dados->>'pendenteFinanceiro' = 'true';
  return found;
end $$;

create function public.crm_venda_vincular_caixa(p_id bigint, p_contato bigint default null, p_vendedor uuid default null, p_comissao_unit numeric default null) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare d jsonb; v_nome text; v_vnome text; v_qtd int; v_unit numeric;
begin
  if not public._crm_eh_gestao() then raise exception 'sem_permissao'; end if;
  select dados into d from vendas where id = p_id for update;
  if d is null then raise exception 'venda_inexistente'; end if;
  if p_contato is not null then
    select nome into v_nome from crm_contatos where id = p_contato;
    if v_nome is null then raise exception 'contato_inexistente'; end if;
    if exists (select 1 from vendas v where v.id <> p_id and v.dados->>'_crmContatoId' = p_contato::text) then raise exception 'contato_ja_tem_venda'; end if;
    d := d || jsonb_build_object('_crmContatoId', p_contato, '_crmContatoNome', v_nome);
  end if;
  if p_vendedor is not null then
    select coalesce(nullif(btrim(nome),''), email) into v_vnome from crm_usuarios where id = p_vendedor;
    if v_vnome is null then raise exception 'vendedor_invalido'; end if;
    v_qtd := coalesce((d->>'quantidade')::int, 1);
    v_unit := greatest(coalesce(p_comissao_unit, (select comissao_unit from crm_comissoes where venda_id = p_id), 0), 0);
    insert into crm_comissoes(venda_id, vendedor_user_id, contato_id, cliente_nome, loja, produto_nome, quantidade, valor_venda, comissao_unit, comissao_total, data_venda)
    values (p_id, p_vendedor, nullif(d->>'_crmContatoId','')::bigint, d->>'_crmContatoNome', d->>'lojaEstoque', coalesce(d->>'produtoNome', d->>'produto'), v_qtd,
            round(coalesce((d->>'precoFinal')::numeric,0)*v_qtd,2), v_unit, round(v_unit*v_qtd,2), coalesce(nullif(d->>'data','')::date, current_date))
    on conflict (venda_id) do update set vendedor_user_id = excluded.vendedor_user_id, contato_id = excluded.contato_id, cliente_nome = excluded.cliente_nome,
       quantidade = excluded.quantidade, valor_venda = excluded.valor_venda, comissao_unit = excluded.comissao_unit, comissao_total = excluded.comissao_total,
       data_venda = excluded.data_venda, produto_nome = excluded.produto_nome, atualizado_em = now(),
       status = case when crm_comissoes.status = 'cancelada' then 'a_pagar' else crm_comissoes.status end;
    d := d || jsonb_build_object('vendedorId', p_vendedor, 'vendedorNome', v_vnome, 'comissaoVendedor', round(v_unit*v_qtd,2));
  end if;
  update vendas set dados = d, atualizado_em = now() where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

-- ===== Funções de loja (só administrador) =====
create function public._loja_renomear(p_id bigint, p_old text, p_new text) returns void
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare k text;
begin
  if p_old is null or p_new is null or p_old = p_new then return; end if;
  update crm_contatos set negocio = p_new where negocio = p_old;
  update crm_contatos set loja_origem = p_new where loja_origem = p_old;
  update crm_cidades set negocios = array_replace(negocios, p_old, p_new) where p_old = any(negocios);
  foreach k in array array['negociosHabilitados','negociosOcultos'] loop
    update produtos set atualizado_em = now(), dados = jsonb_set(dados, array[k], (select coalesce(jsonb_agg(case when x = to_jsonb(p_old) then to_jsonb(p_new) else x end), '[]'::jsonb) from jsonb_array_elements(dados->k) x))
     where jsonb_typeof(dados->k) = 'array' and dados->k ? p_old;
  end loop;
  update estoque set dados = jsonb_set(dados, '{loja}', to_jsonb(p_new)), atualizado_em = now()
   where dados->>'loja_id' = p_id::text or dados->>'loja' = p_old;
  update crm_negocio_loja set negocio = p_new, atualizado_em = now() where negocio = p_old;
end $$;

create function public.loja_salvar(p jsonb) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare
  v_id bigint := nullif(p->>'id','')::bigint;
  v_nome text := btrim(regexp_replace(coalesce(p->>'nome',''), '\s+', ' ', 'g'));
  v_old jsonb := '{}'::jsonb; v_new jsonb; v_old_nome text; v_sede text; v_old_sede text; v_ordem int; v_novo boolean := false;
begin
  if not public.is_admin() then raise exception 'sem_permissao'; end if;
  if v_nome = '' then raise exception 'nome_obrigatorio'; end if;
  if lower(v_nome) in ('geral','todos','todas','sem loja','teste') then raise exception 'nome_reservado'; end if;
  perform pg_advisory_xact_lock(hashtext('lojas_cadastro'));
  if exists (select 1 from lojas where lower(btrim(dados->>'nome')) = lower(v_nome) and id <> coalesce(v_id, 0)) then
    raise exception 'nome_duplicado';
  end if;
  if nullif(p->>'cidade_id','') is not null then
    select nome into v_sede from crm_cidades where id = (p->>'cidade_id')::bigint;
  end if;
  if v_id is null then
    v_novo := true;
    v_id := (extract(epoch from clock_timestamp())*1000)::bigint;
    select coalesce(max((dados->>'ordem')::int), 0) + 1 into v_ordem from lojas;
  else
    select dados into v_old from lojas where id = v_id for update;
    if not found then raise exception 'loja_inexistente'; end if;
    v_ordem := coalesce((v_old->>'ordem')::int, 0);
  end if;
  v_old_nome := v_old->>'nome';
  v_old_sede := v_old->>'cidade';
  v_new := v_old || jsonb_build_object(
    'id', v_id, 'nome', v_nome,
    'cidade', coalesce(v_sede, case when p ? 'cidade_id' then '' else v_old_sede end, ''),
    'fone', coalesce(p->>'fone', v_old->>'fone', ''),
    'endereco', coalesce(p->>'endereco', v_old->>'endereco', ''),
    'cor', coalesce(nullif(p->>'cor',''), v_old->>'cor', '#7c3aed'),
    'responsavel', coalesce(p->>'responsavel', v_old->>'responsavel', ''),
    'horario', coalesce(p->>'horario', v_old->>'horario', ''),
    'ativo', coalesce((v_old->>'ativo')::boolean, true),
    'ordem', v_ordem);
  if v_novo then
    insert into lojas(id, dados) values (v_id, v_new);
  else
    perform public._loja_renomear(v_id, v_old_nome, v_nome);
    update lojas set dados = v_new, atualizado_em = now() where id = v_id;
  end if;
  delete from crm_negocio_loja where loja_id = v_id and negocio <> v_nome;
  insert into crm_negocio_loja(negocio, loja_id) values (v_nome, v_id)
    on conflict (negocio) do update set loja_id = excluded.loja_id, atualizado_em = now();
  if p ? 'cidade_id' then
    if coalesce(v_old_sede, '') <> '' and v_old_sede is distinct from v_sede then
      update crm_cidades set negocios = array_remove(negocios, v_nome) where nome = v_old_sede;
    end if;
    if v_sede is not null then
      update crm_cidades set negocios = negocios || v_nome where nome = v_sede and not (v_nome = any(negocios));
      insert into loja_cidades(loja_id, cidade_id) values (v_id, (p->>'cidade_id')::bigint) on conflict do nothing;
    end if;
  end if;
  insert into lojas_log(loja_id, acao, detalhe) values (v_id, case when v_novo then 'criou' else 'editou' end,
    jsonb_build_object('antes', case when v_novo then null else v_old end, 'depois', v_new));
  return v_new;
end $$;

create function public.loja_ativar(p_id bigint, p_ativo boolean) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v jsonb;
begin
  if not public.is_admin() then raise exception 'sem_permissao'; end if;
  update lojas set dados = dados || jsonb_build_object('ativo', p_ativo), atualizado_em = now() where id = p_id returning dados into v;
  if not found then raise exception 'loja_inexistente'; end if;
  insert into lojas_log(loja_id, acao, detalhe) values (p_id, case when p_ativo then 'reativou' else 'desativou' end, jsonb_build_object('nome', v->>'nome'));
  return v;
end $$;

create function public.loja_uso(p_id bigint) returns jsonb
language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare v_nome text;
begin
  if not public.is_admin() then raise exception 'sem_permissao'; end if;
  select dados->>'nome' into v_nome from lojas where id = p_id;
  if not found then raise exception 'loja_inexistente'; end if;
  return jsonb_build_object(
    'contatos', (select count(*) from crm_contatos where negocio = v_nome or loja_origem = v_nome),
    'estoque', (select count(*) from estoque where dados->>'loja_id' = p_id::text or dados->>'loja' = v_nome)
             + (select count(*) from crm_cat_estoque where loja_id = p_id)
             + (select count(*) from crm_cat_movimentos where loja_id = p_id),
    'produtos', (select count(*) from produtos where dados->>'loja' = p_id::text or dados->>'loja' = v_nome),
    'caixas', (select count(*) from fin_caixas where dados->>'lojaId' = p_id::text));
end $$;

create function public.loja_excluir(p_id bigint) returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare v_uso jsonb; v_nome text; v_dados jsonb;
begin
  if not public.is_admin() then raise exception 'sem_permissao'; end if;
  select dados into v_dados from lojas where id = p_id for update;
  if not found then raise exception 'loja_inexistente'; end if;
  v_nome := v_dados->>'nome';
  v_uso := public.loja_uso(p_id);
  if (select sum(value::int) from jsonb_each_text(v_uso)) > 0 then raise exception 'loja_em_uso:%', v_uso::text; end if;
  delete from crm_negocio_loja where loja_id = p_id or negocio = v_nome;
  update crm_cidades set negocios = array_remove(negocios, v_nome) where v_nome = any(negocios);
  delete from lojas where id = p_id;
  insert into lojas_log(loja_id, acao, detalhe) values (p_id, 'excluiu', v_dados);
  return jsonb_build_object('ok', true);
end $$;

-- ===== Permissões =====
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke truncate, references, trigger on public.%I from authenticated', t);
  end loop;

  -- financeiro: só administrador
  foreach t in array array['fin_contas','fin_caixas','fin_movs','fin_compras','fin_obrigacoes','fin_debitos_reserva','fin_entradas_prog',
                           'fin_cartoes','fin_parcelas','fin_cc_metas','fin_emprestimos','fin_subcats_custom','contas_mes','plano_mensal',
                           'proximas_compras','caixa_anotacoes','emp_config','mapa_fontes'] loop
    execute format('create policy admin_tudo on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
  end loop;

  -- operação: administrador e gestor
  foreach t in array array['config','produtos','metricas','vendas','playbooks','validacoes','prospeccoes','checklists','metas_lojas','acoes_lojas',
                           'acoes_check','tarefas','membros_equipe','projetos','proj_estrategias','proj_simulacoes','fornecedores','forn_compras',
                           'agenda_eventos','crm_contatos'] loop
    execute format('create policy gestao_tudo on public.%I for all to authenticated using ((select public._crm_eh_gestao())) with check ((select public._crm_eh_gestao()))', t);
  end loop;

  -- só leitura: a gravação passa pelas funções acima
  foreach t in array array['estoque','loja_cidades','crm_negocio_loja','crm_cidades','crm_cat_config','crm_cat_variacoes','crm_cat_estoque',
                           'crm_cat_movimentos','crm_comissoes'] loop
    execute format('revoke insert, update, delete on public.%I from authenticated', t);
    execute format('create policy gestao_le on public.%I for select to authenticated using ((select public._crm_eh_gestao()))', t);
  end loop;
  foreach t in array array['lojas_log','audit_exclusoes'] loop
    execute format('revoke insert, update, delete on public.%I from authenticated', t);
    execute format('create policy admin_le on public.%I for select to authenticated using ((select public.is_admin()))', t);
  end loop;

  -- particulares
  foreach t in array array['notas','notas_pastas','assistente_config','assistente_conversas'] loop
    execute format('create policy dono on public.%I for all to authenticated using (user_id = (select auth.uid()) and (select public._crm_eh_gestao())) with check (user_id = (select auth.uid()) and (select public._crm_eh_gestao()))', t);
  end loop;
end $$;

-- lojas: a gestão lê, só o administrador grava
create policy gestao_le on public.lojas for select to authenticated using ((select public._crm_eh_gestao()));
create policy admin_insere on public.lojas for insert to authenticated with check ((select public.is_admin()));
create policy admin_altera on public.lojas for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_exclui on public.lojas for delete to authenticated using ((select public.is_admin()));
-- objetivos_lojas também guarda as contas da loja (id "conta_..."), que são financeiras
create policy gestao_sem_contas on public.objetivos_lojas for all to authenticated
  using ((select public.is_admin()) or ((select public._crm_eh_gestao()) and not starts_with(id, 'conta_')))
  with check ((select public.is_admin()) or ((select public._crm_eh_gestao()) and not starts_with(id, 'conta_')));
-- usuários: a gestão vê a equipe, cada um vê a si mesmo, só o administrador altera
create policy equipe_le on public.crm_usuarios for select to authenticated using (id = (select auth.uid()) or (select public._crm_eh_gestao()));
create policy admin_altera on public.crm_usuarios for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
revoke insert, delete on public.crm_usuarios from authenticated;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.crm_papel(), public.is_admin(), public._crm_eh_gestao(),
  public.estoque_aplicar(jsonb), public.venda_financeiro_claim(bigint),
  public.crm_venda_vincular_caixa(bigint, bigint, uuid, numeric),
  public.loja_salvar(jsonb), public.loja_ativar(bigint, boolean), public.loja_uso(bigint), public.loja_excluir(bigint)
  to authenticated;

-- atualização do estoque em tempo real
alter publication supabase_realtime add table public.estoque;
