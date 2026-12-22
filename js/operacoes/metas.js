// Metas e ações por negócio

// ═══════════════════════════════════════════════════════════════
// METAS & AÇÕES POR NEGÓCIO
// - metas-lojas: {lojaId: {meta: 10, tipo: 'vendas'}} — meta única fixa
// - acoes-lojas: {lojaId: [{id, texto}]}              — templates de ações
// - acoes-check: {"lojaId-YYYY-MM": {acaoId: true}}   — check por mês
// ═══════════════════════════════════════════════════════════════

function _metasMesChave(lojaId, dataRef) {
    var d = dataRef || new Date();
    var ano = d.getFullYear();
    var mes = String(d.getMonth() + 1).padStart(2, '0');
    return String(lojaId) + '-' + ano + '-' + mes;
}
function _metasCalcularProgresso(lojaId, dataRef) {
    var d = dataRef || new Date();
    var ini = new Date(d.getFullYear(), d.getMonth(), 1);
    var fim = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    var vendas = _ler('vendas') || [];
    var produtos = _ler('produtos') || [];
    var caixas = _ler('fin-caixas') || [];
    var qtd = 0, faturamento = 0, lucroBruto = 0;
    vendas.forEach(function(v){
        if (!v.data) return;
        var dv = new Date(v.data + (String(v.data).length === 10 ? 'T12:00:00' : ''));
        if (dv < ini || dv > fim) return;
        var pertence = false;
        if (v.produtoId) {
            var p = produtos.find(function(pp){ return String(pp.id) === String(v.produtoId); });
            if (p && String(p.loja || p.lojaId) === String(lojaId)) pertence = true;
        }
        if (v.origem === 'livre' && v.caixaId) {
            var cx = caixas.find(function(c){ return String(c.id) === String(v.caixaId); });
            if (cx && String(cx.lojaId) === String(lojaId)) pertence = true;
        }
        if (!pertence) return;
        var q     = parseFloat(v.quantidade) || 1;
        var preco = parseFloat(v.precoFinal) || 0;
        var custo = parseFloat(v.custoUnitario) || 0;
        qtd         += q;
        faturamento += preco * q;
        lucroBruto  += (preco - custo) * q;
    });
    return { qtd: qtd, faturamento: faturamento, lucroBruto: lucroBruto };
}
function _metasRitmo(vendido, meta, dataRef) {
    if (!meta || meta <= 0) return null;
    var hoje = dataRef || new Date();
    var diaAtual  = hoje.getDate();
    var diasNoMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    var esperado  = meta * (diaAtual / diasNoMes);
    var pctReal   = (vendido / meta) * 100;
    var pctEsperado = (esperado / meta) * 100;
    var delta = pctReal - pctEsperado;
    var status, cor, icone;
    if (pctReal >= 100)      { status = 'Meta batida'; cor = '#34d399'; icone = '🎉'; }
    else if (delta >= 15)    { status = 'Vai ultrapassar'; cor = '#34d399'; icone = '🚀'; }
    else if (delta >= -5)    { status = 'No ritmo'; cor = '#fbbf24'; icone = '⚡'; }
    else if (delta >= -20)   { status = 'Um pouco abaixo'; cor = '#f97316'; icone = '⚠️'; }
    else                     { status = 'Muito atrás'; cor = '#ef4444'; icone = '🔻'; }
    return {
        status: status, cor: cor, icone: icone,
        vendido: vendido, meta: meta,
        esperado: Math.round(esperado * 10) / 10,
        delta: Math.round(delta * 10) / 10,
        pct: Math.round(pctReal * 10) / 10,
        pctEsperado: Math.round(pctEsperado * 10) / 10
    };
}
function _metasCorAcoes(pct) {
    if (pct >= 100) return '#34d399';
    if (pct >= 60)  return '#fbbf24';
    if (pct >= 30)  return '#f97316';
    return '#ef4444';
}
function _metasContarAcoes(lojaId, dataRef) {
    var acoesAll = _ler('acoes-lojas') || {};
    var checkAll = _ler('acoes-check') || {};
    var acoes = acoesAll[String(lojaId)] || [];
    var chave = _metasMesChave(lojaId, dataRef);
    var checks = checkAll[chave] || {};
    var feitas = 0;
    acoes.forEach(function(a){ if (checks[a.id]) feitas++; });
    return { feitas: feitas, total: acoes.length, pct: acoes.length ? (feitas / acoes.length * 100) : 0 };
}
// ─── Renderização da sub-aba em Gestão ───
function renderGsMetas() {
    var el = document.getElementById('gs-metas');
    if (!el) return;
    var lojas = _ler('lojas') || [];
    var metas = _ler('metas-lojas') || {};
    var acoes = _ler('acoes-lojas') || {};

    if (!lojas.length) {
        el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:#7a7a96;">' +
            '<div style="font-size:38px;margin-bottom:8px;">🏪</div>' +
            '<div style="font-size:14px;font-weight:600;color:#b4b4cc;margin-bottom:4px;">Nenhuma loja cadastrada</div>' +
            '<div style="font-size:12px;">Cadastre uma loja em Gestão → Lojas</div>' +
        '</div>';
        return;
    }

    var html =
        '<div style="margin-bottom:20px;">' +
            '<div style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.01em;">🎯 Metas & Ações</div>' +
            '<div style="font-size:12px;color:#b4b4cc;margin-top:3px;">Meta de vendas mensal + checklist de ações por negócio. Ações reiniciam dia 1 de cada mês.</div>' +
        '</div>';

    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px;">';

    lojas.forEach(function(loja){
        var lid = String(loja.id);
        var metaObj  = metas[lid] || {};
        // 3 metas: qtd, faturamento, lucro bruto
        var metaQtd   = parseInt(metaObj.unidades || metaObj.meta) || 0;
        var metaFat   = parseFloat(metaObj.faturamento) || 0;
        var metaLucro = parseFloat(metaObj.lucro) || 0;
        var prog      = _metasCalcularProgresso(lid);
        var ritmoQtd   = _metasRitmo(prog.qtd, metaQtd);
        var ritmoFat   = _metasRitmo(prog.faturamento, metaFat);
        var ritmoLucro = _metasRitmo(prog.lucroBruto, metaLucro);
        var acoesLoja = acoes[lid] || [];
        var contAc   = _metasContarAcoes(lid);
        var corAcoes = _metasCorAcoes(contAc.pct);
        var temAlgumaMeta = metaQtd > 0 || metaFat > 0 || metaLucro > 0;

        html +=
            '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.7), rgba(19,19,38,0.6));border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:16px 18px;">' +
                // Header
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">' +
                    '<div style="min-width:0;flex:1;">' +
                        '<div style="font-size:15px;font-weight:700;color:#fff;letter-spacing:-0.01em;">' + loja.nome + '</div>' +
                        (loja.cidade ? '<div style="font-size:10px;color:#7a7a96;font-weight:500;margin-top:2px;">📍 ' + loja.cidade + '</div>' : '') +
                    '</div>' +
                '</div>' +

                // Bloco das 3 metas
                '<div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:10px;padding:11px 12px;margin-bottom:12px;">' +
                    '<div style="font-size:10px;color:#7a7a96;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:10px;">🎯 Metas mensais</div>' +

                    // Meta QTD
                    _metaLinha({
                        icone: '🔢',
                        label: 'Quantidade',
                        unidade: 'un',
                        valorReal: prog.qtd,
                        meta: metaQtd,
                        campo: 'unidades',
                        lid: lid,
                        ritmo: ritmoQtd,
                        isMoeda: false
                    }) +

                    // Meta FAT
                    _metaLinha({
                        icone: '💰',
                        label: 'Faturamento',
                        unidade: 'R$',
                        valorReal: prog.faturamento,
                        meta: metaFat,
                        campo: 'faturamento',
                        lid: lid,
                        ritmo: ritmoFat,
                        isMoeda: true
                    }) +

                    // Meta LUCRO
                    _metaLinha({
                        icone: '💎',
                        label: 'Lucro bruto',
                        unidade: 'R$',
                        valorReal: prog.lucroBruto,
                        meta: metaLucro,
                        campo: 'lucro',
                        lid: lid,
                        ritmo: ritmoLucro,
                        isMoeda: true
                    }) +

                    (!temAlgumaMeta ? '<div style="font-size:10px;color:#7a7a96;text-align:center;margin-top:6px;">Defina uma ou mais metas nos campos acima.</div>' : '') +
                '</div>' +

                // Ações
                '<div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                        '<label style="font-size:10px;color:#7a7a96;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;">✅ Ações do mês' + (acoesLoja.length > 0 ? ' · <span style="color:' + corAcoes + ';">' + contAc.feitas + '/' + contAc.total + '</span>' : '') + '</label>' +
                        '<button onclick="metasAdicionarAcao(\'' + lid + '\')" style="background:rgba(52,211,153,0.10);border:1px solid rgba(52,211,153,0.30);color:#34d399;padding:4px 10px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px;font-weight:700;">+ Adicionar</button>' +
                    '</div>' +
                    (acoesLoja.length === 0 ? (
                        '<div style="font-size:11px;color:#7a7a96;padding:8px 10px;background:rgba(255,255,255,0.02);border:1px dashed rgba(255,255,255,0.08);border-radius:8px;text-align:center;">Nenhuma ação. Adicione o que você precisa fazer pra bater a meta.</div>'
                    ) : (
                        '<div style="display:flex;flex-direction:column;gap:4px;">' +
                            acoesLoja.map(function(a){
                                var chave = _metasMesChave(lid);
                                var checkAll = _ler('acoes-check') || {};
                                var feita = !!(checkAll[chave] && checkAll[chave][a.id]);
                                return '<div style="display:flex;align-items:center;gap:8px;background:rgba(255,255,255,0.02);padding:7px 9px;border-radius:7px;font-size:12px;">' +
                                    '<input type="checkbox" ' + (feita ? 'checked' : '') + ' onchange="metasToggleAcao(\'' + lid + '\', \'' + a.id + '\')" style="cursor:pointer;accent-color:#34d399;flex-shrink:0;">' +
                                    '<span style="flex:1;color:' + (feita ? '#7a7a96' : '#e4e4ea') + ';' + (feita ? 'text-decoration:line-through;' : '') + '">' + a.texto + '</span>' +
                                    '<button onclick="metasRemoverAcao(\'' + lid + '\', \'' + a.id + '\')" style="background:none;border:none;color:#4a4d60;cursor:pointer;font-size:14px;padding:0 4px;" title="Remover">×</button>' +
                                '</div>';
                            }).join('') +
                        '</div>'
                    )) +
                '</div>' +
            '</div>';
    });

    html += '</div>';
    el.innerHTML = html;
}
// Renderiza uma linha de meta (usado internamente por renderGsMetas)
function _metaLinha(cfg) {
    var pct = cfg.meta > 0 ? Math.min(100, (cfg.valorReal / cfg.meta) * 100) : 0;
    var corBarra = cfg.ritmo ? cfg.ritmo.cor : '#7a7a96';
    var fmtReal = cfg.isMoeda
        ? 'R$ ' + Math.round(cfg.valorReal).toLocaleString('pt-BR')
        : String(cfg.valorReal);
    var placeholderInput = cfg.isMoeda ? '0' : '0';
    var passoInput = cfg.isMoeda ? '100' : '1';

    var html = '<div style="margin-bottom:10px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px;">' +
            '<label style="font-size:10px;color:#b4b4cc;font-weight:600;flex:1;">' + cfg.icone + ' ' + cfg.label + '</label>' +
            '<input type="number" min="0" step="' + passoInput + '" value="' + (cfg.meta || '') + '" placeholder="' + placeholderInput + '" ' +
                'onchange="metasSalvarCampo(\'' + cfg.lid + '\', \'' + cfg.campo + '\', this.value)" ' +
                'style="width:110px;background:var(--bg-surface);border:1px solid var(--border);color:#fff;padding:4px 8px;border-radius:6px;font-family:JetBrains Mono,monospace;font-size:12px;font-weight:700;text-align:right;">' +
        '</div>';

    if (cfg.meta > 0) {
        html +=
            '<div style="display:flex;justify-content:space-between;font-size:10px;color:#b4b4cc;margin-bottom:3px;">' +
                '<span>Realizado: <b style="color:#fff;font-family:JetBrains Mono,monospace;">' + fmtReal + '</b></span>' +
                (cfg.ritmo ? '<span style="color:' + cfg.ritmo.cor + ';font-weight:700;">' + cfg.ritmo.icone + ' ' + cfg.ritmo.pct.toFixed(0) + '%</span>' : '<span style="color:#7a7a96;">—</span>') +
            '</div>' +
            '<div style="height:4px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                '<div style="height:100%;background:' + corBarra + ';border-radius:99px;width:' + pct + '%;box-shadow:0 0 4px ' + corBarra + ';transition:width 0.3s;"></div>' +
            '</div>';
    }
    html += '</div>';
    return html;
}
// ─── Salvar campo genérico (unidades/faturamento/lucro) ───
async function metasSalvarCampo(lojaId, campo, valor) {
    var metas = _ler('metas-lojas') || {};
    var v = parseFloat(valor) || 0;
    if (!metas[lojaId]) metas[lojaId] = {};
    metas[lojaId][campo] = v;
    // Compatibilidade: unidades = meta
    if (campo === 'unidades') metas[lojaId].meta = v;
    await _salvar('metas-lojas', metas);
    renderGsMetas();
    if (typeof renderROCE === 'function' && document.getElementById('analise-roce')?.style.display !== 'none') {
        try { renderROCE(); } catch(e){}
    }
}
async function metasAdicionarAcao(lojaId) {
    var texto = prompt('Descreva a ação (ex: "Postar 3 anúncios por semana"):');
    if (!texto || !texto.trim()) return;
    var acoes = _ler('acoes-lojas') || {};
    if (!acoes[lojaId]) acoes[lojaId] = [];
    acoes[lojaId].push({
        id: String(Date.now() + Math.floor(Math.random() * 1000)),
        texto: texto.trim(),
        criadoEm: new Date().toISOString()
    });
    await _salvar('acoes-lojas', acoes);
    renderGsMetas();
}
async function metasToggleAcao(lojaId, acaoId) {
    var checkAll = _ler('acoes-check') || {};
    var chave = _metasMesChave(lojaId);
    if (!checkAll[chave]) checkAll[chave] = {};
    if (checkAll[chave][acaoId]) delete checkAll[chave][acaoId];
    else checkAll[chave][acaoId] = true;
    await _salvar('acoes-check', checkAll);
    renderGsMetas();
    // Atualiza ROCE também
    if (typeof renderROCE === 'function' && document.getElementById('analise-roce')?.style.display !== 'none') {
        try { renderROCE(); } catch(e){}
    }
}
async function metasRemoverAcao(lojaId, acaoId) {
    if (!confirm('Remover esta ação? (também remove os checks dela)')) return;
    var acoes = _ler('acoes-lojas') || {};
    if (acoes[lojaId]) {
        acoes[lojaId] = acoes[lojaId].filter(function(a){ return String(a.id) !== String(acaoId); });
        await _salvar('acoes-lojas', acoes);
    }
    // Remove checks correspondentes de todos os meses
    var checkAll = _ler('acoes-check') || {};
    var mudou = false;
    Object.keys(checkAll).forEach(function(k){
        if (k.startsWith(String(lojaId) + '-') && checkAll[k][acaoId]) {
            delete checkAll[k][acaoId];
            mudou = true;
        }
    });
    if (mudou) await _salvar('acoes-check', checkAll);
    renderGsMetas();
}
