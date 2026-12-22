// Registro e análise de métricas de anúncio


// ===== MÉTRICAS =====
async function salvarMetrica() {
    const data = document.getElementById('metricaData').value;
    const loja = document.getElementById('metricaLoja').value;
    const produto = document.getElementById('metricaProduto').value;
    const anuncio = document.getElementById('metricaAnuncio').value;
    const trafego = parseFloat(document.getElementById('metricaTrafego').value) || 0;
    
    if (!data || !loja || !produto || trafego === 0) {
        mostrarMensagem('mensagem-metrica', 'Preencha Data, Loja, Produto e Tráfego', 'error');
        return;
    }
    
    const _leads  = parseInt(document.getElementById('metricaEtapa1')?.value) || 0;
    const _vendas = parseInt(document.getElementById('metricaVendas')?.value)  || 0;
    const metrica = {
        id: Date.now(),
        data,
        loja,
        produto,
        produtoId: (_ler('produtos')||[]).find(p=>p.nome===produto)?.id || null,
        anuncio,
        playbook: document.getElementById('metricaPlaybook')?.value || null,
        trafego,
        gasto_ads:   trafego,
        leads:       _leads,
        vendas_met:  _vendas,
        cpl:         _leads  > 0 ? trafego / _leads  : 0,
        cpv:         _vendas > 0 ? trafego / _vendas : 0,
        taxa_conv:   _leads  > 0 ? (_vendas / _leads * 100).toFixed(1) : 0,
        impressoes: parseInt(document.getElementById('metricaImpressoes')?.value) || 0,
        cliques:    parseInt(document.getElementById('metricaCliques')?.value)    || 0,
        etapas: [
            parseInt(document.getElementById('metricaEtapa1').value) || 0,
            parseInt(document.getElementById('metricaEtapa2').value) || 0,
            parseInt(document.getElementById('metricaEtapa3').value) || 0,
            parseInt(document.getElementById('metricaEtapa4').value) || 0,
            parseInt(document.getElementById('metricaEtapa5').value) || 0,
            parseInt(document.getElementById('metricaEtapa6').value) || 0,
            parseInt(document.getElementById('metricaEtapa7').value) || 0
        ]
    };
    
    const metricas = [...(_ler('metricas') || []), metrica];
    await _salvar('metricas', metricas);
    
    mostrarMensagem('mensagem-metrica', '✓ Semana registrada!', 'success');
    limparMetrica();
    atualizarListaProdutos();
    atualizarHistoricoMetricas();
}

