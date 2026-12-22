// Visão geral, DRE e vendas do mês

// ── DRE ──
function renderDRE() {
    const el = document.getElementById('fin-dre-content');
    if (!el) return;
    const mes     = parseInt(document.getElementById('finDreMes')?.value || new Date().getMonth()+1);
    const ano     = parseInt(document.getElementById('finDreAno')?.value || new Date().getFullYear());
    const filtCaixa = document.getElementById('finDreCaixa')?.value;
    const movs    = (_ler('fin-movs') || []);
    const caixas  = _ler('fin-caixas') || [];
    const mesStr  = `${ano}-${String(mes).padStart(2,'0')}`;

    const filtradas = movs.filter(m => {
        const data = m.data || m.criadoEm?.slice(0,10);
        const dentroPeriodo = data?.startsWith(mesStr);
        const dentroCaixa   = !filtCaixa || m.caixaId == filtCaixa;
        return dentroPeriodo && dentroCaixa;
    });

    const catLabel = { venda:'Vendas', trafego:'Tráfego pago', frete:'Frete', estoque:'Compra estoque', operacional:'Operacional', prolabore:'Pró-labore sacado', imposto:'Impostos', outros:'Outros' };
    const entradas = filtradas.filter(m => m.tipo === 'entrada');
    const saidas   = filtradas.filter(m => m.tipo === 'saida' || m.tipo === 'prolabore');

    const receitaBruta = entradas.reduce((s,m) => s+(m.valor||0), 0);
    const custosTrafego= saidas.filter(m=>m.categoria==='trafego').reduce((s,m)=>s+(m.valor||0),0);
    const custosEstoque= saidas.filter(m=>m.categoria==='estoque').reduce((s,m)=>s+(m.valor||0),0);
    const custosOper   = saidas.filter(m=>!['trafego','estoque','prolabore'].includes(m.categoria)).reduce((s,m)=>s+(m.valor||0),0);
    const proLaboreSac = saidas.filter(m=>m.categoria==='prolabore').reduce((s,m)=>s+(m.valor||0),0);
    const proLaboreRes = entradas.filter(m=>m.categoria==='venda').reduce((s,m)=>s+(m.valor||0)*0.30,0);
    const lucroBruto   = receitaBruta - custosEstoque;
    const lucroOper    = lucroBruto - custosTrafego - custosOper;
    const lucroLiq     = lucroOper - proLaboreSac;

    const row = (label, valor, cor, bold=false, indent=false) => `
            <div style="display:flex;justify-content:space-between;padding:${bold?'12px':'8px'} 16px;background:${bold?'var(--bg-hover)':'transparent'};border-bottom:1px solid var(--border);${bold?'font-weight:700;':''}">
                <span style="color:var(--text-muted);${indent?'padding-left:16px;font-size:12px;':''}">${label}</span>
                <span style="color:${cor};font-family:JetBrains Mono,monospace;font-size:${bold?'16':'13'}px;">${valor >= 0 ? '' : '-'} R$ ${Math.abs(valor).toFixed(2)}</span>
            </div>`;

    const mesesNomes = ['','Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    el.innerHTML = `
            <div class="form-section">
                <div class="form-title">DRE — ${mesesNomes[mes]} ${ano} ${filtCaixa ? '— '+caixas.find(c=>c.id==filtCaixa)?.nome : ''}</div>
                <div style="border:1px solid var(--border);border-radius:8px;overflow:hidden;">
                    ${row('(+) Receita Bruta',           receitaBruta,   'var(--green)', true)}
                    ${row('(-) Custo do Estoque',         -custosEstoque, custosEstoque>0?'var(--red)':'var(--text-dim)', false, true)}
                    ${row('= Lucro Bruto',                lucroBruto,     lucroBruto>=0?'var(--green)':'var(--red)', true)}
                    ${row('(-) Tráfego Pago',             -custosTrafego, custosTrafego>0?'var(--red)':'var(--text-dim)', false, true)}
                    ${row('(-) Custos Operacionais',      -custosOper,    custosOper>0?'var(--red)':'var(--text-dim)', false, true)}
                    ${row('= Lucro Operacional',          lucroOper,      lucroOper>=0?'var(--green)':'var(--red)', true)}
                    ${row('(-) Pró-labore sacado',        -proLaboreSac,  '#ffc107', false, true)}
                    ${row('(!) Pró-labore reservado',     proLaboreRes,   '#ffc107', false, true)}
                    ${row('= Lucro Líquido',              lucroLiq,       lucroLiq>=0?'var(--green)':'var(--red)', true)}
                </div>
                ${!filtradas.length ? '<div class="no-data" style="padding:20px;">Nenhuma movimentação no período selecionado</div>' : ''}
            </div>`;
}
// Retorna { vendasPorLoja: {lojaId: [venda]}, semLoja: [venda] }
function _finAgruparVendasPorLoja(mesKey) {
    var vendas   = _ler('vendas')   || [];
    var produtos = _ler('produtos') || [];
    var caixas   = _ler('fin-caixas') || [];

    // Índice caixa → loja
    var caixaLoja = {};
    caixas.forEach(function(c){ if (c.lojaId) caixaLoja[String(c.id)] = String(c.lojaId); });

    // Índice produto → loja
    var prodLoja = {};
    produtos.forEach(function(p){
        var lid = p.loja || p.lojaId;
        if (lid) prodLoja[String(p.id)] = String(lid);
    });

    var partes = mesKey.split('-');
    var ano = parseInt(partes[0]);
    var mes = parseInt(partes[1]) - 1;

    var vendasPorLoja = {};
    var semLoja = [];

    vendas.forEach(function(v){
        if (!v.data) return;
        var d = new Date(v.data + (String(v.data).length === 10 ? 'T12:00:00' : ''));
        if (isNaN(d.getTime())) return;
        if (d.getFullYear() !== ano || d.getMonth() !== mes) return;

        var lid = null;
        if (v.produtoId && prodLoja[String(v.produtoId)]) {
            lid = prodLoja[String(v.produtoId)];
        } else if (v.caixaId && caixaLoja[String(v.caixaId)]) {
            lid = caixaLoja[String(v.caixaId)];
        }

        if (lid) {
            if (!vendasPorLoja[lid]) vendasPorLoja[lid] = [];
            vendasPorLoja[lid].push(v);
        } else {
            semLoja.push(v);
        }
    });

    return { vendasPorLoja: vendasPorLoja, semLoja: semLoja };
}
function _finMontarCardLoja(loja, vendas) {
    var fatTotal   = vendas.reduce(function(s,v){ return s + (parseFloat(v.precoFinal)||0) * (parseInt(v.quantidade)||1); }, 0);
    var custoTotal = vendas.reduce(function(s,v){ return s + (parseFloat(v.custoUnitario)||0) * (parseInt(v.quantidade)||1); }, 0);
    var lucroTotal = vendas.reduce(function(s,v){
        var lt = parseFloat(v.lucroTotal);
        if (isNaN(lt)) lt = ((parseFloat(v.precoFinal)||0) - (parseFloat(v.custoUnitario)||0)) * (parseInt(v.quantidade)||1);
        return s + lt;
    }, 0);
    var margem = fatTotal > 0 ? (lucroTotal / fatTotal * 100) : 0;
    return {
        loja: loja,
        vendas: vendas,
        fatTotal: fatTotal,
        custoTotal: custoTotal,
        lucroTotal: lucroTotal,
        margem: margem
    };
}
var _FIN_MES_SELECIONADO = null; // YYYY-MM ou null pra mês atual
// Ícones SVG inline (sem emojis exceto medalhas)
var _FIN_ICONES = {
    entradas: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
    saidas:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    lucro:    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    pessoal:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    sobra:    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    trofeu:   '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    grafico:  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>',
    clipboard:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    emprestimos: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9l4 4-4 4M10 15l-4-4 4-4"/></svg>',
    calendar: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    edit:     '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>',
    trash:    '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    plus:     '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    check:    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    copy:     '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    item:     '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    diamond:  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 13L2 9z"/></svg>',
    carteira: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
    cart:     '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>',
    target:   '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
};
function _finFmt(v) {
    return (parseFloat(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}
function _finCorMargem(pct) {
    if (pct >= 35) return { txt:'#34d399', bg:'rgba(52,211,153,0.10)', border:'rgba(52,211,153,0.20)' };
    if (pct >= 20) return { txt:'#fbbf24', bg:'rgba(245,158,11,0.10)', border:'rgba(245,158,11,0.20)' };
    if (pct >= 0)  return { txt:'#f97316', bg:'rgba(249,115,22,0.10)', border:'rgba(249,115,22,0.20)' };
    return { txt:'#ef4444', bg:'rgba(239,68,68,0.10)', border:'rgba(239,68,68,0.20)' };
}
function _finMesLabel(mesKey) {
    if (!mesKey) {
        var h = new Date();
        mesKey = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0');
    }
    var partes = mesKey.split('-');
    var meses = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
    return meses[parseInt(partes[1]) - 1] + '/' + partes[0];
}
function _finSeletorMesOpts(atual) {
    var opts = '';
    var h = new Date();
    for (var i = 0; i < 12; i++) {
        var d = new Date(h.getFullYear(), h.getMonth() - i, 1);
        var key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        var lbl = _finMesLabel(key);
        var sel = (atual === key || (!atual && i === 0)) ? ' selected' : '';
        opts += '<option value="' + key + '"' + sel + '>' + lbl + '</option>';
    }
    return opts;
}
// Identifica se a conta/caixa é o centralizador (Fluxo de Caixa)
function _finEhCentralizador(item) {
    if (!item || !item.nome) return false;
    var n = item.nome.toLowerCase();
    return n.indexOf('fluxo') >= 0 || n.indexOf('central') >= 0;
}
// Retorna array de movimentações no mês do CENTRALIZADOR (Fluxo de Caixa)
// Considera: caixaId de centralizador OU contaId de centralizador OU transferências ENTRADAS pra centralizador
function _finMovsCentralizadorMes(mesKey) {
    var caixas = _ler('fin-caixas') || [];
    var contas = _ler('fin-contas') || [];
    var movs   = _ler('fin-movs')   || [];

    var caixasCentralIds = new Set(caixas.filter(_finEhCentralizador).map(function(c){ return String(c.id); }));
    var contasCentralIds = new Set(contas.filter(_finEhCentralizador).map(function(c){ return String(c.id); }));

    var partes = mesKey.split('-');
    var ano = parseInt(partes[0]);
    var mes = parseInt(partes[1]) - 1;

    return movs.filter(function(m){
        var d = new Date(m.data || m.criadoEm);
        if (isNaN(d.getTime())) return false;
        if (d.getFullYear() !== ano || d.getMonth() !== mes) return false;
        var cx = String(m.caixaId || '');
        var ct = String(m.contaId || '');
        var cxDest = String(m.caixaDestinoId || '');
        if (caixasCentralIds.has(cx) || contasCentralIds.has(ct)) return true;
        if (caixasCentralIds.has(cxDest) && m.tipo === 'transferencia') return true;
        return false;
    });
}
// Estado dos cards colapsáveis (mantém expansão entre re-renders)
var _FIN_EXPANSAO = { vendas: false, saidasOp: false, saidasPes: false, roce: false, dre: false };
function _finToggle(qual) {
    _FIN_EXPANSAO[qual] = !_FIN_EXPANSAO[qual];
    renderFinVisaoGeral();
}
// Agrupa saídas operacionais por loja (excluindo o centralizador e categorias não-despesa)
function _finSaidasOperacionaisPorLoja(mesKey) {
    var caixas = _ler('fin-caixas') || [];
    var contas = _ler('fin-contas') || [];
    var lojas  = _ler('lojas')     || [];
    var movs   = _ler('fin-movs')  || [];

    var caixaLoja = {};
    caixas.forEach(function(c){ if (c.lojaId) caixaLoja[String(c.id)] = String(c.lojaId); });

    var caixasCentralIds = new Set(caixas.filter(_finEhCentralizador).map(function(c){ return String(c.id); }));
    var contasCentralIds = new Set(contas.filter(_finEhCentralizador).map(function(c){ return String(c.id); }));

    var partes = mesKey.split('-');
    var ano = parseInt(partes[0]);
    var mes = parseInt(partes[1]) - 1;

    var catNaoDespesa = ['venda','transferencia','retirada','retirada_lucro','prolabore','lucro','centralizador','estoque','investimento','emprestimo_saida','emprestimo_entrada'];

    // Regex de heurística por descrição — cobre saques, empréstimos e transferências mal-cadastrados
    var reNaoDespesa = /(saque|saquei|saque lucro|lucro transferido|empr[ée]stimo (para|pra)|troca por esp[ée]cie|ajuste de valor|acerto|transfer[eê]ncia|transferi|abater cart[ãa]o|adiantei do cart[ãa]o)/i;

    var porLoja = {}; // { lojaId: [movs] }
    var semLoja = [];

    movs.forEach(function(m){
        if (m.tipo !== 'saida') return;
        // Regra 1: tipoSaida = investimento nunca é despesa
        if ((m.tipoSaida || 'custo') === 'investimento') return;
        // Regra 2: categoria em lista negra
        if (catNaoDespesa.includes(m.categoria)) return;
        // Regra 3: heurística de descrição (saques, empréstimos internos, transferências, etc)
        var descLower = (m.descricao || '').toLowerCase();
        if (descLower.includes('centralizador') || descLower.startsWith('lucro') || descLower.includes('retirada')) return;
        if (reNaoDespesa.test(descLower)) return;

        var d = new Date(m.data || m.criadoEm);
        if (isNaN(d.getTime())) return;
        if (d.getFullYear() !== ano || d.getMonth() !== mes) return;

        // Ignorar saídas do centralizador (contam como pessoais, não operacionais)
        if (caixasCentralIds.has(String(m.caixaId)) || contasCentralIds.has(String(m.contaId))) return;

        // Descobrir loja
        var lid = null;
        if (m.lojaId) {
            lid = String(m.lojaId);
        } else if (m.caixaId && caixaLoja[String(m.caixaId)]) {
            lid = caixaLoja[String(m.caixaId)];
        }

        if (lid) {
            if (!porLoja[lid]) porLoja[lid] = [];
            porLoja[lid].push(m);
        } else {
            semLoja.push(m);
        }
    });

    return { porLoja: porLoja, semLoja: semLoja };
}
function renderFinVisaoGeral() {
    var el = document.getElementById('fin-visao-content');
    if (!el) return;

    var caixas = _ler('fin-caixas') || [];
    var contas = _ler('fin-contas') || [];
    if (!caixas.length && !contas.length) {
        el.innerHTML = '<div style="text-align:center;padding:60px 20px;">' +
            '<div style="font-size:16px;font-weight:600;color:var(--text-main);margin-bottom:8px;">Configure seu financeiro</div>' +
            '<div style="font-size:13px;color:var(--text-muted);margin-bottom:20px;">Vá em "Contas e Caixas" para cadastrar sua conta bancária e criar os caixas das suas operações.</div>' +
            '<button onclick="document.querySelector(\'[data-fin-sub=sub-fin-contas]\').click()" class="btn-primary" style="padding:12px 24px;">Criar primeira conta</button>' +
        '</div>';
        return;
    }

    var mesKey = _FIN_MES_SELECIONADO;
    if (!mesKey) {
        var h = new Date();
        mesKey = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0');
    }

    var lojas = _ler('lojas') || [];

    // ── 1. VENDAS POR LOJA (usa agrupamento já validado) ──
    var agrupadas = _finAgruparVendasPorLoja(mesKey);
    var cardsLoja = [];
    lojas.forEach(function(l){
        var vs = agrupadas.vendasPorLoja[String(l.id)] || [];
        if (vs.length === 0) return;
        cardsLoja.push(_finMontarCardLoja(l, vs));
    });
    cardsLoja.sort(function(a, b){ return b.lucroTotal - a.lucroTotal; });

    var totalFat   = cardsLoja.reduce(function(s,c){ return s + c.fatTotal; }, 0);
    var totalCusto = cardsLoja.reduce(function(s,c){ return s + c.custoTotal; }, 0);
    var totalLucroBruto = cardsLoja.reduce(function(s,c){ return s + c.lucroTotal; }, 0);
    var totalVendas = cardsLoja.reduce(function(s,c){ return s + c.vendas.length; }, 0);

    // Vendas sem loja
    if (agrupadas.semLoja.length > 0) {
        var totFatSl   = agrupadas.semLoja.reduce(function(s,v){ return s + ((parseFloat(v.precoFinal)||0) * (parseInt(v.quantidade)||1)); }, 0);
        var totCustoSl = agrupadas.semLoja.reduce(function(s,v){ return s + ((parseFloat(v.custoUnitario)||0) * (parseInt(v.quantidade)||1)); }, 0);
        var totLucroSl = agrupadas.semLoja.reduce(function(s,v){
            var lt = parseFloat(v.lucroTotal);
            if (isNaN(lt)) lt = ((parseFloat(v.precoFinal)||0) - (parseFloat(v.custoUnitario)||0)) * (parseInt(v.quantidade)||1);
            return s + lt;
        }, 0);
        totalFat += totFatSl; totalCusto += totCustoSl; totalLucroBruto += totLucroSl;
        totalVendas += agrupadas.semLoja.length;
    }

    // ── 2. SAÍDAS OPERACIONAIS por loja ──
    var saidasOp = _finSaidasOperacionaisPorLoja(mesKey);
    var totalSaidasOp = 0;
    var listaSaidasOpPorLoja = [];
    Object.keys(saidasOp.porLoja).forEach(function(lid){
        var loja = lojas.find(function(l){ return String(l.id) === lid; });
        if (!loja) return;
        var soma = saidasOp.porLoja[lid].reduce(function(s,m){ return s + (parseFloat(m.valor) || 0); }, 0);
        totalSaidasOp += soma;
        listaSaidasOpPorLoja.push({ loja: loja, movs: saidasOp.porLoja[lid], total: soma });
    });
    var somaSemLoja = saidasOp.semLoja.reduce(function(s,m){ return s + (parseFloat(m.valor) || 0); }, 0);
    totalSaidasOp += somaSemLoja;
    listaSaidasOpPorLoja.sort(function(a,b){ return b.total - a.total; });

    // Lucro operacional
    var lucroOperacional = totalLucroBruto - totalSaidasOp;

    // ── 3. SAÍDAS PESSOAIS (centralizador) ──
    // Aplica os MESMOS filtros de "não é despesa" das saídas operacionais:
    // - tipoSaida='investimento' → é compra de estoque, não despesa
    // - categoria em lista negra (estoque, investimento, transferencia, etc)
    // - descrição contém saque/transferência/etc
    var movsCentral = _finMovsCentralizadorMes(mesKey);
    var catNaoDespesaP = ['venda','transferencia','retirada','retirada_lucro','prolabore','lucro','centralizador','estoque','investimento','emprestimo_saida','emprestimo_entrada'];
    var reNaoDespesaP = /(saque|saquei|saque lucro|lucro transferido|empr[ée]stimo (para|pra)|troca por esp[ée]cie|ajuste de valor|acerto|transfer[eê]ncia|transferi|abater cart[ãa]o|adiantei do cart[ãa]o)/i;
    var saidasPessoais = movsCentral.filter(function(m){
        if (m.tipo !== 'saida') return false;
        if ((m.tipoSaida || 'custo') === 'investimento') return false;
        if (catNaoDespesaP.includes(m.categoria)) return false;
        var descL = (m.descricao || '').toLowerCase();
        if (descL.includes('centralizador') || descL.startsWith('lucro') || descL.includes('retirada')) return false;
        if (reNaoDespesaP.test(descL)) return false;
        return true;
    });
    var totalPessoal = saidasPessoais.reduce(function(s,m){ return s + (parseFloat(m.valor) || 0); }, 0);
    saidasPessoais.sort(function(a,b){ return (parseFloat(b.valor) || 0) - (parseFloat(a.valor) || 0); });

    // ── 4. SOBRA REAL ──
    var sobraReal = lucroOperacional - totalPessoal;

    // ═════════════════════════════════════════
    // HTML
    // ═════════════════════════════════════════
    var html =
        // Header
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px;flex-wrap:wrap;gap:14px;">' +
            '<div>' +
                '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.20em;font-weight:700;margin-bottom:6px;">◆ FINANCEIRO · VISÃO GERAL</div>' +
                '<div style="font-size:22px;font-weight:800;color:var(--text-main);letter-spacing:-0.03em;">Vendas, saídas e o que sobrou</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;background:rgba(139,92,246,0.06);border:1px solid rgba(139,92,246,0.25);padding:8px 12px;border-radius:10px;">' +
                '<span style="color:#a78bfa;display:flex;align-items:center;">' + _FIN_ICONES.calendar + '</span>' +
                '<select onchange="_FIN_MES_SELECIONADO=this.value;renderFinVisaoGeral();" style="background:transparent;border:none;color:#a78bfa;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;outline:none;">' + _finSeletorMesOpts(mesKey) + '</select>' +
            '</div>' +
        '</div>' +

        // 3 KPIs de topo
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">' +
            '<div style="background:linear-gradient(180deg,rgba(59,130,246,0.10),rgba(59,130,246,0.02));border:1px solid rgba(59,130,246,0.30);border-radius:12px;padding:12px 14px;box-shadow:0 10px 30px rgba(59,130,246,0.10);backdrop-filter:blur(20px);">' +
                '<div style="font-size:10px;color:#3b82f6;text-transform:uppercase;letter-spacing:0.10em;font-weight:700;">Faturamento</div>' +
                '<div style="font-size:20px;font-weight:800;color:#fff;font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;margin-top:2px;">R$ ' + _finFmt(totalFat) + '</div>' +
            '</div>' +
            '<div style="background:linear-gradient(180deg,rgba(249,115,22,0.10),rgba(249,115,22,0.02));border:1px solid rgba(249,115,22,0.30);border-radius:12px;padding:12px 14px;box-shadow:0 10px 30px rgba(249,115,22,0.10);backdrop-filter:blur(20px);" title="Custo dos produtos vendidos + saídas operacionais (aluguel, tráfego, etc)">' +
                '<div style="font-size:10px;color:#f97316;text-transform:uppercase;letter-spacing:0.10em;font-weight:700;">Custo Operacional</div>' +
                '<div style="font-size:20px;font-weight:800;color:#fff;font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;margin-top:2px;">R$ ' + _finFmt(totalCusto + totalSaidasOp) + '</div>' +
                '<div style="font-size:9px;color:var(--text-dim);margin-top:2px;">Produtos R$ ' + _finFmt(totalCusto) + ' · Operacional R$ ' + _finFmt(totalSaidasOp) + '</div>' +
            '</div>' +
            '<div style="background:linear-gradient(180deg,rgba(52,211,153,0.10),rgba(52,211,153,0.02));border:1px solid rgba(52,211,153,0.30);border-radius:12px;padding:12px 14px;box-shadow:0 10px 30px rgba(52,211,153,0.10);backdrop-filter:blur(20px);">' +
                '<div style="font-size:10px;color:#34d399;text-transform:uppercase;letter-spacing:0.10em;font-weight:700;">Lucro Bruto</div>' +
                '<div style="font-size:20px;font-weight:800;color:#fff;font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;margin-top:2px;">R$ ' + _finFmt(totalLucroBruto) + '</div>' +
            '</div>' +
        '</div>' +

        // Card Break-even
        (function(){
            var breakEven = 16626;
            // "Já fiz" = lucro operacional do mês (bruto - saídas operacionais)
            var jaFiz = Math.max(0, lucroOperacional);
            var pct = Math.min(100, (jaFiz / breakEven) * 100);
            var falta = Math.max(0, breakEven - jaFiz);
            var bateu = jaFiz >= breakEven;
            var corBar = bateu ? '#34d399' : (pct >= 66 ? '#fbbf24' : (pct >= 33 ? '#f97316' : '#ef4444'));
            return '<div style="background:linear-gradient(180deg,rgba(139,92,246,0.10),rgba(139,92,246,0.02));border:1px solid rgba(139,92,246,0.30);border-radius:12px;padding:12px 16px;margin-bottom:16px;box-shadow:0 10px 30px rgba(139,92,246,0.10);backdrop-filter:blur(20px);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                    '<div style="display:flex;align-items:center;gap:8px;">' +
                        '<div style="width:26px;height:26px;border-radius:7px;background:linear-gradient(135deg,rgba(139,92,246,0.30),rgba(139,92,246,0.10));border:1px solid rgba(139,92,246,0.30);color:#a78bfa;display:flex;align-items:center;justify-content:center;">' +
                            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>' +
                        '</div>' +
                        '<div>' +
                            '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.10em;font-weight:700;">Break-even do mês</div>' +
                            '<div style="font-size:10px;color:var(--text-dim);">Meta: R$ ' + _finFmt(breakEven) + ' (pró-labore + operacional pessoal)</div>' +
                        '</div>' +
                    '</div>' +
                    '<div style="text-align:right;">' +
                        (bateu
                            ? '<div style="font-size:16px;font-weight:800;color:#34d399;font-family:JetBrains Mono,monospace;">✓ Batido!</div>' +
                              '<div style="font-size:10px;color:#34d399;">R$ ' + _finFmt(jaFiz - breakEven) + ' acima</div>'
                            : '<div style="font-size:16px;font-weight:800;color:' + corBar + ';font-family:JetBrains Mono,monospace;">R$ ' + _finFmt(jaFiz) + '</div>' +
                              '<div style="font-size:10px;color:var(--text-muted);">Falta R$ ' + _finFmt(falta) + '</div>'
                        ) +
                    '</div>' +
                '</div>' +
                '<div style="height:8px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                    '<div style="height:100%;background:linear-gradient(90deg,' + corBar + '80,' + corBar + ');border-radius:99px;width:' + pct + '%;transition:width 0.6s;box-shadow:0 0 12px ' + corBar + '80;"></div>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-dim);margin-top:4px;font-family:JetBrains Mono,monospace;">' +
                    '<span>R$ 0</span>' +
                    '<span style="color:' + corBar + ';font-weight:700;">' + pct.toFixed(0) + '%</span>' +
                    '<span>R$ ' + _finFmt(breakEven) + '</span>' +
                '</div>' +
            '</div>';
        })() +

        // Cards colapsáveis em 3D
        '<div style="perspective:1600px;perspective-origin:50% 20%;">' +
        '<div style="transform-style:preserve-3d;">';

    // ═════ CARD 1: VENDAS POR LOJA ═════
    var vExp = _FIN_EXPANSAO.vendas;
    html += _finCardCollapse({
        cor: '#a78bfa', corRgb: '139,92,246',
        icone: _FIN_ICONES.entradas,
        titulo: 'Vendas por loja',
        subtitulo: totalVendas + ' ' + (totalVendas === 1 ? 'venda em ' : 'vendas em ') + cardsLoja.length + ' ' + (cardsLoja.length === 1 ? 'loja' : 'lojas'),
        valor: 'R$ ' + _finFmt(totalFat),
        valorCor: '#3b82f6',
        expandido: vExp,
        toggle: '_finToggle(\'vendas\')',
        translateZ: 60,
        conteudoExp: vExp ? _finRenderConteudoVendas(cardsLoja, agrupadas.semLoja) : ''
    });

    // ═════ CARD 2: SAÍDAS OPERACIONAIS ═════
    var opExp = _FIN_EXPANSAO.saidasOp;
    html += _finCardCollapse({
        cor: '#f97316', corRgb: '249,115,22',
        icone: _FIN_ICONES.saidas,
        titulo: 'Saídas operacionais',
        subtitulo: listaSaidasOpPorLoja.length + ' ' + (listaSaidasOpPorLoja.length === 1 ? 'loja' : 'lojas'),
        valor: '- R$ ' + _finFmt(totalSaidasOp),
        valorCor: '#f97316',
        expandido: opExp,
        toggle: '_finToggle(\'saidasOp\')',
        translateZ: 45,
        conteudoExp: opExp ? _finRenderConteudoSaidasOp(listaSaidasOpPorLoja, saidasOp.semLoja, somaSemLoja) : ''
    });

    // ═════ CARD 3: LUCRO OPERACIONAL (não-colapsável) ═════
    var corLucroOp = lucroOperacional >= 0 ? '#34d399' : '#ef4444';
    html +=
        '<div style="background:linear-gradient(180deg,rgba(59,130,246,0.08),rgba(59,130,246,0.02));border:1px solid rgba(59,130,246,0.30);border-radius:14px;padding:14px 18px;margin-bottom:12px;box-shadow:0 15px 40px rgba(59,130,246,0.10);backdrop-filter:blur(20px);transform:translateZ(30px) rotateX(-0.5deg);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<div style="display:flex;align-items:center;gap:10px;">' +
                    '<div style="width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,rgba(59,130,246,0.30),rgba(59,130,246,0.10));display:flex;align-items:center;justify-content:center;color:#3b82f6;border:1px solid rgba(59,130,246,0.30);">' + _FIN_ICONES.lucro + '</div>' +
                    '<div>' +
                        '<div style="font-size:10px;color:#3b82f6;text-transform:uppercase;letter-spacing:0.12em;font-weight:700;">Lucro operacional</div>' +
                        '<div style="font-size:11px;color:var(--text-dim);">Lucro bruto − saídas operacionais</div>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:22px;font-weight:800;color:' + corLucroOp + ';font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;text-shadow:0 0 30px ' + (lucroOperacional >= 0 ? 'rgba(52,211,153,0.30)' : 'rgba(239,68,68,0.30)') + ';">R$ ' + _finFmt(lucroOperacional) + '</div>' +
            '</div>' +
        '</div>';

    // ═════ CARD 4: SAÍDAS PESSOAIS ═════
    var pesExp = _FIN_EXPANSAO.saidasPes;
    html += _finCardCollapse({
        cor: '#fbbf24', corRgb: '245,158,11',
        icone: _FIN_ICONES.pessoal,
        titulo: 'Saídas pessoais',
        subtitulo: saidasPessoais.length + ' ' + (saidasPessoais.length === 1 ? 'lançamento' : 'lançamentos') + ' no Fluxo de Caixa',
        valor: '- R$ ' + _finFmt(totalPessoal),
        valorCor: '#fbbf24',
        expandido: pesExp,
        toggle: '_finToggle(\'saidasPes\')',
        translateZ: 20,
        conteudoExp: pesExp ? _finRenderConteudoSaidasPes(saidasPessoais) : ''
    });

    // ═════ BARRA FINAL: SOBROU NO MÊS ═════
    var corSobra = sobraReal >= 0 ? '#34d399' : '#ef4444';
    html +=
        '<div style="background:linear-gradient(135deg,rgba(52,211,153,0.25),rgba(59,130,246,0.10));border:1px solid rgba(52,211,153,0.50);border-radius:14px;padding:18px 22px;box-shadow:0 30px 80px rgba(52,211,153,0.25),0 0 60px rgba(52,211,153,0.15),inset 0 2px 0 rgba(255,255,255,0.10);backdrop-filter:blur(20px);transform:translateZ(80px) rotateX(-2deg);margin-bottom:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                '<div style="display:flex;align-items:center;gap:12px;">' +
                    '<div style="width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,#34d399,#22c55e);display:flex;align-items:center;justify-content:center;color:#fff;box-shadow:0 8px 30px rgba(52,211,153,0.50);">' + _FIN_ICONES.sobra + '</div>' +
                    '<div>' +
                        '<div style="font-size:11px;color:#34d399;text-transform:uppercase;letter-spacing:0.16em;font-weight:800;">Sobrou no mês</div>' +
                        '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Lucro operacional − saídas pessoais</div>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:30px;font-weight:800;color:' + corSobra + ';font-family:JetBrains Mono,monospace;letter-spacing:-0.03em;text-shadow:0 0 40px ' + (sobraReal >= 0 ? 'rgba(52,211,153,0.50)' : 'rgba(239,68,68,0.50)') + ';">R$ ' + _finFmt(sobraReal) + '</div>' +
            '</div>' +
        '</div>';

    // ═════ CARD 5: ROCE (ranking por retorno) ═════
    var roceExp = !!_FIN_EXPANSAO.roce;
    html += _finCardCollapse({
        cor: '#fbbf24', corRgb: '245,158,11',
        icone: _FIN_ICONES.trofeu,
        titulo: 'ROCE — Ranking por retorno',
        subtitulo: 'Qual negócio dá mais retorno pelo capital investido',
        valor: '',
        valorCor: '#fbbf24',
        expandido: roceExp,
        toggle: '_finToggle(\'roce\')',
        translateZ: 15,
        conteudoExp: roceExp ? '<div id="fin-visao-roce-wrap" style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(245,158,11,0.15);"></div>' : ''
    });

    // ═════ CARD 6: DRE MENSAL ═════
    var dreExp = !!_FIN_EXPANSAO.dre;
    html += _finCardCollapse({
        cor: '#a78bfa', corRgb: '139,92,246',
        icone: _FIN_ICONES.clipboard,
        titulo: 'DRE Mensal',
        subtitulo: 'Demonstração de Resultado formal (contábil)',
        valor: '',
        valorCor: '#a78bfa',
        expandido: dreExp,
        toggle: '_finToggle(\'dre\')',
        translateZ: 10,
        conteudoExp: dreExp ? '<div id="fin-visao-dre-wrap" style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(139,92,246,0.15);"></div>' : ''
    });

    html +=
        '</div>' + // preserve-3d
        '</div>'; // perspective

    el.innerHTML = html;

    // Renderizar ROCE / DRE dentro dos wrappers após injetar o HTML
    // Estratégia: MOVER o DOM existente de analise-roce/analise-dre (que ficaram órfãos
    // ao remover a aba Análise) pra dentro dos wrappers colapsáveis
    if (roceExp) {
        var roceWrap = document.getElementById('fin-visao-roce-wrap');
        var roceOrig = document.getElementById('analise-roce');
        if (roceWrap && roceOrig) {
            roceWrap.appendChild(roceOrig);
            roceOrig.style.display = 'block';
            try { if (typeof renderROCE === 'function') renderROCE(); } catch(e){ console.warn('renderROCE erro:', e); }
        }
    } else {
        // Se colapsou, esconde de volta pra evitar duplicar
        var roceOrigOff = document.getElementById('analise-roce');
        if (roceOrigOff) roceOrigOff.style.display = 'none';
    }
    if (dreExp) {
        var dreWrap = document.getElementById('fin-visao-dre-wrap');
        var dreOrig = document.getElementById('analise-dre');
        if (dreWrap && dreOrig) {
            dreWrap.appendChild(dreOrig);
            dreOrig.style.display = 'block';
            try { if (typeof renderDRE === 'function') renderDRE(); } catch(e){ console.warn('renderDRE erro:', e); }
        }
    } else {
        var dreOrigOff = document.getElementById('analise-dre');
        if (dreOrigOff) dreOrigOff.style.display = 'none';
    }
}
// Card colapsável genérico com efeito 3D
function _finCardCollapse(cfg) {
    return '<div style="background:linear-gradient(180deg,rgba(' + cfg.corRgb + ',0.08),rgba(' + cfg.corRgb + ',0.02));border:1px solid rgba(' + cfg.corRgb + ',0.30);border-radius:14px;padding:14px 18px;margin-bottom:12px;box-shadow:0 15px 40px rgba(' + cfg.corRgb + ',0.10);backdrop-filter:blur(20px);transform:translateZ(' + cfg.translateZ + 'px) rotateX(-0.5deg);">' +
            '<div onclick="' + cfg.toggle + '" style="display:flex;justify-content:space-between;align-items:center;cursor:pointer;user-select:none;">' +
                '<div style="display:flex;align-items:center;gap:10px;">' +
                    '<div style="width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,rgba(' + cfg.corRgb + ',0.30),rgba(' + cfg.corRgb + ',0.10));display:flex;align-items:center;justify-content:center;color:' + cfg.cor + ';border:1px solid rgba(' + cfg.corRgb + ',0.30);">' + cfg.icone + '</div>' +
                    '<div>' +
                        '<div style="font-size:12px;color:var(--text-main);font-weight:700;">' + cfg.titulo + '</div>' +
                        '<div style="font-size:10px;color:var(--text-dim);">' + cfg.subtitulo + '</div>' +
                    '</div>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:12px;">' +
                    '<div style="font-size:18px;font-weight:800;color:' + cfg.valorCor + ';font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;">' + cfg.valor + '</div>' +
                    '<div style="color:var(--text-dim);font-size:12px;transform:rotate(' + (cfg.expandido ? '90' : '0') + 'deg);transition:transform 0.2s;">▸</div>' +
                '</div>' +
            '</div>' +
            cfg.conteudoExp +
        '</div>';
}
// Conteúdo expandido: VENDAS por loja
function _finRenderConteudoVendas(cardsLoja, semLoja) {
    var html = '<div style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(139,92,246,0.15);display:flex;flex-direction:column;gap:14px;">';

    cardsLoja.forEach(function(cardData){
        var loja = cardData.loja;
        var vendas = cardData.vendas.slice().sort(function(a, b){
            var da = new Date(a.data + 'T12:00:00');
            var db = new Date(b.data + 'T12:00:00');
            return db - da;
        });
        var corMargem = _finCorMargem(cardData.margem);
        var corLuc = cardData.lucroTotal >= 0 ? '#34d399' : '#ef4444';

        html += '<div>' +
            // Header loja
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;padding:4px 0;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-main);">' + _esc(loja.nome) + '</div>' +
                '<div style="font-size:10px;color:var(--text-dim);font-family:JetBrains Mono,monospace;">' +
                    vendas.length + ' vendas · R$ ' + _finFmt(cardData.fatTotal) + ' · lucro <span style="color:' + corLuc + ';font-weight:700;">R$ ' + _finFmt(cardData.lucroTotal) + '</span> · <span style="color:' + corMargem.txt + ';font-weight:700;">' + cardData.margem.toFixed(0) + '%</span>' +
                '</div>' +
            '</div>' +
            // Cabeçalho tabela
            '<div style="display:grid;grid-template-columns:60px 1fr 90px 90px 90px 55px;gap:8px;padding:5px 10px;color:var(--text-dim);font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;background:rgba(255,255,255,0.02);border-radius:6px;margin-bottom:4px;">' +
                '<div>Data</div><div>Produto</div><div style="text-align:right;">Fat</div><div style="text-align:right;">Custo</div><div style="text-align:right;">Lucro</div><div style="text-align:right;">Mrg</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:3px;">';

        vendas.forEach(function(v){
            var fat   = (parseFloat(v.precoFinal) || 0) * (parseInt(v.quantidade) || 1);
            var custo = (parseFloat(v.custoUnitario) || 0) * (parseInt(v.quantidade) || 1);
            var lucro = parseFloat(v.lucroTotal);
            if (isNaN(lucro)) lucro = fat - custo;
            var mrg   = fat > 0 ? (lucro / fat * 100) : 0;
            var corM  = _finCorMargem(mrg);
            var vCorLuc = lucro >= 0 ? '#34d399' : '#ef4444';
            var dt = '';
            if (v.data) {
                var d = new Date(v.data + (String(v.data).length === 10 ? 'T12:00:00' : ''));
                if (!isNaN(d.getTime())) dt = d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
            }
            var nomeProd = v.produtoNome || v.produto || 'Produto';
            var qtd = parseInt(v.quantidade) || 1;
            if (qtd > 1) nomeProd += ' (' + qtd + 'un)';
            if (v.origem === 'livre') nomeProd += ' ⚡';

            html += '<div style="display:grid;grid-template-columns:60px 1fr 90px 90px 90px 55px;gap:8px;padding:6px 10px;font-size:11px;background:rgba(255,255,255,0.015);border:1px solid rgba(255,255,255,0.03);border-radius:6px;align-items:center;">' +
                    '<div style="color:var(--text-dim);font-family:JetBrains Mono,monospace;">' + dt + '</div>' +
                    '<div style="color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(nomeProd) + '</div>' +
                    '<div style="text-align:right;font-family:JetBrains Mono,monospace;color:#3b82f6;font-weight:700;">R$ ' + _finFmt(fat) + '</div>' +
                    '<div style="text-align:right;font-family:JetBrains Mono,monospace;color:#f97316;">R$ ' + _finFmt(custo) + '</div>' +
                    '<div style="text-align:right;font-family:JetBrains Mono,monospace;color:' + vCorLuc + ';font-weight:800;">R$ ' + _finFmt(lucro) + '</div>' +
                    '<div style="text-align:right;font-family:JetBrains Mono,monospace;color:' + corM.txt + ';font-weight:700;font-size:10px;">' + mrg.toFixed(0) + '%</div>' +
                '</div>';
        });
        html += '</div></div>';
    });

    // Vendas sem loja
    if (semLoja.length > 0) {
        var totFat  = semLoja.reduce(function(s,v){ return s + ((parseFloat(v.precoFinal)||0) * (parseInt(v.quantidade)||1)); }, 0);
        html += '<div style="padding:8px 12px;background:rgba(107,114,128,0.05);border:1px dashed rgba(107,114,128,0.30);border-radius:8px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-dim);">' +
                '<div>⚠️ ' + semLoja.length + ' vendas sem loja vinculada</div>' +
                '<div style="font-family:JetBrains Mono,monospace;">R$ ' + _finFmt(totFat) + '</div>' +
            '</div>' +
        '</div>';
    }

    html += '</div>';
    return html;
}
// Conteúdo expandido: SAÍDAS OPERACIONAIS
function _finRenderConteudoSaidasOp(lista, semLoja, somaSemLoja) {
    var html = '<div style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(249,115,22,0.15);display:flex;flex-direction:column;gap:10px;">';

    lista.forEach(function(item){
        var loja = item.loja;
        var movs = item.movs.slice().sort(function(a,b){ return (parseFloat(b.valor) || 0) - (parseFloat(a.valor) || 0); });

        html += '<div>' +
            '<div style="display:flex;justify-content:space-between;padding:5px 0;margin-bottom:6px;">' +
                '<div style="font-size:12px;font-weight:700;color:var(--text-main);">' + _esc(loja.nome) + '</div>' +
                '<div style="font-size:12px;font-weight:800;color:#f97316;font-family:JetBrains Mono,monospace;">- R$ ' + _finFmt(item.total) + '</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:3px;">';

        movs.forEach(function(m){
            var dt = '';
            if (m.data) {
                var d = new Date(m.data + 'T12:00:00');
                if (!isNaN(d.getTime())) dt = d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
            }
            var desc = m.descricao || m.categoria || '(sem descrição)';
            html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 10px;background:rgba(255,255,255,0.015);border:1px solid rgba(255,255,255,0.03);border-radius:6px;font-size:11px;gap:8px;">' +
                    '<div style="display:flex;gap:8px;align-items:center;flex:1;min-width:0;">' +
                        '<div style="color:var(--text-dim);font-family:JetBrains Mono,monospace;flex-shrink:0;width:44px;">' + dt + '</div>' +
                        '<div style="color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(desc) + '</div>' +
                    '</div>' +
                    '<div style="font-family:JetBrains Mono,monospace;color:#f97316;font-weight:700;flex-shrink:0;">- R$ ' + _finFmt(m.valor) + '</div>' +
                    '<button onclick="editarMovimentacao(' + m.id + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;padding:2px;display:flex;align-items:center;" title="Editar">' + _FIN_ICONES.edit + '</button>' +
                '</div>';
        });
        html += '</div></div>';
    });

    if (semLoja.length > 0) {
        html += '<div style="padding:8px 12px;background:rgba(107,114,128,0.05);border:1px dashed rgba(107,114,128,0.30);border-radius:8px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-dim);">' +
                '<div>⚠️ ' + semLoja.length + ' saídas sem loja vinculada</div>' +
                '<div style="font-family:JetBrains Mono,monospace;">- R$ ' + _finFmt(somaSemLoja) + '</div>' +
            '</div>' +
        '</div>';
    }

    html += '</div>';
    return html;
}
// Conteúdo expandido: SAÍDAS PESSOAIS
function _finRenderConteudoSaidasPes(saidasPessoais) {
    var html = '<div style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(245,158,11,0.15);display:flex;flex-direction:column;gap:3px;">';

    if (saidasPessoais.length === 0) {
        html += '<div style="text-align:center;padding:20px;color:var(--text-dim);font-size:11px;font-style:italic;">Nenhuma saída no Fluxo de Caixa nesse mês.</div>';
    } else {
        saidasPessoais.forEach(function(m){
            var dt = '';
            if (m.data) {
                var d = new Date(m.data + 'T12:00:00');
                if (!isNaN(d.getTime())) dt = d.toLocaleDateString('pt-BR', { day:'2-digit', month:'2-digit' });
            }
            var desc = m.descricao || m.categoria || '(sem descrição)';
            html += '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:rgba(255,255,255,0.015);border:1px solid rgba(255,255,255,0.03);border-radius:6px;font-size:11px;gap:8px;">' +
                    '<div style="display:flex;gap:8px;align-items:center;flex:1;min-width:0;">' +
                        '<div style="color:var(--text-dim);font-family:JetBrains Mono,monospace;flex-shrink:0;width:44px;">' + dt + '</div>' +
                        '<div style="color:var(--text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(desc) + '</div>' +
                    '</div>' +
                    '<div style="font-family:JetBrains Mono,monospace;color:#fbbf24;font-weight:700;flex-shrink:0;">- R$ ' + _finFmt(m.valor) + '</div>' +
                    '<button onclick="editarMovimentacao(' + m.id + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;padding:2px;display:flex;align-items:center;" title="Editar">' + _FIN_ICONES.edit + '</button>' +
                '</div>';
        });
    }

    html += '</div>';
    return html;
}
