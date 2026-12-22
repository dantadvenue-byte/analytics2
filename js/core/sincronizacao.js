// Estoque compartilhado, tempo real e atualização automática

// ═══════════════════════════════════════════════════
// v2026.12 — ESTOQUE UNIFICADO COM O CRM + SALVAR SÓ O QUE MUDOU
// ═══════════════════════════════════════════════════
// _snap guarda, por chave, a última versão conhecida do servidor de cada item
// (id → JSON). Assim o salvar manda só o que ESTE aparelho alterou e só apaga o
// que ESTE aparelho removeu — nunca apaga/sobrescreve o que o CRM (ou outro
// aparelho) gravou e este ainda não viu.
// Estoque: nunca grava a tabela direto. As diferenças viram movimentos na função
// estoque_aplicar do banco (variação × cidade do CRM); depois relê as linhas.
const _snap = {};
const _ultimoSync = {};
window._estHint = null;      // {cidade_id, cor, motivo, obs, venda_ref} da próxima gravação de estoque
window._cidadesCRM = [];
function _snapReset(chave, valor) {
    const m = {};
    const schema = _SCHEMA[chave];
    if (schema && schema.tipo === 'array' && Array.isArray(valor)) {
        valor.forEach(it => { if (it && it.id != null) m[String(it.id)] = JSON.stringify(it); });
    } else if (schema && schema.tipo === 'dict' && valor && typeof valor === 'object') {
        Object.keys(valor).forEach(k => { m[String(k)] = JSON.stringify(valor[k]); });
    }
    _snap[chave] = m;
}
function _snapIgual(chave, id, v) {
    const m = _snap[chave];
    return !!m && m[String(id)] === JSON.stringify(v);
}
function _snapPut(chave, id, v) { if (!_snap[chave]) _snap[chave] = {}; _snap[chave][String(id)] = JSON.stringify(v); }
function _snapDel(chave, id) { if (_snap[chave]) delete _snap[chave][String(id)]; }
function _marcarSync(tabela, rows) {
    (rows || []).forEach(r => {
        if (r && r.atualizado_em && (!_ultimoSync[tabela] || new Date(r.atualizado_em) > new Date(_ultimoSync[tabela]))) {
            _ultimoSync[tabela] = r.atualizado_em;
        }
    });
    if (!_ultimoSync[tabela]) _ultimoSync[tabela] = new Date(Date.now() - 60000).toISOString();
}
// Porta de entrada de todas as gravações
async function _salvar(chave, valor) {
    if (chave === 'estoque') {
        _db['estoque'] = valor;
        return _estoqueSincronizar(valor);
    }
    const p = _salvarBase(chave, valor);
    if (chave === 'produtos') { window._pSalvarProdutos = p; }
    return p;
}
function _estMsgErro(e) {
    const m = String((e && (e.message || e.details)) || e || '');
    if (m.indexOf('estoque_insuficiente') >= 0) return 'Estoque insuficiente — ' + m.split('estoque_insuficiente:').pop().trim();
    if (m.indexOf('escolha_a_cor') >= 0) return 'Escolha a cor/variação — ' + m.split('escolha_a_cor:').pop().trim();
    if (m.indexOf('variacao_inexistente') >= 0) return 'Essa cor/variação não existe no estoque — ' + m.split('variacao_inexistente:').pop().trim();
    if (m.indexOf('cidade_obrigatoria') >= 0) return 'Escolha a cidade do estoque — ' + m.split('cidade_obrigatoria:').pop().trim();
    if (m.indexOf('sem_permissao') >= 0) return 'Sem permissão para mexer no estoque (só admin ou gestor).';
    return 'Erro ao salvar o estoque: ' + m.slice(0, 200);
}
function _estRestaurar() {
    const m = _snap['estoque'] || {};
    const est = {};
    Object.keys(m).forEach(k => { try { est[k] = JSON.parse(m[k]); } catch (e) {} });
    _db['estoque'] = est;
    try { _lsSet('estoque', JSON.stringify(est)); } catch (e) {}
}
async function _estoqueRecarregarIds(ids) {
    if (!ids || !ids.length) return;
    const lista = ids.map(id => '"' + String(id).replace(/"/g, '') + '"').join(',');
    const rows = await _sbFetch('estoque', { query: '?id=in.(' + encodeURIComponent(lista) + ')' });
    const est = _db['estoque'] || {};
    (rows || []).forEach(r => { est[String(r.id)] = r.dados; _snapPut('estoque', r.id, r.dados); });
    _db['estoque'] = est;
    _marcarSync('estoque', rows);
    try { _lsSet('estoque', JSON.stringify(est)); } catch (e) {}
}
async function _estoqueSincronizar(novo) {
    const hint = window._estHint || {};
    window._estHint = null;
    if (!_dbPronto || !_snap['estoque']) {
        alert('Aguarde o Analytics terminar de carregar os dados do banco antes de mexer no estoque.');
        throw new Error('estoque_nao_carregado');
    }
    const snapM = _snap['estoque'];
    const itens = [];
    const afetados = [];
    Object.keys(novo || {}).forEach(k => {
        const ent = novo[k];
        if (!ent || typeof ent !== 'object') return;
        if (snapM[String(k)] === JSON.stringify(ent)) return;
        let antigo = null;
        try { antigo = snapM[String(k)] ? JSON.parse(snapM[String(k)]) : null; } catch (e) {}
        const coresN = ent.cores || {}, coresA = (antigo && antigo.cores) || {};
        let somaCores = 0;
        const nomes = {};
        Object.keys(coresN).forEach(c => nomes[c] = 1);
        Object.keys(coresA).forEach(c => nomes[c] = 1);
        Object.keys(nomes).forEach(c => {
            const d = (parseInt((coresN[c] || {}).quantidade) || 0) - (parseInt((coresA[c] || {}).quantidade) || 0);
            if (d) {
                somaCores += d;
                itens.push({ produto_id: String(k), cor: c, hex: (coresN[c] || {}).hex || null, delta: d });
            }
        });
        const dTot = (parseInt(ent.quantidade) || 0) - (parseInt(antigo && antigo.quantidade) || 0);
        const dGeral = dTot - somaCores;
        if (dGeral) itens.push({ produto_id: String(k), cor: hint.cor || null, delta: dGeral });
        afetados.push(String(k));
    });
    if (!itens.length) { _estRestaurar(); return; }
    itens.forEach(it => {
        if (hint.cidade_id) it.cidade_id = Number(hint.cidade_id);
        if (hint.obs) it.obs = hint.obs;
        if (hint.venda_ref) it.venda_ref = String(hint.venda_ref);
        if (hint.motivo) {
            it.motivo = (it.delta > 0 && (hint.motivo === 'venda_analytics' || hint.motivo === 'saida')) ? 'estorno' : hint.motivo;
            if (it.delta < 0 && (hint.motivo === 'entrada' || hint.motivo === 'estorno')) it.motivo = 'saida';
        }
    });
    // Produto novo: espera o produto chegar no banco (a função usa a loja dele para achar a cidade).
    if (window._pSalvarProdutos) { try { await window._pSalvarProdutos; } catch (e) {} }
    const r = await window._sb.rpc('estoque_aplicar', { p_itens: itens });
    if (r.error) {
        _estRestaurar();
        const msg = _estMsgErro(r.error);
        alert('⚠️ ' + msg);
        throw new Error(msg);
    }
    try { await _estoqueRecarregarIds(afetados); }
    catch (e) { console.warn('[Estoque] releitura falhou:', e); }
    return r.data;
}
// Atualização incremental: traz só o que mudou no servidor (CRM ou outro aparelho).
let _sincronizando = false;
const _CHAVES_SYNC = ['produtos', 'vendas', 'estoque', 'fin-movs', 'fin-caixas', 'lojas'];
async function _atualizarDoServidor(chaves) {
    if (!_dbPronto || _sincronizando || !window._SB_AUTH || !window._SB_AUTH.token) return;
    _sincronizando = true;
    const mudou = {};
    try {
        for (const chave of (chaves || _CHAVES_SYNC)) {
            const schema = _SCHEMA[chave];
            if (!schema || schema.prefixo) continue;
            const t = schema.tabela;
            if (!_ultimoSync[t]) continue;
            const desde = new Date(new Date(_ultimoSync[t]).getTime() - 5 * 60000).toISOString();
            let rows;
            try { rows = await _sbFetchTudo(t, 'atualizado_em=gt.' + encodeURIComponent(desde), 'atualizado_em.asc,id.asc'); }
            catch (e) { continue; }
            if (!rows || !rows.length) continue;
            _marcarSync(t, rows);
            if (schema.tipo === 'array') {
                const arr = Array.isArray(_db[chave]) ? _db[chave] : [];
                rows.forEach(r => {
                    const d = r.dados; if (!d) return;
                    const id = String(d.id != null ? d.id : r.id);
                    if (_snapIgual(chave, id, d)) return;
                    const idx = arr.findIndex(x => x && String(x.id) === id);
                    if (idx >= 0) {
                        if (!_snapIgual(chave, id, arr[idx])) return; // alterado aqui e ainda não salvo: mantém o local
                        arr[idx] = d;
                    } else {
                        arr.push(d);
                    }
                    _snapPut(chave, id, d);
                    mudou[chave] = 1;
                });
                _db[chave] = arr;
            } else if (schema.tipo === 'dict') {
                const obj = (_db[chave] && typeof _db[chave] === 'object') ? _db[chave] : {};
                rows.forEach(r => {
                    const k = String(r.id);
                    if (_snapIgual(chave, k, r.dados)) return;
                    if (k in obj && !_snapIgual(chave, k, obj[k])) return;
                    obj[k] = r.dados;
                    _snapPut(chave, k, r.dados);
                    mudou[chave] = 1;
                });
                _db[chave] = obj;
            }
            try { _lsSet(chave, JSON.stringify(_db[chave])); } catch (e) {}
        }
    } finally { _sincronizando = false; }
    if (mudou['vendas']) _processarVendasPendentes();
    if (Object.keys(mudou).length) _rerenderAposSync(mudou);
}
function _rerenderAposSync(mudou) {
    // Não redesenha com modal aberto ou com o usuário digitando.
    const ativo = document.activeElement;
    if (ativo && /INPUT|TEXTAREA|SELECT/.test(ativo.tagName)) return;
    if (document.querySelector('.modal-estoque.show')) return;
    try { if ((mudou.estoque || mudou.produtos) && typeof atualizarEstoque === 'function') atualizarEstoque(); } catch (e) {}
    try { if (mudou.vendas && typeof atualizarListaVendas === 'function') atualizarListaVendas(); } catch (e) {}
    try { if ((mudou.produtos || mudou.estoque) && typeof atualizarListaProdutos === 'function') atualizarListaProdutos(); } catch (e) {}
}
// Vendas feitas no CRM chegam com pendenteFinanceiro: o Analytics lança no caixa
// (mesma regra da venda feita aqui). Só um aparelho "pega" cada venda.
let _processandoPend = false;
async function _processarVendasPendentes() {
    if (_processandoPend || !_dbPronto) return;
    _processandoPend = true;
    try {
        const vendas = _ler('vendas') || [];
        for (const v of vendas.filter(x => x && x.pendenteFinanceiro === true)) {
            let pegou = false;
            try {
                const r = await window._sb.rpc('venda_financeiro_claim', { p_id: Number(v.id) });
                if (r.error) throw r.error;
                pegou = r.data === true;
            } catch (e) { console.warn('[CRM→Analytics] venda pendente:', e); continue; }
            delete v.pendenteFinanceiro;
            v.financeiroEm = new Date().toISOString();
            _snapPut('vendas', v.id, v);
            if (pegou) {
                try { await registrarEntradaFinanceira(v, v.caixaId || null); }
                catch (e) { console.error('[CRM→Analytics] caixa da venda', v.id, e); }
            }
        }
    } finally { _processandoPend = false; }
}
// ═══ v2026.12.01.05 — Lojas × cidades atendidas (tabela loja_cidades, a mesma do CRM) ═══
window._lojaCidades = [];
async function _carregarLojaCidades() {
    try { window._lojaCidades = (await _sbFetch('loja_cidades', { query: '?select=loja_id,cidade_id' })) || []; }
    catch (e) { window._lojaCidades = []; }
}
function _estNomeLojaProduto(prodId) {
    const e = _estLinha(prodId);
    if (e && e.loja) return e.loja;
    const prod = (_ler('produtos') || []).find(p => String(p.id) === String(prodId));
    if (!prod) return '';
    const l = (_ler('lojas') || []).find(x => String(x.id) === String(prod.loja) || x.nome === prod.loja);
    return l ? l.nome : '';
}
// v2026.12.02.02 — tudo pela loja: cada negócio do CRM aponta para uma loja (crm_negocio_loja; edita-se no CRM › Negócios › Catálogo)
window._negocioLoja = [];
async function _carregarNegocioLoja() {
    try { window._negocioLoja = (await _sbFetch('crm_negocio_loja', { query: '?select=negocio,loja_id' })) || []; }
    catch (e) { window._negocioLoja = []; }
}
async function _carregarCidadesCRM() {
    try {
        const rows = await _sbFetch('crm_cidades', { query: '?select=id,nome,ordem&ativa=eq.true&order=ordem.asc' });
        window._cidadesCRM = rows || [];
    } catch (e) { window._cidadesCRM = []; }
}
let _estCanal = null;
function _ligarTempoRealEstoque() {
    try {
        if (_estCanal || !window._sb || !window._sb.channel) return;
        _estCanal = window._sb.channel('analytics-estoque')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'estoque' }, function (payload) {
                const row = payload && payload.new;
                if (!row || row.id == null || !row.dados) return;
                const est = _db['estoque'] || {};
                const k = String(row.id);
                if (k in est && !_snapIgual('estoque', k, est[k])) return;
                est[k] = row.dados; _db['estoque'] = est; _snapPut('estoque', k, row.dados);
                _marcarSync('estoque', [row]);
                _rerenderAposSync({ estoque: 1 });
            })
            .subscribe();
    } catch (e) { console.warn('[Estoque] tempo real indisponível:', e); }
}
document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') _atualizarDoServidor();
});
window.addEventListener('focus', function () { _atualizarDoServidor(); });
setInterval(function () { if (document.visibilityState === 'visible') _atualizarDoServidor(); }, 60000);
// Helpers de cidade para as telas de estoque e venda
function _estLinha(prodId) {
    const est = _ler('estoque') || {};
    const k = Object.keys(est).find(x => String(x) === String(prodId));
    return k !== undefined ? est[k] : null;
}
function _estPorCidade(prodId, cor) {
    const e = _estLinha(prodId);
    if (!e || !e.gerenciado) return null;
    if (cor && e.cores && e.cores[cor]) return e.cores[cor].por_cidade || [];
    return e.por_cidade || [];
}
function _estCidadeDaLoja(prodId) {
    const prod = (_ler('produtos') || []).find(p => String(p.id) === String(prodId));
    if (!prod) return null;
    const loja = (_ler('lojas') || []).find(l => String(l.id) === String(prod.loja) || l.nome === prod.loja);
    const nome = loja && loja.cidade ? String(loja.cidade).trim().toLowerCase() : '';
    if (!nome) return null;
    const c = (window._cidadesCRM || []).find(x => String(x.nome).trim().toLowerCase() === nome);
    return c ? c.id : null;
}
// Preenche um <select> de cidade. Retorna false (e esconde a caixa) quando o produto
// não está no estoque unificado.
function _estPreencherCidades(selectId, boxId, prodId, cor, tipo) {
    const sel = document.getElementById(selectId);
    const box = boxId ? document.getElementById(boxId) : null;
    if (!sel) return false;
    // v2026.12.01.05: o estoque é por LOJA (a loja do produto) — não se escolhe cidade.
    sel.innerHTML = '<option value="">—</option>';
    if (box) box.style.display = 'none';
    if (window._estPorLoja !== false) return false;
    const pc = _estPorCidade(prodId, cor);
    if (!pc || !(window._cidadesCRM || []).length) {
        sel.innerHTML = '<option value="">—</option>';
        if (box) box.style.display = 'none';
        return false;
    }
    if (box) box.style.display = '';
    const qtdDe = {};
    pc.forEach(x => { qtdDe[String(x.cidade_id)] = x.quantidade || 0; });
    let cidades = window._cidadesCRM.slice();
    if (tipo === 'saida') cidades = cidades.filter(c => (qtdDe[String(c.id)] || 0) > 0);
    let padrao = null;
    if (tipo === 'saida') {
        let max = -1;
        cidades.forEach(c => { const q = qtdDe[String(c.id)] || 0; if (q > max) { max = q; padrao = c.id; } });
    } else {
        padrao = _estCidadeDaLoja(prodId) || (pc[0] && pc[0].cidade_id) || (cidades[0] && cidades[0].id);
    }
    sel.innerHTML = cidades.length
        ? cidades.map(c => '<option value="' + c.id + '"' + (String(c.id) === String(padrao) ? ' selected' : '') + '>' +
            c.nome + ' (' + (qtdDe[String(c.id)] || 0) + ' un)</option>').join('')
        : '<option value="">Sem estoque em nenhuma cidade</option>';
    return true;
}