function limparMetrica() {
    document.getElementById('metricaData').valueAsDate = new Date();
    document.getElementById('metricaLoja').value = '';
    document.getElementById('metricaProduto').value = '';
    document.getElementById('metricaAnuncio').value = '';
    if (document.getElementById('metricaPlaybook')) document.getElementById('metricaPlaybook').innerHTML = '<option value="">-- Selecione um produto primeiro --</option>';
    document.getElementById('metricaTrafego').value = '';
    document.getElementById('metricaImpressoes').value = '';
    document.getElementById('metricaCliques').value = '';
    for (let i = 1; i <= 7; i++) {
        document.getElementById(`metricaEtapa${i}`).value = '';
    }
    const elVendas = document.getElementById('metricaVendas'); if(elVendas) elVendas.value='';
    ['kpiCPM','kpiCTR','kpiCPC','kpiCPL','kpiCPV','kpiConv'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '—';
    });
}
// Metas: % máxima que pode PARAR em cada etapa
const METAS_FUNIL = {
    saudacao:     { max: 20, label: 'Saudação' },
    qualificacao: { max: 25, label: 'Qualificação' },
    apresentacao: { max: 20, label: 'Apresentação' },
    oferta:       { max: 35, label: 'Oferta' },
    visita:       { max: 50, label: 'Visita' },
    conversao:    { min: 8,  label: 'Taxa de Conversão' }
};
function calcularFunil() {
    calcularKPIs();

    const chegada = parseInt(document.getElementById('metricaEtapa1').value) || 0;
    if (chegada === 0) { document.getElementById('funil-preview').style.display = 'none'; return; }

    const pSaudacao    = parseInt(document.getElementById('metricaEtapa2').value) || 0;
    const pQualif      = parseInt(document.getElementById('metricaEtapa3').value) || 0;
    const pApres       = parseInt(document.getElementById('metricaEtapa4').value) || 0;
    const pOferta      = parseInt(document.getElementById('metricaEtapa5').value) || 0;
    const pVisita      = parseInt(document.getElementById('metricaEtapa6').value) || 0;
    const vendidos     = parseInt(document.getElementById('metricaEtapa7').value) || 0;

    // Calcular quem avançou em cada etapa
    const avancouSaudacao    = chegada - pSaudacao;
    const avancouQualif      = avancouSaudacao - pQualif;
    const avancouApres       = avancouQualif - pApres;
    const avancouOferta      = avancouApres - pOferta;
    const avancouVisita      = avancouOferta - pVisita;

    // % que parou em cada etapa (em relação à etapa anterior)
    const pctParouSaudacao    = chegada > 0 ? (pSaudacao / chegada * 100) : 0;
    const pctParouQualif      = avancouSaudacao > 0 ? (pQualif / avancouSaudacao * 100) : 0;
    const pctParouApres       = avancouQualif > 0 ? (pApres / avancouQualif * 100) : 0;
    const pctParouOferta      = avancouApres > 0 ? (pOferta / avancouApres * 100) : 0;
    const pctParouVisita      = avancouOferta > 0 ? (pVisita / avancouOferta * 100) : 0;
    const taxaConversao       = chegada > 0 ? (vendidos / chegada * 100) : 0;

    const etapas = [
        { label: 'Chegada',       total: chegada,        parou: 0,         avancou: chegada,        pctParou: 0,              meta: null,                           cor: '#203864' },
        { label: 'Saudação',      total: avancouSaudacao, parou: pSaudacao, avancou: avancouSaudacao, pctParou: pctParouSaudacao, meta: METAS_FUNIL.saudacao.max,    cor: '#1976d2' },
        { label: 'Qualificação',  total: avancouQualif,   parou: pQualif,   avancou: avancouQualif,   pctParou: pctParouQualif,   meta: METAS_FUNIL.qualificacao.max, cor: '#1565c0' },
        { label: 'Apresentação',  total: avancouApres,    parou: pApres,    avancou: avancouApres,    pctParou: pctParouApres,    meta: METAS_FUNIL.apresentacao.max, cor: '#0d47a1' },
        { label: 'Oferta',        total: avancouOferta,   parou: pOferta,   avancou: avancouOferta,   pctParou: pctParouOferta,   meta: METAS_FUNIL.oferta.max,       cor: '#1a237e' },
        { label: 'Visita',        total: avancouVisita,   parou: pVisita,   avancou: avancouVisita,   pctParou: pctParouVisita,   meta: METAS_FUNIL.visita.max,       cor: '#311b92' },
        { label: 'Vendido 🎉',   total: vendidos,         parou: 0,         avancou: vendidos,        pctParou: 0,              meta: null,                           cor: '#2e7d32' },
    ];

    let barrasHtml = '';
    etapas.forEach((e, i) => {
        const largura = chegada > 0 ? Math.max((e.total / chegada) * 100, 3) : 3;
        let statusHtml = '';

        if (i > 0 && i < 6 && e.meta !== null) {
            const acimaDaMeta = e.pctParou > e.meta;
            const corStatus = acimaDaMeta ? '#c62828' : '#2e7d32';
            const emoji = acimaDaMeta ? '🔴' : '🟢';
            statusHtml = `<span style="font-size:11px;color:${corStatus};font-weight:600;margin-left:6px;">${emoji} ${e.pctParou.toFixed(0)}% param (meta: <${e.meta}%)</span>`;
        }

        barrasHtml += `
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
                        <div style="width:100px;font-size:12px;color:#666;flex-shrink:0;">${e.label}</div>
                        <div style="flex:1;background:#e0e0e0;border-radius:4px;height:24px;position:relative;">
                            <div style="width:${largura}%;background:${e.pctParou > (e.meta||999) ? '#ef9a9a' : e.cor};height:100%;border-radius:4px;display:flex;align-items:center;padding-left:8px;">
                                <span style="font-size:11px;font-weight:700;color:white;">${e.total}</span>
                            </div>
                        </div>
                        ${i > 0 && i < 6 ? `<div style="width:30px;font-size:11px;color:#999;flex-shrink:0;">-${e.parou}</div>` : '<div style="width:30px;"></div>'}
                        ${statusHtml}
                    </div>`;
    });

    // Taxa de conversão
    const metaConversao = METAS_FUNIL.conversao.min;
    const corConversao = taxaConversao >= metaConversao ? '#2e7d32' : taxaConversao >= metaConversao * 0.6 ? '#e65100' : '#c62828';
    const emojiConversao = taxaConversao >= metaConversao ? '🟢' : taxaConversao >= metaConversao * 0.6 ? '🟡' : '🔴';

    document.getElementById('funil-barras').innerHTML = barrasHtml;
    document.getElementById('funil-conversao').innerHTML = `
                ${emojiConversao} Taxa de Conversão: <span style="color:${corConversao};">${taxaConversao.toFixed(1)}%</span>
                &nbsp;|&nbsp; Meta: ≥${metaConversao}%
                &nbsp;|&nbsp; <span style="color:#666;font-weight:400;">${vendidos} venda(s) de ${chegada} leads</span>
            `;
    document.getElementById('funil-preview').style.display = 'block';
}
function calcularKPIs() {
    const trafego   = parseFloat(document.getElementById('metricaTrafego')?.value)    || 0;
    const impressoes= parseInt(document.getElementById('metricaImpressoes')?.value)   || 0;
    const cliques   = parseInt(document.getElementById('metricaCliques')?.value)      || 0;
    const leads     = parseInt(document.getElementById('metricaEtapa1')?.value)       || 0;
    const vendas    = parseInt(document.getElementById('metricaVendas')?.value)       || 0;

    const cpm  = impressoes > 0 ? (trafego / impressoes * 1000) : 0;
    const ctr  = impressoes > 0 ? (cliques / impressoes * 100)  : 0;
    const cpc  = cliques    > 0 ? (trafego / cliques)           : 0;
    const cpl  = leads      > 0 ? (trafego / leads)             : 0;
    const cpv  = vendas     > 0 ? (trafego / vendas)            : 0;
    const conv = leads      > 0 ? (vendas  / leads  * 100)      : 0;

    const set = (id, val, cor) => { const el=document.getElementById(id); if(el){el.textContent=val;if(cor)el.style.color=cor;} };

    set('kpiCPM',  impressoes>0?`R$${cpm.toFixed(2)}`:'—', cpm>0?(cpm<=25?'var(--green)':cpm<=40?'var(--yellow)':'var(--red)'):null);
    set('kpiCTR',  impressoes>0?`${ctr.toFixed(2)}%`:'—',  ctr>0?(ctr>=2?'var(--green)':ctr>=1?'var(--yellow)':'var(--red)'):null);
    set('kpiCPC',  cliques>0?`R$${cpc.toFixed(2)}`:'—',    cpc>0?(cpc<=2?'var(--green)':cpc<=4?'var(--yellow)':'var(--red)'):null);
    set('kpiCPL',  leads>0?`R$${cpl.toFixed(2)}`:'—',      cpl>0?(cpl<=2?'var(--green)':cpl<=5?'var(--yellow)':'var(--red)'):null);
    set('kpiCPV',  vendas>0?`R$${cpv.toFixed(2)}`:'—',     cpv>0?(cpv<=50?'var(--green)':cpv<=100?'var(--yellow)':'var(--red)'):null);
    set('kpiConv', leads>0?`${conv.toFixed(1)}%`:'—',       conv>0?(conv>=5?'var(--green)':conv>=2?'var(--yellow)':'var(--red)'):null);
    set('kpiCPLStatus', leads>0&&vendas>0?`${vendas} venda${vendas!==1?'s':''} de ${leads} leads`:'', 'var(--text-dim)');
}
function atualizarPlaybooksPorProduto() {
    const prodNome = document.getElementById('metricaProduto').value;
    let playbooks = (_ler('playbooks') || []);
    let produtos = _ler('produtos') || [];
    const prod = produtos.find(p => p.nome === prodNome || p.id == prodNome);
    const select = document.getElementById('metricaPlaybook');
    if (!select) return;
    select.innerHTML = '<option value="">-- Selecione (opcional) --</option>';
    playbooks.filter(pb => pb.produto == prod?.id || pb.produto === prodNome).forEach(pb => {
        const opt = document.createElement('option');
        opt.value = pb.id;
        opt.textContent = pb.nome;
        select.appendChild(opt);
    });
}
function atualizarHistoricoMetricas() {
    const el = document.getElementById('historico-metricas');
    if (!el) return;
    let metricas = _ler('metricas') || [];
    let playbooks = _ler('playbooks') || [];

    const recentes = [...metricas].reverse().slice(0, 30);
    if (!recentes.length) { el.innerHTML = '<div class="no-data">Nenhum registro ainda</div>'; return; }

    let html = '';
    recentes.forEach(m => {
        const pb = playbooks.find(p => p.id == m.playbook);
        const cpl = m.etapas?.[0] > 0 ? `R$ ${(m.trafego / m.etapas[0]).toFixed(2)}` : '—';
        const ctr = m.impressoes > 0 ? `${(m.cliques / m.impressoes * 100).toFixed(2)}%` : '—';
        html += `
                    <div style="background:var(--bg-surface);padding:12px 16px;border-radius:8px;margin-bottom:8px;border:1px solid var(--border);border-left:3px solid var(--green);font-size:12px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <div style="flex:1;">
                                <span style="font-family:JetBrains Mono,monospace;color:var(--text-muted);font-size:11px;">${m.data}</span>
                                <strong style="color:var(--text-main);margin-left:8px;">${m.produto}</strong>
                                ${pb ? `<span style="background:rgba(41,182,246,0.1);color:var(--blue);padding:2px 8px;border-radius:10px;font-size:11px;margin-left:6px;">${pb.nome}</span>` : ''}
                                <br>
                                <span style="color:var(--text-muted);">
                                    Tráfego: R$ ${(m.trafego||0).toFixed(2)} | CPL: ${cpl} | CTR: ${ctr} |
                                    Leads: ${m.etapas?.[0]||0} → Vendidos: ${m.etapas?.[6]||0}
                                </span>
                            </div>
                            <div style="display:flex;gap:6px;flex-shrink:0;margin-left:12px;">
                                <button class="btn-info" onclick="abrirEditarMetrica(${m.id})" style="padding:5px 10px;font-size:11px;">✏️</button>
                                <button class="btn-danger" onclick="deletarMetrica(${m.id})" style="padding:5px 10px;font-size:11px;">🗑️</button>
                            </div>
                        </div>
                    </div>`;
    });
    el.innerHTML = html;
}
async function deletarMetrica(id) {
    if (!confirm('Deletar este registro?')) return;
    const metricas = (_ler('metricas') || []).filter(m => m.id !== id);
    await _salvar('metricas', metricas);
    atualizarHistoricoMetricas();
    atualizarListaProdutos();
}
function abrirEditarMetrica(id) {
    let metricas = _ler('metricas') || [];
    let playbooks = (_ler('playbooks') || []);
    let produtos  = _ler('produtos')  || [];
    const m = metricas.find(m => m.id === id);
    if (!m) return;

    const pbsDosProduto = playbooks.filter(pb => pb.produto == produtos.find(p => p.nome === m.produto)?.id);

    const html = `
                <div class="form-grid">
                    <div class="form-group"><label>Data *</label>
                        <input type="date" id="emData" value="${m.data}">
                    </div>
                    <div class="form-group"><label>Gasto em Tráfego (R$) *</label>
                        <input type="number" id="emTrafego" value="${m.trafego}" step="0.01">
                    </div>
                    <div class="form-group"><label>Impressões</label>
                        <input type="number" id="emImpressoes" value="${m.impressoes||0}">
                    </div>
                    <div class="form-group"><label>Cliques</label>
                        <input type="number" id="emCliques" value="${m.cliques||0}">
                    </div>
                </div>
                <div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin:12px 0 8px;">💬 Funil — Quantos pararam em cada etapa</div>
                <div class="form-grid">
                    <div class="form-group"><label>Chegada (leads)</label><input type="number" id="emE1" value="${m.etapas?.[0]||0}"></div>
                    <div class="form-group"><label>Parou Saudação</label><input type="number" id="emE2" value="${m.etapas?.[1]||0}"></div>
                    <div class="form-group"><label>Parou Qualif.</label><input type="number" id="emE3" value="${m.etapas?.[2]||0}"></div>
                    <div class="form-group"><label>Parou Apres.</label><input type="number" id="emE4" value="${m.etapas?.[3]||0}"></div>
                    <div class="form-group"><label>Parou Oferta</label><input type="number" id="emE5" value="${m.etapas?.[4]||0}"></div>
                    <div class="form-group"><label>Parou Visita</label><input type="number" id="emE6" value="${m.etapas?.[5]||0}"></div>
                    <div class="form-group"><label>Vendido 🎉</label><input type="number" id="emE7" value="${m.etapas?.[6]||0}"></div>
                </div>
                <div class="button-group" style="margin-top:16px;">
                    <button class="btn-primary" onclick="salvarEdicaoMetrica(${id})">💾 Salvar</button>
                    <button class="btn-secondary" onclick="fecharModalMetrica()">Cancelar</button>
                </div>
                <div id="msg-edit-metrica" style="margin-top:8px;"></div>
            `;

    document.getElementById('editMetricaFormContent').innerHTML = html;
    document.getElementById('modalEditMetrica').classList.add('show');
}
async function salvarEdicaoMetrica(id) {
    const metricas = [...(_ler('metricas') || [])];
    const idx = metricas.findIndex(m => m.id === id);
    if (idx === -1) return;

    const trafego = parseFloat(document.getElementById('emTrafego').value) || 0;
    if (trafego <= 0) {
        document.getElementById('msg-edit-metrica').innerHTML = '<div class="error-message">Informe o gasto em tráfego</div>';
        return;
    }

    metricas[idx] = {
        ...metricas[idx],
        data:       document.getElementById('emData').value,
        trafego,
        impressoes: parseInt(document.getElementById('emImpressoes').value) || 0,
        cliques:    parseInt(document.getElementById('emCliques').value) || 0,
        etapas: [
            parseInt(document.getElementById('emE1').value) || 0,
            parseInt(document.getElementById('emE2').value) || 0,
            parseInt(document.getElementById('emE3').value) || 0,
            parseInt(document.getElementById('emE4').value) || 0,
            parseInt(document.getElementById('emE5').value) || 0,
            parseInt(document.getElementById('emE6').value) || 0,
            parseInt(document.getElementById('emE7').value) || 0,
        ]
    };

    await _salvar('metricas', metricas);
    fecharModalMetrica();
    atualizarHistoricoMetricas();
    atualizarListaProdutos();
}
function fecharModalMetrica() {
    document.getElementById('modalEditMetrica').classList.remove('show');
}
// ═══════════════════════════════════════════════════
// MÉTRICA RÁPIDA
// ═══════════════════════════════════════════════════
function abrirMetricaRapida() {
    const modal = document.getElementById('modal-metrica-rapida');
    modal.style.display = 'flex';
    document.getElementById('mrData').valueAsDate = new Date();
    // Popular select de produtos
    const produtos = _ler('produtos') || [];
    const sel = document.getElementById('mrProduto');
    sel.innerHTML = '<option value="">-- Selecione --</option>' + produtos.map(p=>`<option value="${p.nome}">${p.nome}</option>`).join('');
    ['mrTrafego','mrLeads','mrVendidos','mrImpressoes'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
    document.getElementById('mr-cpl-preview').innerHTML = '';
    document.getElementById('msg-mr').innerHTML = '';
}
function fecharMetricaRapida() { document.getElementById('modal-metrica-rapida').style.display = 'none'; }
function calcularMrCpl() {
    const trafego = parseFloat(document.getElementById('mrTrafego')?.value) || 0;
    const leads   = parseInt(document.getElementById('mrLeads')?.value)   || 0;
    const el      = document.getElementById('mr-cpl-preview');
    if (!el) return;
    if (trafego > 0 && leads > 0) {
        const cpl = trafego / leads;
        const cor = cpl <= 2 ? 'var(--green-light)' : cpl <= 5 ? 'var(--yellow)' : 'var(--red)';
        el.innerHTML = `
                    <div style="display:flex;gap:16px;flex-wrap:wrap;">
                        <div><span style="color:var(--text-muted);font-size:11px;">CPL</span> <strong style="color:${cor};">R$ ${cpl.toFixed(2)}</strong></div>
                        <div><span style="color:var(--text-muted);font-size:11px;">Leads</span> <strong style="color:var(--text-main);">${leads}</strong></div>
                        <div><span style="color:var(--text-muted);font-size:11px;">Tráfego</span> <strong style="color:var(--text-main);">R$ ${trafego.toFixed(2)}</strong></div>
                    </div>`;
    } else { el.innerHTML = ''; }
}
async function salvarMetricaRapida() {
    const data     = document.getElementById('mrData')?.value;
    const produto  = document.getElementById('mrProduto')?.value;
    const trafego  = parseFloat(document.getElementById('mrTrafego')?.value) || 0;
    const leads    = parseInt(document.getElementById('mrLeads')?.value) || 0;
    const vendidos = parseInt(document.getElementById('mrVendidos')?.value) || 0;
    const impress  = parseInt(document.getElementById('mrImpressoes')?.value) || 0;
    if (!data || !produto || trafego <= 0 || leads <= 0) {
        mostrarMensagem('msg-mr','Preencha data, produto, tráfego e leads','error'); return;
    }
    // Monta etapas: [chegada, 0, 0, 0, 0, 0, vendidos]
    const etapas = [leads, 0, 0, 0, 0, 0, vendidos];
    const metricas = [...(_ler('metricas') || []), { id: Date.now(), data, produto, trafego, impressoes: impress, cliques: 0, etapas, playbook: '', anuncio: '', trafego_tipo: 'facebook' }];
    await _salvar('metricas', metricas);
    mostrarMensagem('msg-mr','✅ Métrica registrada!','success');
    gerarNotificacoes();
    setTimeout(() => fecharMetricaRapida(), 800);
}
// ═══════════════════════════════════════════════════
// ANÁLISE DE MÉTRICAS
// ═══════════════════════════════════════════════════
function mudarSubMet(btn) {
    document.querySelectorAll('[data-met-sub]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#metricas .sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(btn.dataset.metSub).style.display = 'block';
    if (btn.dataset.metSub === 'met-analise') {
        _popularSelectProdutosAnalise();
        renderAnaliseMetricas();
    }
}
function _popularSelectProdutosAnalise() {
    const produtos = _ler('produtos') || [];
    const sel = document.getElementById('metAnaliseProduto');
    if (!sel) return;
    const val = sel.value;
    sel.innerHTML = '<option value="">Todos os produtos</option>' +
        produtos.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    if (val) sel.value = val;
}
function renderAnaliseMetricas() {
    const metricas  = _ler('metricas')  || [];
    const vendas    = _ler('vendas')     || [];
    const produtos  = _ler('produtos')   || [];
    const hoje      = new Date(); hoje.setHours(23,59,59,999);
    const dias      = parseInt(document.getElementById('metAnalisePeriodo')?.value || 30);
    const corte     = new Date(hoje); corte.setDate(corte.getDate() - dias); corte.setHours(0,0,0,0);
    const prodFiltro= document.getElementById('metAnaliseProduto')?.value || '';
    const fonteFiltro=document.getElementById('metAnaliseFonte')?.value || '';

    // Filtrar métricas
    let mets = metricas.filter(m => {
        const d = new Date(m.data);
        return d >= corte && d <= hoje;
    });
    if (prodFiltro) mets = mets.filter(m => String(m.produtoId) === prodFiltro);
    if (fonteFiltro === 'facebook') mets = mets.filter(m => m.trafego_tipo === 'facebook' || m.origem === 'import_facebook');
    if (fonteFiltro === 'kommo')    mets = mets.filter(m => m.trafego_tipo === 'kommo'    || m.origem === 'import_kommo');
    if (fonteFiltro === 'manual')   mets = mets.filter(m => !m.origem);

    // Filtrar vendas no período
    let vends = vendas.filter(v => {
        const d = new Date(v.data);
        return d >= corte && d <= hoje;
    });
    if (prodFiltro) vends = vends.filter(v => String(v.produtoId) === prodFiltro);

    // ── Totais ──
    const totalGasto    = mets.reduce((s,m) => s + (m.gasto_ads || m.trafego || 0), 0);
    const totalLeads    = mets.reduce((s,m) => s + (m.leads || m.resultados || 0), 0);
    const totalImpress  = mets.reduce((s,m) => s + (m.impressoes || 0), 0);
    const totalCliques  = mets.reduce((s,m) => s + (m.cliques || 0), 0);
    const totalVendas   = vends.length;
    const totalReceita  = vends.reduce((s,v) => s + (v.precoFinal * v.quantidade || 0), 0);
    const totalLucro    = vends.reduce((s,v) => s + (v.lucroTotal || 0), 0);
    const cpl           = totalLeads > 0    ? totalGasto / totalLeads   : 0;
    const cpv           = totalVendas > 0   ? totalGasto / totalVendas  : 0;
    const taxaConv      = totalLeads > 0    ? (totalVendas / totalLeads) * 100 : 0;
    const roas          = totalGasto > 0    ? totalReceita / totalGasto  : 0;
    const ctr           = totalImpress > 0  ? (totalCliques / totalImpress) * 100 : 0;

    // ── KPIs ──
    const elKpis = document.getElementById('met-kpis');
    if (elKpis) {
        const kpis = [
            { icon:'💸', label:'Gasto em Ads',      v:`R$ ${totalGasto.toFixed(2)}`,          cor:'var(--red)',          bg:'rgba(255,77,77,0.06)'       },
            { icon:'👥', label:'Leads gerados',      v:totalLeads,                              cor:'var(--blue)',         bg:'var(--blue-bg)'             },
            { icon:'💰', label:'CPL',                v:cpl>0?`R$ ${cpl.toFixed(2)}`:'—',       cor:'#ffc107',             bg:'rgba(255,193,7,0.08)'       },
            { icon:'🛒', label:'Vendas',             v:totalVendas,                             cor:'var(--green)',        bg:'var(--green-bg)'            },
            { icon:'💳', label:'Custo por Venda',    v:cpv>0?`R$ ${cpv.toFixed(2)}`:'—',       cor:cpv<totalLucro/Math.max(totalVendas,1)?'var(--green)':'var(--red)', bg:'var(--bg-surface)' },
            { icon:'📈', label:'Taxa de Conversão',  v:taxaConv>0?`${taxaConv.toFixed(1)}%`:'—',cor:taxaConv>=3?'var(--green)':taxaConv>=1?'#ffc107':'var(--red)', bg:'var(--bg-surface)' },
            { icon:'🎯', label:'ROAS',               v:roas>0?`${roas.toFixed(2)}x`:'—',       cor:roas>=3?'var(--green)':roas>=1?'#ffc107':'var(--red)',  bg:'var(--bg-surface)' },
            { icon:'💚', label:'Receita',            v:`R$ ${totalReceita.toFixed(0)}`,         cor:'var(--green)',        bg:'var(--green-bg)'            },
            { icon:'⚡', label:'Lucro líquido',      v:`R$ ${totalLucro.toFixed(0)}`,           cor:totalLucro>0?'var(--green)':'var(--red)', bg:totalLucro>0?'var(--green-bg)':'rgba(255,77,77,0.06)' },
            { icon:'👁', label:'Impressões',         v:totalImpress>1000?`${(totalImpress/1000).toFixed(1)}k`:totalImpress, cor:'var(--text-muted)', bg:'var(--bg-surface)' },
            { icon:'🖱', label:'CTR',                v:ctr>0?`${ctr.toFixed(2)}%`:'—',         cor:ctr>=2?'var(--green)':'var(--text-muted)', bg:'var(--bg-surface)' },
            { icon:'💵', label:'Lucro - Ads',        v:`R$ ${(totalLucro-totalGasto).toFixed(0)}`, cor:(totalLucro-totalGasto)>0?'var(--green)':'var(--red)', bg:(totalLucro-totalGasto)>0?'var(--green-bg)':'rgba(255,77,77,0.06)' },
        ];
        elKpis.innerHTML = kpis.map(k => `
                    <div style="background:${k.bg};border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:18px;margin-bottom:4px;">${k.icon}</div>
                        <div style="font-size:18px;font-weight:800;color:${k.cor};">${k.v}</div>
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-top:2px;">${k.label}</div>
                    </div>`).join('');
    }

    // ── Ranking por produto ──
    const elRanking = document.getElementById('met-ranking');
    if (elRanking) {
        const porProd = {};
        mets.forEach(m => {
            const k = m.produtoId || m.produto || 'Sem produto';
            if (!porProd[k]) porProd[k] = { nome: m.produto || produtos.find(p=>String(p.id)===String(m.produtoId))?.nome || 'Sem produto', gasto:0, leads:0, impressoes:0, cliques:0 };
            porProd[k].gasto      += m.gasto_ads || m.trafego || 0;
            porProd[k].leads      += m.leads || m.resultados || 0;
            porProd[k].impressoes += m.impressoes || 0;
            porProd[k].cliques    += m.cliques || 0;
        });
        vends.forEach(v => {
            const k = v.produtoId || 'Sem produto';
            if (!porProd[k]) { const p = produtos.find(x=>String(x.id)===String(v.produtoId)); porProd[k] = { nome:p?.nome||'Sem produto', gasto:0, leads:0, impressoes:0, cliques:0, vendas:0, receita:0, lucro:0 }; }
            if (!porProd[k].vendas) porProd[k].vendas = 0;
            if (!porProd[k].receita) porProd[k].receita = 0;
            if (!porProd[k].lucro) porProd[k].lucro = 0;
            porProd[k].vendas  += 1;
            porProd[k].receita += v.precoFinal * v.quantidade || 0;
            porProd[k].lucro   += v.lucroTotal || 0;
        });

        const ranking = Object.values(porProd).sort((a,b) => (b.lucro||0)-(a.lucro||0));

        if (!ranking.length) {
            elRanking.innerHTML = '<div class="no-data">Nenhuma métrica no período selecionado.</div>';
        } else {
            const maxGasto = Math.max(...ranking.map(r=>r.gasto), 1);
            elRanking.innerHTML = `
                    <div class="form-section" style="padding:0;overflow:hidden;">
                        <div style="padding:12px 16px;background:var(--bg-hover);border-bottom:1px solid var(--border);font-size:13px;font-weight:700;color:var(--text-main);">🏆 Ranking por Produto</div>
                        <div style="overflow-x:auto;">
                        <table style="width:100%;border-collapse:collapse;font-size:12px;">
                            <thead><tr style="background:var(--bg-hover);">
                                <th style="padding:10px 14px;text-align:left;color:var(--text-dim);font-weight:600;">Produto</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Gasto Ads</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Leads</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">CPL</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Vendas</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Conv%</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Receita</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">Lucro</th>
                                <th style="padding:10px 14px;text-align:right;color:var(--text-dim);font-weight:600;">ROAS</th>
                            </tr></thead>
                            <tbody>
                            ${ranking.map((r,i) => {
                        const _cpl  = r.leads  > 0 ? r.gasto / r.leads  : 0;
                        const _conv = r.leads  > 0 ? ((r.vendas||0)/r.leads*100) : 0;
                        const _roas = r.gasto  > 0 ? (r.receita||0) / r.gasto : 0;
                        const _lucroLiq = (r.lucro||0) - r.gasto;
                        return `<tr style="border-top:1px solid var(--border);" onmouseover="this.style.background='var(--bg-hover)'" onmouseout="this.style.background=''">
                                    <td style="padding:10px 14px;font-weight:600;color:var(--text-main);">${i===0?'🥇 ':i===1?'🥈 ':i===2?'🥉 ':''}${r.nome}</td>
                                    <td style="padding:10px 14px;text-align:right;color:var(--red);">R$ ${r.gasto.toFixed(0)}</td>
                                    <td style="padding:10px 14px;text-align:right;color:var(--blue);">${r.leads}</td>
                                    <td style="padding:10px 14px;text-align:right;color:#ffc107;">${_cpl>0?'R$ '+_cpl.toFixed(2):'—'}</td>
                                    <td style="padding:10px 14px;text-align:right;color:var(--green);">${r.vendas||0}</td>
                                    <td style="padding:10px 14px;text-align:right;color:${_conv>=3?'var(--green)':_conv>=1?'#ffc107':'var(--red)'};">${_conv>0?_conv.toFixed(1)+'%':'—'}</td>
                                    <td style="padding:10px 14px;text-align:right;">R$ ${(r.receita||0).toFixed(0)}</td>
                                    <td style="padding:10px 14px;text-align:right;font-weight:700;color:${_lucroLiq>0?'var(--green)':'var(--red)'};">R$ ${_lucroLiq.toFixed(0)}</td>
                                    <td style="padding:10px 14px;text-align:right;color:${_roas>=3?'var(--green)':_roas>=1?'#ffc107':'var(--red)'};">${_roas>0?_roas.toFixed(2)+'x':'—'}</td>
                                </tr>`;
                    }).join('')}
                            </tbody>
                        </table>
                        </div>
                    </div>`;
        }
    }

    // ── Evolução temporal (agrupado por semana) ──
    const elEvolucao = document.getElementById('met-evolucao');
    if (elEvolucao && mets.length > 0) {
        const porDia = {};
        mets.forEach(m => {
            const d = m.data?.slice(0,10) || '';
            if (!d) return;
            if (!porDia[d]) porDia[d] = { gasto:0, leads:0 };
            porDia[d].gasto += m.gasto_ads || m.trafego || 0;
            porDia[d].leads += m.leads || m.resultados || 0;
        });
        vends.forEach(v => {
            const d = v.data?.slice(0,10) || '';
            if (!d) return;
            if (!porDia[d]) porDia[d] = { gasto:0, leads:0, vendas:0, receita:0 };
            if (!porDia[d].vendas) porDia[d].vendas = 0;
            porDia[d].vendas  += 1;
            porDia[d].receita = (porDia[d].receita||0) + (v.precoFinal*v.quantidade||0);
        });

        const dias_ord = Object.keys(porDia).sort();
        if (dias_ord.length > 1) {
            const maxGasto = Math.max(...dias_ord.map(d=>porDia[d].gasto), 1);
            elEvolucao.innerHTML = `
                    <div class="form-section" style="padding:16px;">
                        <div style="font-size:13px;font-weight:700;color:var(--text-main);margin-bottom:14px;">📅 Evolução Diária — Gasto vs Leads vs Vendas</div>
                        <div style="display:flex;gap:3px;align-items:flex-end;height:80px;overflow-x:auto;padding-bottom:4px;">
                            ${dias_ord.map(d => {
                        const item = porDia[d];
                        const h = Math.max(4, Math.round((item.gasto/maxGasto)*76));
                        const dataFmt = new Date(d+'T00:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
                        return `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;flex:1;min-width:28px;" title="${dataFmt} · Gasto R$ ${item.gasto.toFixed(0)} · ${item.leads} leads · ${item.vendas||0} vendas">
                                    ${item.leads>0?`<div style="font-size:8px;color:var(--blue);">${item.leads}</div>`:''}
                                    <div style="background:var(--red);width:100%;height:${h}px;border-radius:3px 3px 0 0;opacity:0.8;"></div>
                                    <div style="font-size:8px;color:var(--text-dim);transform:rotate(-45deg);transform-origin:top left;margin-top:4px;white-space:nowrap;">${dataFmt}</div>
                                </div>`;
                    }).join('')}
                        </div>
                        <div style="display:flex;gap:16px;margin-top:14px;font-size:11px;color:var(--text-dim);">
                            <span><span style="display:inline-block;width:10px;height:10px;background:var(--red);border-radius:2px;margin-right:4px;"></span>Gasto em ads</span>
                            <span><span style="color:var(--blue);">número</span> = leads do dia</span>
                        </div>
                    </div>`;
        } else { elEvolucao.innerHTML = ''; }
    }

    // ── Tabela detalhada de registros ──
    const elTabela = document.getElementById('met-tabela');
    if (elTabela) {
        if (!mets.length) { elTabela.innerHTML = ''; return; }
        elTabela.innerHTML = `
                <div class="form-section" style="padding:0;overflow:hidden;">
                    <div style="padding:12px 16px;background:var(--bg-hover);border-bottom:1px solid var(--border);font-size:13px;font-weight:700;color:var(--text-main);">📋 Registros detalhados (${mets.length})</div>
                    <div style="overflow-x:auto;">
                    <table style="width:100%;border-collapse:collapse;font-size:11px;">
                        <thead><tr style="background:var(--bg-hover);">
                            <th style="padding:8px 12px;text-align:left;color:var(--text-dim);font-weight:600;">Data</th>
                            <th style="padding:8px 12px;text-align:left;color:var(--text-dim);font-weight:600;">Produto</th>
                            <th style="padding:8px 12px;text-align:left;color:var(--text-dim);font-weight:600;">Campanha</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Gasto</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Leads</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">CPL</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Impressões</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">CTR</th>
                            <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">ROAS</th>
                            <th style="padding:8px 12px;text-align:center;color:var(--text-dim);font-weight:600;">Fonte</th>
                        </tr></thead>
                        <tbody>
                        ${[...mets].sort((a,b)=>new Date(b.data)-new Date(a.data)).map(m => {
                    const gasto = m.gasto_ads || m.trafego || 0;
                    const leads = m.leads || m.resultados || 0;
                    const cpl   = leads > 0 ? gasto/leads : 0;
                    const fonteLabel = m.origem === 'import_facebook' ? '📘 FB Ads' : m.origem === 'import_kommo' ? '🟣 Kommo' : '✍️ Manual';
                    return `<tr style="border-top:1px solid var(--border);" onmouseover="this.style.background='var(--bg-hover)'" onmouseout="this.style.background=''">
                                <td style="padding:8px 12px;color:var(--text-muted);">${m.data?.slice(0,10)||''}</td>
                                <td style="padding:8px 12px;color:var(--text-main);font-weight:600;">${m.produto||'—'}</td>
                                <td style="padding:8px 12px;color:var(--text-dim);max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${m.campanha||m.anuncio||''}">${(m.campanha||m.anuncio||'—').slice(0,30)}</td>
                                <td style="padding:8px 12px;text-align:right;color:var(--red);">${gasto>0?'R$ '+gasto.toFixed(2):'—'}</td>
                                <td style="padding:8px 12px;text-align:right;color:var(--blue);">${leads||'—'}</td>
                                <td style="padding:8px 12px;text-align:right;color:#ffc107;">${cpl>0?'R$ '+cpl.toFixed(2):'—'}</td>
                                <td style="padding:8px 12px;text-align:right;color:var(--text-muted);">${m.impressoes>0?(m.impressoes/1000).toFixed(1)+'k':'—'}</td>
                                <td style="padding:8px 12px;text-align:right;color:var(--text-muted);">${m.ctr>0?m.ctr.toFixed(2)+'%':'—'}</td>
                                <td style="padding:8px 12px;text-align:right;color:${m.roas>=3?'var(--green)':m.roas>=1?'#ffc107':'var(--text-dim)'};">${m.roas>0?m.roas.toFixed(2)+'x':'—'}</td>
                                <td style="padding:8px 12px;text-align:center;">${fonteLabel}</td>
                            </tr>`;
                }).join('')}
                        </tbody>
                    </table>
                    </div>
                </div>`;
    }
}
