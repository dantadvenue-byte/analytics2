// Estoque e variações


// ===== ESTOQUE =====
let produtoMovimentoId = null;
function atualizarEstoque() {
    let produtos = _ler('produtos') || [];
    let lojas = _ler('lojas') || [];
    let estoque = _ler('estoque') || {};

    // agrupar por loja
    const porLoja = {};
    lojas.forEach(l => { porLoja[String(l.id)] = { nome: l.nome, produtos: [] }; });

    produtos.forEach(prod => {
        const _lojaObj = lojas.find(l => String(l.id) === String(prod.loja) || (l.nome && l.nome === prod.loja));
        const lojaKey = _lojaObj ? String(_lojaObj.id) : String(prod.loja);
        if (porLoja[lojaKey]) {
            const chaveEst = Object.keys(estoque).find(k => String(k) === String(prod.id));
            const qtdEstoque = chaveEst !== undefined ? estoque[chaveEst].quantidade : prod.quantidade;
            const coresEstoque = chaveEst !== undefined ? (estoque[chaveEst].cores || {}) : {};
            porLoja[lojaKey].produtos.push({ ...prod, qtdEstoque, coresEstoque });
        }
    });

    // v2026.12.02.01 — filtros (loja, busca, status, ordem) e zerados/arquivados escondidos por padrão
    const _v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    const fLoja = _v('filtro-est-loja'), fBusca = (_v('filtro-est-busca') || '').trim().toLowerCase();
    const fStatus = _v('filtro-est-status'), fOrdem = _v('filtro-est-ordem') || 'nome';
    const selLoja = document.getElementById('filtro-est-loja');
    if (selLoja) {
        const opts = '<option value="">Todas as lojas</option>' + lojas.filter(l => !l.arquivada && porLoja[String(l.id)] && porLoja[String(l.id)].produtos.length)
            .sort((a, b) => String(a.nome).localeCompare(String(b.nome), 'pt-BR'))
            .map(l => '<option value="' + _esc(l.id) + '">' + _esc(l.nome) + '</option>').join('');
        if (selLoja.innerHTML !== opts) { selLoja.innerHTML = opts; selLoja.value = fLoja; }
    }
    const _q = p => parseInt(p.qtdEstoque) || 0;
    const _passa = p => {
        const q = _q(p);
        if (fBusca && String(p.nome || '').toLowerCase().indexOf(fBusca) < 0) return false;
        if (fStatus === 'zerado') return q <= 0;
        if (p.arquivado || q <= 0) return false;           // zerados e arquivados somem por padrão
        if (fStatus === 'critico') return q <= 3;
        if (fStatus === 'atencao') return q > 3 && q <= 10;
        if (fStatus === 'normal') return q > 10;
        return true;
    };
    const _ord = (a, b) => fOrdem === 'qtd_asc' ? _q(a) - _q(b)
        : fOrdem === 'qtd_desc' ? _q(b) - _q(a)
        : fOrdem === 'valor' ? (_q(b) * (b.precoVenda || 0)) - (_q(a) * (a.precoVenda || 0))
        : String(a.nome || '').localeCompare(String(b.nome || ''), 'pt-BR');
    let nMostrados = 0, nZerados = 0;

    let html = '';
    Object.entries(porLoja).forEach(([lojaKey, loja]) => {
        if (!loja.produtos.length) return;
        if (fLoja && String(fLoja) !== String(lojaKey)) return;

        let totalUnidades = 0, totalValor = 0;
        let rowsHtml = '';
        loja.produtos.forEach(prod => { totalUnidades += _q(prod); totalValor += (prod.precoVenda || 0) * _q(prod); if (!prod.arquivado && _q(prod) <= 0) nZerados++; });
        const visiveis = loja.produtos.filter(_passa).sort(_ord);
        if (!visiveis.length) return;
        nMostrados += visiveis.length;

        visiveis.forEach(prod => {

            const coresHtmlEstoque = _estVariacoesHtml(prod);

            rowsHtml += `
                        <div class="estoque-produto-row">
                            <div>
                                <div class="estoque-produto-nome">${prod.nome}</div>
                                
                                <div class="estoque-produto-sub">Compra: R$ ${(prod.precoCusto||prod.custoDireto||0).toFixed(2)} | Revenda: R$ ${prod.precoVenda.toFixed(2)}</div>
                                ${(() => {
                            const dias = prod.data ? Math.floor((new Date() - new Date(prod.data)) / (1000*60*60*24)) : 0;
                            const cor = dias <= 15 ? '#2e7d32' : dias <= 30 ? '#e65100' : '#c62828';
                            const emoji = dias <= 15 ? '🟢' : dias <= 30 ? '🟡' : '🔴';
                            return `<span style="display:inline-block;background:${cor}15;border:1px solid ${cor}40;color:${cor};padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;margin-top:4px;">${emoji} ${dias} dias em estoque</span>`;
                        })()}
                                ${(() => {
                            const vendas = _ler('vendas') || [];
                            const metricas = _ler('metricas') || [];
                            const vendasProd = vendas.filter(v => v.produtoId == prod.id || v.produtoNome === prod.nome);
                            const totalVendas = vendasProd.reduce((s, v) => s + (v.quantidade || 0), 0);
                            const lucroRealizado = vendasProd.reduce((s, v) => s + (v.lucroTotal || 0), 0);
                            const metricasProd = metricas.filter(m => m.produto === prod.nome || m.produto == prod.id);
                            const totalTrafego = metricasProd.reduce((s, m) => s + (parseFloat(m.trafego) || 0), 0);
                            if (!totalVendas && !totalTrafego) return '';
                            return `<div style="display:flex;gap:10px;margin-top:6px;flex-wrap:wrap;">
                                        ${totalVendas > 0 ? `<span style="font-size:11px;color:var(--green-light);font-weight:600;">✅ ${totalVendas} vendidos | Lucro: R$ ${lucroRealizado.toFixed(0)}</span>` : ''}
                                        ${totalTrafego > 0 ? `<span style="font-size:11px;color:#e65100;font-weight:600;">📢 Tráfego: R$ ${totalTrafego.toFixed(0)}</span>` : ''}
                                    </div>`;
                        })()}
                                ${coresHtmlEstoque}
                            </div>
                            <div class="estoque-col">
                                <div class="estoque-col-label">Total</div>
                                <div class="estoque-col-valor">${prod.qtdEstoque} un</div>
                            </div>
                            <div class="estoque-col">
                                <div class="estoque-col-label">Valor Total</div>
                                <div class="estoque-col-valor">R$ ${(prod.precoVenda * prod.qtdEstoque).toFixed(2)}</div>
                            </div>
                            <div style="display:flex;gap:6px;flex-direction:column;">
                                <button class="btn-success" style="padding:5px 10px;font-size:12px;" onclick="abrirModalEstoque(${prod.id},'${prod.nome}','entrada')">📥 Entrada Geral</button>
                                <button class="btn-danger" style="padding:5px 10px;font-size:12px;" onclick="abrirModalEstoque(${prod.id},'${prod.nome}','saida')">📤 Saída Geral</button>
                            </div>
                        </div>
                    `;
        });

        html += `
                    <div class="estoque-loja-card">
                        <div class="estoque-loja-title">
                            <span>🏪 ${loja.nome}</span>
                        </div>
                        ${rowsHtml}
                        <div class="estoque-total-loja">
                            <span>Total da Loja: ${totalUnidades} unidades</span>
                            <span>Valor em Estoque: R$ ${totalValor.toFixed(2)}</span>
                        </div>
                    </div>
                `;
    });

    document.getElementById('estoque-content').innerHTML = html || '<div class="no-data">' + (fBusca || fLoja || fStatus ? 'Nenhum produto com esses filtros' : 'Nenhum produto com estoque') + '</div>';
    const cnt = document.getElementById('filtro-est-count');
    if (cnt) cnt.textContent = nMostrados + ' produto' + (nMostrados === 1 ? '' : 's') + (fStatus !== 'zerado' && nZerados ? ' · ' + nZerados + ' zerado' + (nZerados === 1 ? '' : 's') + ' escondido' + (nZerados === 1 ? '' : 's') : '');
}
// ── v2026.12.01.04 — variações (cor/modelo) embaixo de cada produto na tela de Estoque ──
// Produto do estoque unificado sempre mostra todas as variações, inclusive "Sem cor"
// (o banco esconde a "Sem cor" quando ela é a única) e as que estão zeradas.
function _estVarLista(prodId) {
    const e = _estLinha(prodId);
    if (!e) return { gerenciado: false, lista: [] };
    const cores = e.cores || {};
    let lista = Object.keys(cores).map(n => ({
        nome: n, qtd: parseInt(cores[n].quantidade) || 0, hex: cores[n].hex || '#94a3b8',
        por_cidade: cores[n].por_cidade || [], geral: false
    }));
    if (e.gerenciado && !lista.length) {
        lista = [{ nome: 'Sem cor', qtd: parseInt(e.quantidade) || 0, hex: '#94a3b8', por_cidade: e.por_cidade || [], geral: true }];
    }
    lista.sort((a, b) => (a.nome === 'Sem cor') - (b.nome === 'Sem cor') || a.nome.localeCompare(b.nome, 'pt-BR'));
    return { gerenciado: !!e.gerenciado, lista };
}
function _estVariacoesHtml(prod) {
    const v = _estVarLista(prod.id);
    const pid = JSON.stringify(String(prod.id)).replace(/"/g, '&quot;');
    const pnome = JSON.stringify(String(prod.nome || '')).replace(/"/g, '&quot;');
    const chips = v.lista.map(c => {
        const cnome = JSON.stringify(c.nome).replace(/"/g, '&quot;');
        const cid = '';
        const ent = c.geral ? `abrirModalEstoque(${pid},${pnome},'entrada')` : `abrirModalCor(${pid},${cnome},'entrada')`;
        const sai = c.geral ? `abrirModalEstoque(${pid},${pnome},'saida')` : `abrirModalCor(${pid},${cnome},'saida')`;
        return `<div class="cor-estoque-item"${c.qtd ? '' : ' style="opacity:.55;"'}>
                        <span class="cor-badge" style="background:${_esc(c.hex)};"></span>
                        <span>${_esc(c.nome)}</span>
                        <strong style="color:var(--purple-light);">${c.qtd} un</strong>
                        ${cid ? '<span style="font-size:10px;color:var(--text-muted);">' + cid + '</span>' : ''}
                        <div class="cor-estoque-btns">
                            <button class="cor-estoque-btn cor-btn-entrada" title="Entrada" onclick="${ent}">+</button>
                            <button class="cor-estoque-btn cor-btn-saida" title="Saída" onclick="${sai}">−</button>
                        </div>
                    </div>`;
    }).join('');
    const btnNova = v.gerenciado
        ? `<button onclick="abrirModalVariacao(${pid})" style="background:transparent;border:1px dashed var(--purple-light);color:var(--purple-light);border-radius:20px;padding:4px 12px;font-size:12px;font-weight:600;cursor:pointer;">＋ Cor / variação</button>`
        : '';
    if (!chips && !btnNova) return '';
    return `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;">${chips}${btnNova}</div>`;
}
// Modal: criar uma cor/variação nova ou passar unidades de uma variação para outra
// (ex.: das 5 "Sem cor" em uma loja, 2 viram "Vermelha"). Tudo numa chamada só do
// estoque_aplicar, então ou grava tudo ou nada.
function abrirModalVariacao(prodId) {
    const prod = (_ler('produtos') || []).find(p => String(p.id) === String(prodId));
    if (!prod) return;
    const v = _estVarLista(prodId);
    const prev = document.getElementById('modal-variacao'); if (prev) prev.remove();
    const origens = v.lista.filter(c => c.qtd > 0);
    const st = 'width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 10px;border-radius:8px;font-family:inherit;font-size:13px;';
    const sugestoes = ['Preta','Branca','Cinza','Vermelha','Azul','Verde','Amarela','Rosa','Prata','Dourada'];
    const m = document.createElement('div');
    m.id = 'modal-variacao';
    m.className = 'modal-estoque show';
    m.innerHTML = `
                <div class="modal-estoque-content" style="max-width:460px;">
                    <div class="modal-header">
                        <div class="modal-title">🎨 Cor / variação — ${_esc(prod.nome)}</div>
                        <button class="modal-close" onclick="document.getElementById('modal-variacao').remove()">×</button>
                    </div>
                    <div class="form-group" style="margin-bottom:12px;">
                        <label>Nome da cor ou variação</label>
                        <input id="mvNome" list="mvSug" placeholder="Ex.: Vermelha, Preta, 1000W..." style="${st}">
                        <datalist id="mvSug">${v.lista.filter(c => c.nome !== 'Sem cor').map(c => '<option value="' + _esc(c.nome) + '">').join('')}${sugestoes.map(x => '<option value="' + x + '">').join('')}</datalist>
                        <div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Se o nome já existir, as unidades vão para essa variação.</div>
                    </div>
                    <div class="form-group" style="margin-bottom:12px;">
                        <label>Cor da bolinha</label>
                        <input id="mvHex" type="color" value="#7c3aed" style="width:60px;height:34px;padding:0;border:none;background:none;">
                    </div>
                    <div class="form-group" style="margin-bottom:12px;">
                        <label>De onde vêm as unidades</label>
                        <select id="mvOrigem" style="${st}">
                            ${origens.map((c, i) => '<option value="' + i + '"' + (c.nome === 'Sem cor' ? ' selected' : '') + '>Tirar de "' + _esc(c.nome) + '" (' + c.qtd + ' un)</option>').join('')}
                            <option value="entrada"${origens.length ? '' : ' selected'}>Entrada nova (compra / chegada)</option>
                        </select>
                    </div>
                    <div class="form-group" style="margin-bottom:12px;"><label>Quantidade</label><input id="mvQtd" type="number" min="1" value="1" style="${st}"></div>
                    <div style="font-size:11px;color:var(--text-muted);margin:-4px 0 12px;">🏪 Estoque da loja ${_esc(_estNomeLojaProduto(prodId) || '')}</div>
                    <div class="form-group" style="margin-bottom:14px;"><label>Observação (opcional)</label><input id="mvObs" style="${st}"></div>
                    <button class="btn-success" style="width:100%;padding:10px;" id="mvBtn" onclick="confirmarVariacao(${JSON.stringify(String(prodId)).replace(/"/g, '&quot;')})">Salvar</button>
                </div>`;
    document.body.appendChild(m);
    window._mvOrigens = origens;
    setTimeout(() => { const el = document.getElementById('mvNome'); if (el) el.focus(); }, 50);
}
async function confirmarVariacao(prodId) {
    const nome = (document.getElementById('mvNome').value || '').trim();
    const hex = document.getElementById('mvHex').value;
    const o = document.getElementById('mvOrigem').value;
    const qtd = parseInt(document.getElementById('mvQtd').value) || 0;
    const obs = (document.getElementById('mvObs').value || '').trim();
    if (!nome) { alert('Informe o nome da cor ou variação.'); return; }
    if (nome.toLowerCase() === 'sem cor') { alert('Escolha um nome diferente de "Sem cor".'); return; }
    if (qtd <= 0) { alert('Informe uma quantidade maior que zero.'); return; }
    const itens = [];
    if (o === 'entrada') {
        itens.push({ produto_id: String(prodId), cor: nome, hex, delta: qtd, motivo: 'entrada', obs: obs || null });
    } else {
        const orig = (window._mvOrigens || [])[parseInt(o)];
        if (!orig) { alert('Escolha de onde vêm as unidades.'); return; }
        if (orig.nome.toLowerCase() === nome.toLowerCase()) { alert('A origem e o destino são a mesma variação.'); return; }
        const disp = orig.qtd || 0;
        if (qtd > disp) { alert('"' + orig.nome + '" só tem ' + disp + ' un.'); return; }
        const txt = obs || ('Separado de "' + orig.nome + '" para "' + nome + '"');
        itens.push({ produto_id: String(prodId), cor: orig.geral ? null : orig.nome, delta: -qtd, motivo: 'ajuste', obs: txt });
        itens.push({ produto_id: String(prodId), cor: nome, hex, delta: qtd, motivo: 'ajuste', obs: txt });
    }
    const btn = document.getElementById('mvBtn');
    if (btn) { btn.disabled = true; btn.textContent = 'Salvando...'; }
    const r = await window._sb.rpc('estoque_aplicar', { p_itens: itens });
    if (r.error) {
        if (btn) { btn.disabled = false; btn.textContent = 'Salvar'; }
        alert('⚠️ ' + _estMsgErro(r.error));
        return;
    }
    try { await _estoqueRecarregarIds([String(prodId)]); } catch (e) { console.warn('[Estoque] releitura falhou:', e); }
    const m = document.getElementById('modal-variacao'); if (m) m.remove();
    atualizarEstoque();
    try { atualizarListaProdutos(); } catch (e) {}
}
function abrirModalEstoque(prodId, prodNome, tipo) {
    produtoMovimentoId = prodId;
    corMovimento = null;
    _estPreencherCidades('movCidade', 'movCidadeBox', prodId, null, tipo);
    document.getElementById('modalEstoqueTitulo').textContent = `${tipo === 'entrada' ? '📥 Entrada' : '📤 Saída'} — ${prodNome}`;
    document.getElementById('movTipo').value = tipo;
    document.getElementById('movQtd').value = '1';
    document.getElementById('movObs').value = '';
    document.getElementById('modalEstoque').classList.add('show');
}
function fecharModalEstoque() {
    document.getElementById('modalEstoque').classList.remove('show');
    produtoMovimentoId = null;
}
let corMovimento = null;
function abrirModalCor(prodId, nomeCor, tipo) {
    produtoMovimentoId = prodId;
    corMovimento = nomeCor;
    _estPreencherCidades('movCidade', 'movCidadeBox', prodId, nomeCor, tipo);
    document.getElementById('modalEstoqueTitulo').textContent = `${tipo === 'entrada' ? '📥 Entrada' : '📤 Saída'} — ${nomeCor}`;
    document.getElementById('movTipo').value = tipo;
    document.getElementById('movQtd').value = '1';
    document.getElementById('movObs').value = '';
    document.getElementById('modalEstoque').classList.add('show');
}
async function confirmarMovimento() {
    const tipo = document.getElementById('movTipo').value;
    const qtd = parseInt(document.getElementById('movQtd').value) || 0;
    const obs = document.getElementById('movObs').value;

    if (qtd <= 0) { alert('Informe uma quantidade válida'); return; }

    let estoque = { ...(_ler('estoque') || {}) };
    const produtos = _ler('produtos') || [];
    const prod = produtos.find(p => p.id == produtoMovimentoId);
    if (!prod) return;

    if (!estoque[produtoMovimentoId]) {
        estoque[produtoMovimentoId] = { quantidade: prod.quantidade, historico: [], cores: {} };
    }

    // movimentação por cor
    if (corMovimento) {
        const dadosCor = estoque[produtoMovimentoId].cores?.[corMovimento];
        if (!dadosCor) { alert('Cor não encontrada'); return; }
        if (tipo === 'saida' && qtd > dadosCor.quantidade) {
            alert(`Estoque insuficiente para ${corMovimento}! Disponível: ${dadosCor.quantidade}`); return;
        }
        dadosCor.quantidade = tipo === 'entrada' ? dadosCor.quantidade + qtd : dadosCor.quantidade - qtd;
        dadosCor.historico = dadosCor.historico || [];
        dadosCor.historico.push({ data: new Date().toLocaleDateString('pt-BR'), tipo, qtd, obs });
        // atualizar total geral somando todas as cores
        const totalCores = Object.values(estoque[produtoMovimentoId].cores).reduce((s, c) => s + c.quantidade, 0);
        estoque[produtoMovimentoId].quantidade = totalCores;
    } else {
        // movimentação geral (sem cor)
        const atual = estoque[produtoMovimentoId].quantidade;
        if (tipo === 'saida' && qtd > atual) { alert(`Estoque insuficiente! Disponível: ${atual}`); return; }
        estoque[produtoMovimentoId].quantidade = tipo === 'entrada' ? atual + qtd : atual - qtd;
        estoque[produtoMovimentoId].historico.push({ data: new Date().toLocaleDateString('pt-BR'), tipo, qtd, obs });
    }

    const _boxMov = document.getElementById('movCidadeBox');
    window._estHint = {
        cidade_id: (_boxMov && _boxMov.style.display !== 'none') ? (document.getElementById('movCidade').value || null) : null,
        cor: corMovimento || null,
        motivo: tipo === 'entrada' ? 'entrada' : 'saida',
        obs: obs || null
    };
    await _salvar('estoque', estoque);
    corMovimento = null;
    fecharModalEstoque();
    atualizarEstoque();
    atualizarListaProdutos();
}
