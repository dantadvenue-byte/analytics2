// Conexão com o Supabase: ler, salvar e carregar dados

// ═══════════════════════════════════════════════════
// SUPABASE — fonte primária de dados
// Cache em memória (_db) substitui localStorage como fonte de leitura.
// localStorage é usado APENAS como fallback offline.
// ═══════════════════════════════════════════════════
const SUPABASE_URL = CONFIG.supabase.url;
const SUPABASE_KEY = CONFIG.supabase.chavePublica;
// ── Schema das tabelas ────────────────────────────
// Cada tabela no Supabase tem: id (any), dados (jsonb), atualizado_em (timestamptz)
// Exceções:
//   config         → única linha id=1, dados={anuncios,cidades,...}
//   estoque        → dict: id=produtoId (string), dados={quantidade,historico,...}
//   metas_lojas    → dict: id=lojaId, dados={vendas,lucro,...}
//   objetivos_lojas → dict: id=lojaId, dados=[...objetivos]
//   contas_lojas   → dict: id="conta_"+lojaId, dados=[...contas]  (mesmo tabela objetivos_lojas)
//

const _SCHEMA = {
    // chave localStorage → { tabela, tipo }
    // tipo: 'singleton' | 'array' | 'dict'
    'config':              { tabela: 'config',               tipo: 'singleton' },
    'lojas':               { tabela: 'lojas',                tipo: 'array'     },
    'produtos':            { tabela: 'produtos',             tipo: 'array'     },
    'metricas':            { tabela: 'metricas',             tipo: 'array'     },
    'vendas':              { tabela: 'vendas',               tipo: 'array'     },
    'estoque':             { tabela: 'estoque',              tipo: 'dict'      },
    'playbooks':           { tabela: 'playbooks',            tipo: 'array'     },
    'validacoes':          { tabela: 'validacoes',           tipo: 'array'     },
    'fin-contas':          { tabela: 'fin_contas',           tipo: 'array'     },
    'fin-caixas':          { tabela: 'fin_caixas',           tipo: 'array'     },
    'fin-movs':            { tabela: 'fin_movs',             tipo: 'array'     },
    'fin-compras':         { tabela: 'fin_compras',          tipo: 'array'     },
    'fin-obrigacoes':      { tabela: 'fin_obrigacoes',       tipo: 'array'     },
    'fin-debitos-reserva': { tabela: 'fin_debitos_reserva',  tipo: 'array'     },
    'metas-lojas':         { tabela: 'metas_lojas',          tipo: 'dict'      },
    'acoes-lojas':         { tabela: 'acoes_lojas',          tipo: 'dict'      },
    'acoes-check':         { tabela: 'acoes_check',          tipo: 'dict'      },
    'objetivos-lojas':     { tabela: 'objetivos_lojas',      tipo: 'dict'      },
    'contas-lojas':        { tabela: 'objetivos_lojas',      tipo: 'dict', prefixo: 'conta_' },
    'tarefas':             { tabela: 'tarefas',              tipo: 'array'     },
    'tar-membros':         { tabela: 'membros_equipe',       tipo: 'array'     },
    'contas-mes':          { tabela: 'contas_mes',           tipo: 'array'     },
    'fin-entradas-programadas': { tabela: 'fin_entradas_prog', tipo: 'array'  },
    'fin-cartoes':              { tabela: 'fin_cartoes',       tipo: 'array'  },
    'fin-parcelas':             { tabela: 'fin_parcelas',      tipo: 'array'  },
    'fin-cc-metas':             { tabela: 'fin_cc_metas',      tipo: 'array'  },
    'fin-emprestimos':          { tabela: 'fin_emprestimos',   tipo: 'array'  },
    'emp-config':               { tabela: 'emp_config',        tipo: 'dict'   },
    'checklists':               { tabela: 'checklists',        tipo: 'array'  },
    'prospeccoes':              { tabela: 'prospeccoes',       tipo: 'array'  },
    'mapa-fontes':              { tabela: 'mapa_fontes',       tipo: 'singleton' },
    'projetos':                 { tabela: 'projetos',          tipo: 'array'  },
    'proj-estrategias':         { tabela: 'proj_estrategias',  tipo: 'array'  },
    'proj-simulacoes':           { tabela: 'proj_simulacoes',   tipo: 'array'  },
    'fornecedores':              { tabela: 'fornecedores',       tipo: 'array'  },
    'forn-compras':              { tabela: 'forn_compras',       tipo: 'array'  },
    'agenda-eventos':            { tabela: 'agenda_eventos',     tipo: 'array'  },
    'plano-mensal':              { tabela: 'plano_mensal',       tipo: 'array'  },
    'proximas-compras':          { tabela: 'proximas_compras',   tipo: 'dict'   },
    'notas':                     { tabela: 'notas',              tipo: 'array'  },
    'notas-pastas':              { tabela: 'notas_pastas',       tipo: 'dict'   },
    'caixa-anotacoes':           { tabela: 'caixa_anotacoes',    tipo: 'array'  },
    'assistente-config':         { tabela: 'assistente_config',  tipo: 'dict'   },
    'assistente-conversas':      { tabela: 'assistente_conversas', tipo: 'array' },
    'fin-subcats-custom':        { tabela: 'fin_subcats_custom', tipo: 'dict'  },
};
// ── Cache em memória (fonte primária de leitura) ──
const _db = {};
let _dbPronto = false;
// ── Fetch base ────────────────────────────────────
async function _sbFetch(tabela, opcoes = {}) {
    const url = `${SUPABASE_URL}/rest/v1/${tabela}${opcoes.query || ''}`;
    // Token do usuário autenticado (se houver). Senão, usa apikey pública
    // — mas com RLS ativo, ANON só consegue acessar tabelas com policy específica.
    const userToken = (window._SB_AUTH && window._SB_AUTH.token) || SUPABASE_KEY;
    const res = await fetch(url, {
        method: opcoes.method || 'GET',
        headers: {
            'apikey':        SUPABASE_KEY,
            'Authorization': `Bearer ${userToken}`,
            'Content-Type':  'application/json',
            'Prefer':        opcoes.prefer || 'return=representation',
        },
        body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined
    });
    if (!res.ok) {
        const err = await res.text();
        // 401 = token expirou/inválido. Forçar logout pro usuário re-autenticar.
        if (res.status === 401 && window._sb) {
            try { await window._sb.auth.refreshSession(); } catch(_) {}
        }
        throw new Error(`Supabase ${res.status} [${tabela}]: ${err}`);
    }
    if (res.status === 204) return null;
    const ct = res.headers.get('content-type') || '';
    return ct.includes('json') ? res.json() : null;
}
// 2026.12.14 — leitura paginada: o Supabase devolve no máximo 1000 linhas por pedido.
// Sem isto, uma tabela com mais de 1000 linhas (fin_movs passou de 1000 em 14/12)
// chegava incompleta e os saldos dos caixas ficavam errados.
async function _sbFetchTudo(tabela, filtro, ordem) {
    const TAM = 1000;
    const base = filtro ? filtro + '&' : '';
    let todos = [];
    for (let off = 0; off < 500000; off += TAM) {
        let rows;
        try {
            rows = await _sbFetch(tabela, { query: '?' + base + 'order=' + (ordem || 'id.asc') + '&limit=' + TAM + '&offset=' + off });
        } catch (e) {
            if (off === 0 && !ordem) return _sbFetch(tabela, filtro ? { query: '?' + filtro } : {}); // tabela sem coluna id
            throw e;
        }
        if (!rows || !rows.length) break;
        todos = todos.concat(rows);
        if (rows.length < TAM) break;
    }
    return todos;
}
// ── Ler do cache (substitui Armazem.getItem) ─
// Uso: _ler('produtos') → array | _ler('config') → obj | _ler('estoque') → obj
function _ler(chave) {
    if (_db[chave] !== undefined) return _db[chave];
    // Fallback localStorage (caso offline ou antes do carregamento)
    try {
        const raw = Armazem.getItem(chave);
        if (raw) {
            const v = JSON.parse(raw);
            _db[chave] = v;
            return v;
        }
    } catch(e) {}
    // Defaults
    const schema = _SCHEMA[chave];
    if (!schema) return chave.endsWith('lojas') ? {} : [];
    if (schema.tipo === 'singleton') return {};
    if (schema.tipo === 'dict')      return {};
    return [];
}
// ── Escrever no Supabase + cache + localStorage ───
// Uso: await _salvar('lojas', arrayAtualizado)
// IMPORTANTE: usa _lsSet (referência ao setItem original) para evitar loop
// com o patch de Armazem.setItem instalado abaixo.
let _lsSet = Armazem.setItem.bind(Armazem); // será sobrescrito pelo patch
async function _salvarBase(chave, valor) {
    // 1. Atualizar cache e localStorage imediatamente (UI não trava)
    _db[chave] = valor;
    try { _lsSet(chave, JSON.stringify(valor)); } catch(e) {}

    // 2. Persistir no Supabase
    const valorParaSupabase = valor;
    const schema = _SCHEMA[chave];
    if (!schema) return; // chave local apenas

    const { tabela, tipo, prefixo } = schema;
    const ts = new Date().toISOString();
    // user_id só é enviado explicitamente para tabelas NOVAS criadas sem DEFAULT auth.uid()
    // Tabelas antigas têm DEFAULT auth.uid() e não devem receber user_id (evita 400).
    const _TABELAS_COM_USER_ID_EXPLICITO = new Set([
        'checklists', 'emp_config', 'mapa_fontes', 'acoes_lojas', 'acoes_check', 'prospeccoes', 'plano_mensal', 'notas', 'proximas_compras', 'notas_pastas', 'caixa_anotacoes', 'assistente_config', 'assistente_conversas', 'fin_cartoes', 'fin_parcelas', 'fin_cc_metas', 'fin_subcats_custom'
    ]);
    const _uid = (window._SB_AUTH && window._SB_AUTH.userId) || null;
    const _withUid = (obj) => (_uid && _TABELAS_COM_USER_ID_EXPLICITO.has(tabela))
        ? Object.assign({}, obj, { user_id: _uid })
        : obj;

    try {
        if (tipo === 'singleton') {
            // config: upsert única linha id=1
            await _sbFetch(tabela, {
                method: 'POST',
                body: _withUid({ id: 1, dados: valor, atualizado_em: ts }),
                prefer: 'resolution=merge-duplicates,return=minimal'
            });

        } else if (tipo === 'dict') {
            // Objeto { chave: valor } — upsert cada entrada
            const pref = prefixo || '';
            const entradas = Object.entries(valor).filter(([k, v]) => !_snapIgual(chave, k, v));
            if (entradas.length === 0) return;
            await Promise.all(entradas.map(([k, v]) =>
                _sbFetch(tabela, {
                    method: 'POST',
                    body: _withUid({ id: `${pref}${k}`, dados: v, atualizado_em: ts }),
                    prefer: 'resolution=merge-duplicates,return=minimal'
                })
            ));
            entradas.forEach(([k, v]) => _snapPut(chave, k, v));

        } else {
            // Arrays: upsert por item.id + deletar removidos
            if (!Array.isArray(valor)) return;

            // v2026.12: NÃO busca a lista do servidor nem apaga o que não conhece.
            // Apaga só o que ESTE aparelho removeu e envia só o que ESTE aparelho alterou.
            const snapM = _snap[chave] || {};
            const idsNovos = new Set(valor.map(item => String(item && item.id)));
            const aRemover = Object.keys(snapM).filter(id => !idsNovos.has(id));
            for (let i = 0; i < aRemover.length; i += 50) {
                const lote = aRemover.slice(i, i + 50);
                await _sbFetch(tabela, {
                    method: 'DELETE',
                    query: `?id=in.(${lote.join(',')})`,
                    prefer: 'return=minimal'
                });
                lote.forEach(id => _snapDel(chave, id));
            }

            const alterados = valor.filter(item => item && snapM[String(item.id)] !== JSON.stringify(item));
            // Se algum item alterado tem foto, envia um por um (payload grande)
            const temFoto = alterados.some(item => item.foto && item.foto.length > 1000);
            if (temFoto) {
                for (const item of alterados) {
                    await _sbFetch(tabela, {
                        method: 'POST',
                        body: _withUid({ id: item.id, dados: item, atualizado_em: ts }),
                        prefer: 'resolution=merge-duplicates,return=minimal'
                    });
                    _snapPut(chave, item.id, item);
                }
            } else {
                for (let i = 0; i < alterados.length; i += 100) {
                    const loteItens = alterados.slice(i, i + 100);
                    await _sbFetch(tabela, {
                        method: 'POST',
                        body: loteItens.map(item => _withUid({ id: item.id, dados: item, atualizado_em: ts })),
                        prefer: 'resolution=merge-duplicates,return=minimal'
                    });
                    loteItens.forEach(item => _snapPut(chave, item.id, item));
                }
            }
        }
    } catch(e) {
        console.error(`[Supabase] Erro ao salvar [${chave}]:`, e);
        // Erros de tabela inexistente (404/42P01) não bloqueiam o app
        const msg = String(e.message || e);
        if (msg.includes('42P01') || msg.includes('does not exist')) {
            console.warn(`[Supabase] Tabela ${_SCHEMA[chave]?.tabela} não existe ainda. Dados salvos localmente.`);
            return; // não propagar — tabela ainda não criada
        }
        console.error('[Supabase] Detalhes do erro:', e);
        // Mostra o erro real (limitado a 200 chars) pra facilitar debug
        var detalhe = msg.length > 200 ? msg.slice(0, 200) + '...' : msg;
        mostrarAlertaDB(`⚠️ Erro ao salvar "${chave}": ${detalhe}`);
        throw e;
    }
}
// ── Versão "salvar apenas UMA entrada" em dict/array ──
// Evita reescrever todo o array para operações pontuais
async function _salvarUm(chave, item) {
    const schema = _SCHEMA[chave];
    if (!schema) return _salvar(chave, item);
    const { tabela, tipo, prefixo } = schema;
    const ts = new Date().toISOString();

    if (tipo === 'dict') {
        const pref = prefixo || '';
        const entradas = Object.entries(item);
        await Promise.all(entradas.map(([k, v]) =>
            _sbFetch(tabela, {
                method: 'POST',
                body: { id: `${pref}${k}`, dados: v, atualizado_em: ts },
                prefer: 'resolution=merge-duplicates,return=minimal'
            })
        ));
        entradas.forEach(([k, v]) => _snapPut(chave, k, v));
    } else {
        // array: upsert o item individual
        await _sbFetch(tabela, {
            method: 'POST',
            body: { id: item.id, dados: item, atualizado_em: ts },
            prefer: 'resolution=merge-duplicates,return=minimal'
        });
        _snapPut(chave, item.id, item);
    }
}
// ── Carregar TUDO do Supabase → _db + localStorage ─
async function carregarTudoDoSupabase() {
    mostrarLoadingDB(true);
    try {
        // Buscar todas as tabelas em paralelo
        const tabelasUnicas = [...new Set(
            Object.values(_SCHEMA).map(s => s.tabela)
        )];
        const resultados = Object.fromEntries(
            await Promise.all(tabelasUnicas.map(async t => {
                try { return [t, await _sbFetchTudo(t)]; }
                catch(e) {
                    console.warn('[Supabase] Tabela não encontrada:', t, '— ignorando.');
                    return [t, []];
                }
            }))
        );

        for (const [chave, schema] of Object.entries(_SCHEMA)) {
            const rows = resultados[schema.tabela] || [];
            _marcarSync(schema.tabela, rows);
            const pref = schema.prefixo || '';
            let valor;

            if (schema.tipo === 'singleton') {
                const row = rows.find(r => r.id === 1 || r.id === '1');
                valor = row ? row.dados : null;

            } else if (schema.tipo === 'dict') {
                // Para chaves com prefixo: filtrar apenas as linhas com esse prefixo
                // Para chaves sem prefixo: excluir linhas de outras chaves com prefixo na mesma tabela
                const outrosPrefixos = Object.values(_SCHEMA)
                    .filter(s => s.tabela === schema.tabela && s.prefixo && s.prefixo !== pref)
                    .map(s => s.prefixo);
                const obj = {};
                rows.forEach(r => {
                    const k = String(r.id);
                    if (pref) {
                        if (k.startsWith(pref)) obj[k.slice(pref.length)] = r.dados;
                    } else {
                        if (!outrosPrefixos.some(p => k.startsWith(p))) obj[k] = r.dados;
                    }
                });
                valor = obj;

            } else {
                valor = rows.map(r => r.dados).filter(Boolean);
            }

            if (valor !== null && valor !== undefined) {
                // Proteção: não sobrescrever dados locais existentes com retorno vazio do Supabase
                const temDadosLocais = _db[chave] !== undefined && (
                    Array.isArray(_db[chave]) ? _db[chave].length > 0 :
                    typeof _db[chave] === 'object' ? Object.keys(_db[chave]).length > 0 : true
                );
                const retornoVazio = Array.isArray(valor) ? valor.length === 0 :
                    (typeof valor === 'object' && valor !== null) ? Object.keys(valor).length === 0 : false;
                if (temDadosLocais && retornoVazio) {
                    // Supabase vazio, mas há dados locais — preservar e sincronizar para o servidor
                    console.warn('[Supabase] Tabela', schema.tabela, 'vazia no servidor, mas há dados locais — preservando e sincronizando...');
                    setTimeout(function() {
                        var chaveSync = chave;
                        _salvar(chaveSync, _db[chaveSync]).catch(function(e) {
                            console.warn('[Supabase] Sync reverso falhou para', chaveSync, e);
                        });
                    }, 1500);
                } else {
                    _db[chave] = valor;
                    _snapReset(chave, valor);
                    try { Armazem.setItem(chave, JSON.stringify(valor)); } catch(e) {}
                }
            }
        }

        _dbPronto = true;
        mostrarLoadingDB(false);
        _carregarCidadesCRM().then(function(){ try { atualizarEstoque(); } catch(e) {} });
        _carregarNegocioLoja().then(function(){ try { atualizarListaLojas(); } catch(e) {} });
        _ligarTempoRealEstoque();
        setTimeout(_processarVendasPendentes, 1500);
        console.log('✅ [Supabase] Dados carregados. Tabelas:', Object.keys(_db).join(', '));

    } catch (e) {
        console.error('[Supabase] Erro ao carregar:', e);
        mostrarLoadingDB(false);
        mostrarAlertaDB('⚠️ Erro ao conectar com o banco de dados. Operando com dados locais.');
    }
}
// ── Patch no Armazem.getItem para redirecionar ao _db ──
// Garante que TODO código legado que faz getItem() leia do cache
(function patchLocalStorage() {
    const _getOrig = Armazem.getItem.bind(Armazem);
    const _setOrig = Armazem.setItem.bind(Armazem);

    // Atualizar a referência que _salvar usa — agora aponta para o original
    _lsSet = _setOrig;

    Armazem.getItem = function(chave) {
        // Se temos no cache, retornar do cache (mais atualizado)
        if (_db[chave] !== undefined) {
            return JSON.stringify(_db[chave]);
        }
        return _getOrig(chave);
    };

    Armazem.setItem = function(chave, valor) {
        // Salvar no localStorage original (fallback offline)
        _setOrig(chave, valor);
        // Atualizar cache
        try { _db[chave] = JSON.parse(valor); } catch(e) {}
        // NÃO chamar _salvar aqui — causaria loop infinito.
        // Funções de negócio chamam _salvar() diretamente.
    };
})();
function mostrarLoadingDB(show) {
    let el = document.getElementById('db-loading');
    if (!el) {
        el = document.createElement('div');
        el.id = 'db-loading';
        el.style.cssText = `position:fixed;top:16px;right:16px;z-index:9999;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:10px 16px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:8px;box-shadow:0 8px 32px rgba(0,0,0,0.4);`;
        document.body.appendChild(el);
    }
    if (show) {
        el.style.display = 'flex';
        el.innerHTML = `<div style="width:10px;height:10px;border-radius:50%;background:var(--purple);animation:blink 1s infinite;"></div> <span style="color:var(--text-main);">Conectando ao banco de dados...</span>`;
    } else {
        el.style.display = 'none';
    }
}
function mostrarAlertaDB(msg) {
    let el = document.getElementById('db-alerta');
    if (!el) {
        el = document.createElement('div');
        el.id = 'db-alerta';
        el.style.cssText = `position:fixed;bottom:20px;right:20px;z-index:9999;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);border-radius:10px;padding:12px 16px;font-size:12px;color:var(--yellow);max-width:320px;box-shadow:0 8px 32px rgba(0,0,0,0.4);`;
        document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    setTimeout(() => { el.style.display = 'none'; }, 5000);
}
