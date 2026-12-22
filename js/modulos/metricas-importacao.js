// Importação de CSV do Facebook Ads e do Kommo

// ═══════════════════════════════════════════════════
// IMPORTAÇÃO FACEBOOK ADS CSV
// ═══════════════════════════════════════════════════
let _fbDados = []; // linhas do CSV parseadas
// Colunas que o Facebook Ads exporta (PT-BR e EN)
const FB_COL_MAP = {
    campanha:    ['nome da campanha','campaign name','nome do conjunto de anúncios','ad set name'],
    gasto:       ['valor usado (brl)','valor usado','amount spent (brl)','amount spent','spend'],
    resultados:  ['resultados','results'],
    custoResult: ['custo por resultado','cost per result'],
    impressoes:  ['impressões','impressions'],
    cliques:     ['cliques no link','link clicks','cliques','clicks'],
    ctr:         ['ctr (taxa de cliques no link)','ctr (link click-through rate)','ctr'],
    cpm:         ['cpm (custo por 1.000 impressões)','cpm (cost per 1,000 impressions)','cpm'],
    alcance:     ['alcance','reach'],
    receita:     ['valor de conversão de compras','purchase roas (return on ad spend)','purchase conversion value'],
    roas:        ['roas de compra','purchase roas'],
    periodo:     ['início dos relatórios','reporting starts','data de início','start date'],
};
function _parseCSV(text) {
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return [];
    // Detectar separador
    const sep = lines[0].includes(';') && !lines[0].includes(',') ? ';' : ',';
    const headers = lines[0].split(sep).map(h => h.replace(/^"|"$/g,'').trim().toLowerCase());
    return lines.slice(1).map(line => {
        // Handle quoted fields with commas
        const cols = [];
        let cur = '', inQuote = false;
        for (const ch of line + sep) {
            if (ch === '"') { inQuote = !inQuote; }
            else if (ch === sep && !inQuote) { cols.push(cur.trim()); cur = ''; }
            else { cur += ch; }
        }
        const row = {};
        headers.forEach((h, i) => row[h] = cols[i]?.replace(/^"|"$/g,'').trim() || '');
        return row;
    }).filter(r => Object.values(r).some(v => v));
}
function _encontrarColuna(row, chave) {
    const candidatos = FB_COL_MAP[chave] || [];
    for (const c of candidatos) {
        const val = row[c];
        if (val !== undefined) return val;
    }
    // Busca parcial
    const rowKeys = Object.keys(row);
    for (const c of candidatos) {
        const k = rowKeys.find(rk => rk.includes(c.split(' ')[0]));
        if (k) return row[k];
    }
    return '';
}
function _matchProduto(nomeCampanha, produtos) {
    if (!nomeCampanha) return null;
    const nome = nomeCampanha.toLowerCase();
    // Tentar match exato primeiro
    let match = produtos.find(p => nome.includes(p.nome.toLowerCase()));
    if (!match) {
        // Match por palavras significativas (>3 chars)
        const palavras = nome.split(/[\s\-_|]+/).filter(w => w.length > 3);
        match = produtos.find(p =>
            palavras.some(w => p.nome.toLowerCase().includes(w))
        );
    }
    return match || null;
}
function processarCSVFacebook(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = _parseCSV(e.target.result);
        if (!rows.length) { alert('CSV vazio ou formato inválido'); return; }

        const produtos = _ler('produtos') || [];
        _fbDados = rows.map(row => ({
            _row:        row,
            campanha:    _encontrarColuna(row, 'campanha'),
            gasto:       parseFloat((_encontrarColuna(row,'gasto')||'0').replace(',','.').replace(/[^\d.]/g,'')) || 0,
            resultados:  parseInt(_encontrarColuna(row,'resultados')) || 0,
            custoResult: parseFloat((_encontrarColuna(row,'custoResult')||'0').replace(',','.').replace(/[^\d.]/g,'')) || 0,
            impressoes:  parseInt((_encontrarColuna(row,'impressoes')||'0').replace(/\./g,'').replace(',','')) || 0,
            cliques:     parseInt(_encontrarColuna(row,'cliques')) || 0,
            ctr:         parseFloat((_encontrarColuna(row,'ctr')||'0').replace(',','.').replace('%','')) || 0,
            cpm:         parseFloat((_encontrarColuna(row,'cpm')||'0').replace(',','.').replace(/[^\d.]/g,'')) || 0,
            alcance:     parseInt(_encontrarColuna(row,'alcance')) || 0,
            receita:     parseFloat((_encontrarColuna(row,'receita')||'0').replace(',','.').replace(/[^\d.]/g,'')) || 0,
            roas:        parseFloat((_encontrarColuna(row,'roas')||'0').replace(',','.')) || 0,
            periodo:     _encontrarColuna(row,'periodo') || _hojeLocal(),
            produtoId:   _matchProduto(_encontrarColuna(row,'campanha'), produtos)?.id || null,
            _matched:    !!_matchProduto(_encontrarColuna(row,'campanha'), produtos),
        })).filter(r => r.campanha && r.gasto > 0);

        _renderMapeamentoFacebook(produtos);
    };
    reader.readAsText(file, 'UTF-8');
}
function _renderMapeamentoFacebook(produtos) {
    const el = document.getElementById('fb-mapeamento');
    const linhas = document.getElementById('fb-linhas-mapeamento');
    if (!el || !linhas) return;

    const matchados  = _fbDados.filter(r => r._matched).length;
    const semMatch   = _fbDados.filter(r => !r._matched).length;

    linhas.innerHTML = `
            <div style="display:flex;gap:10px;margin-bottom:12px;font-size:12px;">
                <span style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:6px;padding:4px 10px;color:var(--green);">✅ ${matchados} vinculados automaticamente</span>
                ${semMatch>0?`<span style="background:rgba(255,193,7,0.1);border:1px solid rgba(255,193,7,0.3);border-radius:6px;padding:4px 10px;color:#ffc107;">⚠️ ${semMatch} precisam de vínculo manual</span>`:''}
            </div>
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;">
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1.5fr;gap:0;background:var(--bg-hover);padding:8px 12px;">
                    <div style="font-size:10px;font-weight:700;color:var(--text-dim);text-transform:uppercase;">Campanha</div>
                    <div style="font-size:10px;font-weight:700;color:var(--text-dim);text-transform:uppercase;">Gasto</div>
                    <div style="font-size:10px;font-weight:700;color:var(--text-dim);text-transform:uppercase;">Leads</div>
                    <div style="font-size:10px;font-weight:700;color:var(--text-dim);text-transform:uppercase;">Produto vinculado</div>
                </div>
                ${_fbDados.map((r, i) => `
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1.5fr;gap:0;padding:8px 12px;border-top:1px solid var(--border);align-items:center;">
                    <div style="font-size:12px;color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.campanha}">${r.campanha}</div>
                    <div style="font-size:12px;font-weight:700;color:var(--yellow);">R$ ${r.gasto.toFixed(2)}</div>
                    <div style="font-size:12px;color:var(--blue);">${r.resultados}</div>
                    <div>
                        <select data-idx="${i}" class="fb-produto-sel" style="background:var(--bg-hover);border:1px solid ${r._matched?'rgba(16,185,129,0.3)':'rgba(255,193,7,0.4)'};color:var(--text-main);padding:5px 8px;border-radius:6px;font-family:inherit;font-size:11px;width:100%;">
                            <option value="">— Ignorar —</option>
                            ${produtos.map(p => `<option value="${p.id}" ${r.produtoId==p.id?'selected':''}>${p.nome}</option>`).join('')}
                        </select>
                    </div>
                </div>`).join('')}
            </div>`;

    el.style.display = 'block';
}
async function confirmarImportacaoFacebook() {
    // Coletar seleções do usuário
    document.querySelectorAll('.fb-produto-sel').forEach(sel => {
        const idx = parseInt(sel.dataset.idx);
        _fbDados[idx].produtoId = sel.value || null;
    });

    const linhasValidas = _fbDados.filter(r => r.produtoId);
    if (!linhasValidas.length) { alert('Nenhuma campanha vinculada a produto. Selecione ao menos um produto.'); return; }

    const produtos  = _ler('produtos')  || [];
    const metricas  = [...(_ler('metricas') || [])];

    linhasValidas.forEach(r => {
        const prod = produtos.find(p => String(p.id) === String(r.produtoId));
        if (!prod) return;
        metricas.push({
            id:            Date.now() + Math.floor(Math.random() * 1000),
            data:          r.periodo || _hojeLocal(),
            produto:       prod.nome,
            produtoId:     r.produtoId,
            // Métricas de ads
            gasto_ads:     r.gasto,
            leads:         r.resultados,
            cpl:           r.custoResult,
            impressoes:    r.impressoes,
            cliques:       r.cliques,
            ctr:           r.ctr,
            cpm:           r.cpm,
            alcance:       r.alcance,
            receita_ads:   r.receita,
            roas:          r.roas,
            campanha:      r.campanha,
            trafego_tipo:  'facebook',
            origem:        'import_facebook',
            // Campos existentes do schema de métricas
            trafego:       r.gasto,
            etapas:        [],
            playbook:      '',
            anuncio:       r.campanha,
        });
    });

    try {
        await _salvar('metricas', metricas);
        const el = document.getElementById('fb-resultado');
        document.getElementById('fb-mapeamento').style.display = 'none';
        el.style.display = 'block';
        el.innerHTML = `
                <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.3);border-radius:12px;padding:16px;text-align:center;">
                    <div style="font-size:24px;margin-bottom:8px;">✅</div>
                    <div style="font-size:15px;font-weight:700;color:var(--green);margin-bottom:4px;">${linhasValidas.length} campanha(s) importada(s) com sucesso!</div>
                    <div style="font-size:12px;color:var(--text-muted);">As métricas aparecem na aba <strong>Métricas</strong> e no <strong>Dashboard</strong> de cada produto.</div>
                    <button onclick="document.getElementById('fb-resultado').style.display='none';document.getElementById('fbAdsInput').value='';" class="btn-secondary" style="margin-top:12px;font-size:12px;padding:7px 16px;">Importar outro arquivo</button>
                </div>`;
        atualizarHistoricoMetricas();
    } catch(e) {
        alert('Erro ao salvar métricas. Tente novamente.');
    }
}
function cancelarImportacaoFacebook() {
    document.getElementById('fb-mapeamento').style.display = 'none';
    document.getElementById('fbAdsInput').value = '';
    _fbDados = [];
}
// ═══════════════════════════════════════════════════
// IMPORTAÇÃO KOMMO CRM CSV
// ═══════════════════════════════════════════════════
let _kommoDados = [];
const KOMMO_COL_MAP = {
    nome:     ['nome','name','lead','título','title'],
    pipeline: ['pipeline','funil','funnel'],
    etapa:    ['etapa','stage','status'],
    valor:    ['valor','value','amount','price'],
    data:     ['data de criação','created at','created date','data','date'],
    fonte:    ['fonte','source','utm_source','origem'],
    resp:     ['responsável','responsible','owner','assigned to'],
};
function processarCSVKommo(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = _parseCSV(e.target.result);
        if (!rows.length) { alert('CSV vazio ou formato inválido'); return; }

        const produtos = _ler('produtos') || [];
        _kommoDados = rows.map(row => {
            const pipeline = Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.pipeline.some(c => k.toLowerCase().includes(c)) ? val : v, '');
            const nome = Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.nome.some(c => k.toLowerCase().includes(c)) ? val : v, '');
            const etapa = Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.etapa.some(c => k.toLowerCase().includes(c)) ? val : v, '');
            const valor = parseFloat(Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.valor.some(c => k.toLowerCase().includes(c)) ? val : v, '0').replace(',','.').replace(/[^\d.]/g,'')) || 0;
            const data = Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.data.some(c => k.toLowerCase().includes(c)) ? val : v, '');
            const fonte = Object.entries(row).reduce((v, [k, val]) =>
                KOMMO_COL_MAP.fonte.some(c => k.toLowerCase().includes(c)) ? val : v, '');
            const match = _matchProduto(pipeline || nome, produtos);
            return { nome, pipeline, etapa, valor, data, fonte, produtoId: match?.id||null, _matched: !!match, _row: row };
        }).filter(r => r.nome || r.pipeline);

        _renderMapeamentoKommo(produtos);
    };
    reader.readAsText(file, 'UTF-8');
}
function _renderMapeamentoKommo(produtos) {
    const el = document.getElementById('kommo-mapeamento');
    const linhas = document.getElementById('kommo-linhas-mapeamento');
    if (!el || !linhas) return;

    // Agrupar por pipeline para mapeamento mais limpo
    const pipelines = [...new Set(_kommoDados.map(r => r.pipeline||'Sem pipeline'))];
    const matchados  = _kommoDados.filter(r => r._matched).length;

    linhas.innerHTML = `
            <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px;">${_kommoDados.length} leads encontrados em ${pipelines.length} pipeline(s). Vinculando por pipeline ao produto:</div>
            ${pipelines.map(pipe => {
        const leads = _kommoDados.filter(r => (r.pipeline||'Sem pipeline') === pipe);
        const matchProd = leads.find(r=>r._matched);
        return `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:8px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                        <div>
                            <div style="font-size:13px;font-weight:700;color:var(--text-main);">${pipe}</div>
                            <div style="font-size:11px;color:var(--text-dim);">${leads.length} leads · R$ ${leads.reduce((s,r)=>s+r.valor,0).toFixed(2)} em negócios</div>
                        </div>
                        <select class="kommo-pipeline-sel" data-pipeline="${pipe}" style="background:var(--bg-hover);border:1px solid ${matchProd?'rgba(16,185,129,0.3)':'rgba(255,193,7,0.4)'};color:var(--text-main);padding:7px 10px;border-radius:8px;font-family:inherit;font-size:12px;">
                            <option value="">— Ignorar —</option>
                            ${produtos.map(p=>`<option value="${p.id}" ${matchProd?.produtoId==p.id?'selected':''}>${p.nome}</option>`).join('')}
                        </select>
                    </div>
                </div>`;
    }).join('')}`;

    el.style.display = 'block';
}
async function confirmarImportacaoKommo() {
    const produtos  = _ler('produtos')  || [];
    const metricas  = [...(_ler('metricas') || [])];

    // Coletar mapeamento de pipelines
    const mapa = {};
    document.querySelectorAll('.kommo-pipeline-sel').forEach(sel => {
        if (sel.value) mapa[sel.dataset.pipeline] = sel.value;
    });

    // Agrupar leads por pipeline e criar uma métrica por grupo
    const pipelines = [...new Set(_kommoDados.map(r => r.pipeline||'Sem pipeline'))];
    let importados = 0;

    pipelines.forEach(pipe => {
        const prodId = mapa[pipe];
        if (!prodId) return;
        const leads = _kommoDados.filter(r => (r.pipeline||'Sem pipeline') === pipe);
        const prod  = produtos.find(p => String(p.id) === String(prodId));
        if (!prod) return;

        const ganhos   = leads.filter(r => r.etapa?.toLowerCase().includes('ganho') || r.etapa?.toLowerCase().includes('won'));
        const perdidos = leads.filter(r => r.etapa?.toLowerCase().includes('perdido') || r.etapa?.toLowerCase().includes('lost'));
        const abertos  = leads.filter(r => !ganhos.includes(r) && !perdidos.includes(r));
        const data     = leads[0]?.data || _hojeLocal();
        const dataFmt  = data.includes('/') ? data.split('/').reverse().join('-') : data.slice(0,10);

        metricas.push({
            id:            Date.now() + Math.floor(Math.random() * 1000),
            data:          dataFmt,
            produto:       prod.nome,
            produtoId:     prodId,
            leads:         leads.length,
            leads_ganhos:  ganhos.length,
            leads_perdidos:perdidos.length,
            leads_abertos: abertos.length,
            taxa_conv:     leads.length > 0 ? (ganhos.length/leads.length*100).toFixed(1) : 0,
            valor_ganhos:  ganhos.reduce((s,r)=>s+r.valor,0),
            pipeline:      pipe,
            trafego_tipo:  'kommo',
            origem:        'import_kommo',
            trafego:       0,
            etapas:        [],
            playbook:      '',
            anuncio:       pipe,
        });
        importados++;
    });

    try {
        await _salvar('metricas', metricas);
        const el = document.getElementById('kommo-resultado');
        document.getElementById('kommo-mapeamento').style.display = 'none';
        el.style.display = 'block';
        el.innerHTML = `
                <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.3);border-radius:12px;padding:16px;text-align:center;">
                    <div style="font-size:24px;margin-bottom:8px;">✅</div>
                    <div style="font-size:15px;font-weight:700;color:var(--green);margin-bottom:4px;">${importados} pipeline(s) importado(s) — ${_kommoDados.length} leads registrados!</div>
                    <div style="font-size:12px;color:var(--text-muted);">Taxa de conversão, leads ganhos/perdidos e valor de negócios disponíveis nas métricas.</div>
                    <button onclick="document.getElementById('kommo-resultado').style.display='none';document.getElementById('kommoInput').value='';" class="btn-secondary" style="margin-top:12px;font-size:12px;padding:7px 16px;">Importar outro arquivo</button>
                </div>`;
        atualizarHistoricoMetricas();
    } catch(e) {
        alert('Erro ao salvar. Tente novamente.');
    }
}
function cancelarImportacaoKommo() {
    document.getElementById('kommo-mapeamento').style.display = 'none';
    document.getElementById('kommoInput').value = '';
    _kommoDados = [];
}
