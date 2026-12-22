// Entradas, saídas e transferências

// Mapa fixo de subcategorias por natureza (Fase 1 UI)
// NÃO cria novas naturezas. Mantido em memória; personalizadas vêm de _ler('fin-subcats-custom')
var _NAT_SUBCATS = {
    operacional:   ['Tráfego pago','Aluguel','Energia','Combustível','Contador','Montagem','Frete','Taxas','Manutenção','Outros'],
    estoque:       ['Compra de mercadoria','Reposição de estoque','Outros'],
    socios:        ['Pró-labore','Retirada','Distribuição de lucros','Aporte','Acerto entre sócios'],
    transferencia: ['Entre caixas','Para conta bancária','Outros'],
    ajuste:        ['Correção de saldo','Estorno','Outros']
};
// Slug estável (usado como valor persistido em mov.subcategoria)
function _finSlug(s) {
    return String(s || '').toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
}
// Carrega subcategorias personalizadas do storage — { operacional:['Manutenção loja',...], ... }
function _finLerSubcatsCustom() {
    var d = _ler('fin-subcats-custom');
    if (!d || typeof d !== 'object' || Array.isArray(d)) return {};
    return d;
}
async function _finSalvarSubcatCustom(natureza, nome) {
    if (!natureza || !nome) return;
    var custom = _finLerSubcatsCustom();
    if (!custom[natureza]) custom[natureza] = [];
    if (custom[natureza].indexOf(nome) === -1) {
        custom[natureza].push(nome);
        try { await _salvar('fin-subcats-custom', custom); } catch(e) { console.warn('[Fase1 UI] Falha ao salvar subcat custom:', e); }
    }
}
// Preenche o select de subcategoria baseado na natureza selecionada
function _finRenderSubcats(natureza, selecionado) {
    var sel = document.getElementById('finMovSubcat');
    if (!sel) return;
    sel.innerHTML = '';
    if (!natureza || !_NAT_SUBCATS[natureza]) return;
    var custom = _finLerSubcatsCustom()[natureza] || [];
    var todas = _NAT_SUBCATS[natureza].concat(custom);
    // opção vazia
    var opt0 = document.createElement('option');
    opt0.value = ''; opt0.textContent = '— selecione —';
    sel.appendChild(opt0);
    todas.forEach(function(nome){
        var o = document.createElement('option');
        o.value = nome;
        o.textContent = nome;
        if (selecionado && (selecionado === nome || _finSlug(selecionado) === _finSlug(nome))) o.selected = true;
        sel.appendChild(o);
    });
    // sempre a opção "Personalizada" no fim
    var op = document.createElement('option');
    op.value = '__custom__';
    op.textContent = '+ Personalizada';
    sel.appendChild(op);
}
function atualizarCamposMovimentacao() {
    const tipo = document.getElementById('finMovTipo')?.value;
    const divDest = document.getElementById('finMovCaixaDestinoDiv');
    if (divDest) divDest.style.display = tipo === 'transferencia' ? '' : 'none';

    // Natureza + Subcategoria — nova classificação
    var elNat = document.getElementById('finMovNatureza');
    var divSub = document.getElementById('finMovSubcatDiv');
    var divSubCustom = document.getElementById('finMovSubcatCustomDiv');
    var natureza = elNat ? elNat.value : '';

    // Auto-sugerir natureza quando o Tipo indicar diretamente
    if (elNat && !natureza) {
        if (tipo === 'transferencia')   { elNat.value = 'transferencia'; natureza = 'transferencia'; }
        else if (tipo === 'prolabore')  { elNat.value = 'socios';        natureza = 'socios'; }
    }

    if (natureza) {
        _finRenderSubcats(natureza, null);
        if (divSub) divSub.style.display = '';
        // Pré-selecionar subcategoria padrão pra fluxos conhecidos
        var sel = document.getElementById('finMovSubcat');
        if (sel && tipo === 'transferencia' && natureza === 'transferencia') sel.value = 'Entre caixas';
        if (sel && tipo === 'prolabore' && natureza === 'socios') sel.value = 'Pró-labore';
    } else {
        if (divSub) divSub.style.display = 'none';
    }

    // Subcategoria custom: só mostra se "Personalizada" selecionada
    var subSel = document.getElementById('finMovSubcat');
    var isCustom = subSel && subSel.value === '__custom__';
    if (divSubCustom) divSubCustom.style.display = isCustom ? '' : 'none';
}
// Só mostra/esconde o campo Personalizada — NÃO reconstrói o <select> de subcategoria
function _finMovToggleCustom() {
    var subSel = document.getElementById('finMovSubcat');
    var divSubCustom = document.getElementById('finMovSubcatCustomDiv');
    if (!subSel || !divSubCustom) return;
    divSubCustom.style.display = (subSel.value === '__custom__') ? '' : 'none';
}
async function salvarMovimentacao() {
    const tipo  = document.getElementById('finMovTipo')?.value;
    const caixaId = document.getElementById('finMovCaixa')?.value;
    const valor = parseFloat(document.getElementById('finMovValor')?.value) || 0;
    if (!caixaId || valor <= 0) { mostrarMensagem('msg-fin-mov','Selecione caixa e informe valor','error'); return; }

    // ─── Nova classificação (Fase 1 UI) ───
    const natureza = document.getElementById('finMovNatureza')?.value || '';
    let subcatValor = document.getElementById('finMovSubcat')?.value || '';
    let subcatCustom = document.getElementById('finMovSubcatCustom')?.value?.trim() || '';
    if (!natureza) { mostrarMensagem('msg-fin-mov','Selecione a natureza','error'); return; }
    if (!subcatValor) { mostrarMensagem('msg-fin-mov','Selecione a subcategoria','error'); return; }
    if (subcatValor === '__custom__') {
        if (!subcatCustom) { mostrarMensagem('msg-fin-mov','Informe o nome da subcategoria personalizada','error'); return; }
        subcatValor = subcatCustom;
        // Persistir pra reutilização futura
        await _finSalvarSubcatCustom(natureza, subcatCustom);
    }

    // ─── Compatibilidade com sistema antigo (mantém categoria/tipoSaida coerentes) ───
    // Categoria legada — derivada da natureza+subcategoria, garantindo que o resto do app continue funcionando
    const categoriaLegada = _finDerivarCategoriaLegada(natureza, subcatValor);
    const tipoSaidaLegado = (tipo === 'saida')
        ? (natureza === 'estoque' ? 'investimento' : 'custo')
        : null;
    const lojaId    = document.getElementById('finMovLoja')?.value || null;

    const mov = {
        id: Date.now(),
        tipo, caixaId, valor,
        caixaDestinoId: document.getElementById('finMovCaixaDestino')?.value || null,
        // ─── NOVOS CAMPOS (Fase 1 UI) ───
        natureza: natureza,
        subcategoria: _finSlug(subcatValor),
        subcategoriaLabel: subcatValor,
        subcategoriaCustom: (document.getElementById('finMovSubcat')?.value === '__custom__') ? subcatCustom : null,
        classificacaoManual: true,
        // ─── CAMPOS EXISTENTES (mantidos p/ compat) ───
        categoria:  categoriaLegada,
        tipoSaida:  tipoSaidaLegado,
        lojaId:     lojaId,
        data:       document.getElementById('finMovData')?.value,
        descricao:  document.getElementById('finMovDesc')?.value,
        criadoEm:   new Date().toISOString()
    };

    const movs = [...(_ler('fin-movs') || []), mov];
    try {
        await _salvar('fin-movs', movs);
        document.getElementById('finMovValor').value = '';
        document.getElementById('finMovDesc').value  = '';
        if (document.getElementById('finMovSubcatCustom')) document.getElementById('finMovSubcatCustom').value = '';
        mostrarMensagem('msg-fin-mov','✓ Movimentação registrada!','success');
        renderHistoricoMovimentacoes();
        renderContasList();
        if (typeof renderDashboard === 'function') renderDashboard();
    } catch(e) {
        mostrarMensagem('msg-fin-mov','❌ Erro ao salvar. Tente novamente.','error');
    }
}
// Deriva a categoria legada a partir da nova natureza+subcat
// Mapeia pras categorias já existentes no sistema pra que UI/cálculos antigos continuem coerentes.
// Se não encontrar, usa 'outros' (existente).
function _finDerivarCategoriaLegada(natureza, subcatLabel) {
    var slug = _finSlug(subcatLabel);
    // Mapeamentos que preservam o comportamento de calcularSaldoCaixa e telas antigas
    if (natureza === 'operacional') {
        if (slug === 'trafego_pago') return 'trafego';
        if (slug === 'frete')        return 'frete';
        return 'operacional';
    }
    if (natureza === 'estoque') {
        if (slug === 'reposicao_de_estoque') return 'reposicao_estoque';
        return 'estoque';
    }
    if (natureza === 'socios') {
        if (slug === 'pro_labore')            return 'prolabore';
        if (slug === 'aporte')                return 'aporte_pessoal';
        if (slug === 'distribuicao_de_lucros')return 'retirada_lucro';
        if (slug === 'retirada')              return 'pessoal_retirada';
        if (slug === 'acerto_entre_socios')   return 'ajuste_manual';
        return 'retirada_lucro';
    }
    if (natureza === 'transferencia') return 'outros';
    if (natureza === 'ajuste')        return 'ajuste_manual';
    return 'outros';
}
async function registrarEntradaFinanceira(venda, caixaIdManual) {
    const caixas   = (_ler('fin-caixas') || []);
    const produtos = (_ler('produtos') || []);
    const metricas = (_ler('metricas') || []);
    const obrigacoes = _ler('fin-obrigacoes') || [];
    const prod     = produtos.find(p => String(p.id) === String(venda.produtoId) || p.nome === venda.produtoNome);

    // Detectar caixa por manual > loja do produto
    let caixa = null;
    if (caixaIdManual) {
        caixa = caixas.find(c => c.id == caixaIdManual);
    } else if (prod?.loja) {
        caixa = caixas.find(c => String(c.lojaId) === String(prod.loja));
    }
    if (!caixa) return;

    const movs = [...(_ler('fin-movs') || [])];
    const receita       = (venda.precoFinal || 0) * (venda.quantidade || 1);
    const custoReposicao= (venda.custoUnitario || 0) * (venda.quantidade || 1);
    const lucroTotal    = venda.lucroTotal || 0;

    // CPL médio do produto para estimar ads
    const metricasProd = metricas.filter(m => m.produto === venda.produtoNome || m.produto == venda.produtoId);
    const totalTrafego = metricasProd.reduce((s,m) => s+(parseFloat(m.trafego)||0), 0);
    const totalLeads   = metricasProd.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const cplMedio     = totalLeads > 0 ? totalTrafego / totalLeads : 0;
    const custoAds     = cplMedio * (venda.quantidade || 1);

    // Distribuição — respeitar % de lucro da sociedade
    const _meuLucroPct  = parseFloat(venda.meuLucroPct ?? 100) / 100;
    const lucroLiq      = Math.max(lucroTotal - custoAds, 0) * _meuLucroPct;
    const proLabore     = lucroLiq * 0.30;
    const setenta       = lucroLiq * 0.70;

    // Contas a pagar pendentes
    const contasPendentes   = obrigacoes.filter(o => o.tipo === 'pagar' && (o.pago||0) < o.valor);
    const totalPendente     = contasPendentes.reduce((s,o) => s+Math.max(o.valor-(o.pago||0),0), 0);
    const pagarContas       = Math.min(setenta, totalPendente);
    const lucroLivre        = Math.max(setenta - pagarContas, 0);

    const paraEstoque    = lucroLivre * 0.70;
    const paraMelhorias  = lucroLivre * 0.20;
    const paraEmergencia = lucroLivre * 0.10;

    const agora = new Date().toISOString();
    const data  = venda.data;
    const base  = { caixaId: caixa.id, data, criadoEm: agora, autoGerado: true, produtoNome: venda.produtoNome, vendaId: venda.id }; // 2026.12.15: liga as movimentações à venda (editar/cancelar no CRM)

    // 1. Entrada principal (receita bruta)
    movs.push({ ...base, id: Date.now(),     tipo:'entrada', valor: receita,        categoria:'venda',       descricao:`Venda: ${venda.quantidade}x ${venda.produtoNome}`, lucro: lucroTotal, proLaboreReservado: proLabore });

    // 2. Reserva para repor estoque
    movs.push({ ...base, id: Date.now()+1,   tipo:'saida',   valor: custoReposicao, categoria:'reposicao_estoque', descricao:`Reserva reposição: ${venda.produtoNome}` });

    // 3. Caixa de tráfego (se há estimativa)
    if (custoAds > 0) {
        movs.push({ ...base, id: Date.now()+2, tipo:'saida', valor: custoAds, categoria:'trafego', descricao:`Custo ads proporcional: ${venda.produtoNome} (CPL R$${cplMedio.toFixed(2)})` });
    }

    // 4. Pró-labore reservado
    movs.push({ ...base, id: Date.now()+3,   tipo:'saida',   valor: proLabore,      categoria:'prolabore',   descricao:`Pró-labore 30%: ${venda.produtoNome}`, proLaboreReservado: proLabore });

    // 5. Abate de contas a pagar (se houver)
    if (pagarContas > 0) {
        movs.push({ ...base, id: Date.now()+4, tipo:'saida', valor: pagarContas, categoria:'contas_pagar', descricao:`Abate contas a pagar: ${venda.produtoNome}` });
    }

    // 6. Reserva para comprar mais estoque (70% do lucro livre)
    if (paraEstoque > 0) {
        movs.push({ ...base, id: Date.now()+5, tipo:'saida', valor: paraEstoque, categoria:'reserva_estoque', descricao:`Reserva compra estoque (70% lucro livre): ${venda.produtoNome}` });
    }

    // 7. Melhorias operacionais (20%)
    if (paraMelhorias > 0) {
        movs.push({ ...base, id: Date.now()+6, tipo:'saida', valor: paraMelhorias, categoria:'melhorias_op', descricao:`Melhorias operacionais (20%): ${venda.produtoNome}` });
    }

    // 8. Fundo de emergência (10%)
    if (paraEmergencia > 0) {
        movs.push({ ...base, id: Date.now()+7, tipo:'saida', valor: paraEmergencia, categoria:'fundo_emergencia', descricao:`Fundo de emergência (10%): ${venda.produtoNome}` });
    }

    await _salvar('fin-movs', movs);
    verificarAlertasCompra(caixa.id);
}
async function verificarAlertasCompra(caixaId) {
    const compras = _ler('fin-compras') || [];
    const saldo   = calcularSaldoCaixa(caixaId).saldoDisponivel;
    const aAtualizar = compras.filter(c => c.caixaId == caixaId && !c.alertaDisparado && saldo >= c.valorTotal);
    if (!aAtualizar.length) return;
    const cs = [...compras];
    aAtualizar.forEach(compra => {
        const idx = cs.findIndex(c => c.id === compra.id);
        if (idx !== -1) cs[idx].alertaDisparado = true;
    });
    await _salvar('fin-compras', cs);
}
function renderHistoricoMovimentacoes() {
    const el = document.getElementById('fin-historico-content');
    if (!el) return;
    const movs     = (_ler('fin-movs') || []);
    const caixas   = (_ler('fin-caixas') || []);
    const lojas    = (_ler('lojas') || []);
    const filtroCaixa = document.getElementById('finMovFiltrosCaixa')?.value;
    const filtroPer   = document.getElementById('finMovFiltrosPeriodo')?.value;

    const hoje = new Date();
    let dataCorte = null;
    if (filtroPer === 'mes_atual') dataCorte = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    else if (filtroPer === '30') { dataCorte = new Date(); dataCorte.setDate(dataCorte.getDate()-30); }
    else if (filtroPer === '90') { dataCorte = new Date(); dataCorte.setDate(dataCorte.getDate()-90); }

    const filtradas = movs.filter(m => {
        const dentroData = !dataCorte || new Date(m.data || m.criadoEm) >= dataCorte;
        const dentroCaixa = !filtroCaixa || m.caixaId == filtroCaixa;
        return dentroData && dentroCaixa;
    }).sort((a,b) => new Date(b.criadoEm) - new Date(a.criadoEm));

    if (!filtradas.length) { el.innerHTML = '<div class="no-data" style="padding:30px;">Nenhuma movimentação no período</div>'; return; }

    const tipoLabel = { entrada:'📥 Entrada', saida:'📤 Saída', transferencia:'🔄 Transferência', prolabore:'💰 Pró-labore' };
    const tipoColor = { entrada:'var(--green)', saida:'var(--red)', transferencia:'var(--blue)', prolabore:'#ffc107' };
    const catLabel  = { venda:'💰 Venda', trafego:'📢 Tráfego', frete:'🚚 Frete', estoque:'📦 Estoque', operacional:'⚙️ Operacional', prolabore:'👤 Pró-labore', retirada_lucro:'💵 Retirada', imposto:'🧾 Imposto', outros:'📝 Outros' };

    // Considera default 'custo' nas saídas antigas
    const tipoSaidaDe = m => (m.tipo === 'saida' ? (m.tipoSaida || 'custo') : null);

    const totalEnt = filtradas.filter(m => m.tipo === 'entrada').reduce((s, m) => s + (m.valor||0), 0);
    const saidasCusto = filtradas.filter(m => m.tipo === 'saida' && tipoSaidaDe(m) === 'custo');
    const saidasInvest= filtradas.filter(m => m.tipo === 'saida' && tipoSaidaDe(m) === 'investimento');
    const totalSaiCusto = saidasCusto.reduce((s, m) => s + (m.valor||0), 0);
    const totalSaiInvest= saidasInvest.reduce((s, m) => s + (m.valor||0), 0);

    el.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:16px;">
                <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:10px;color:var(--green);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">Entradas</div>
                    <div style="font-size:20px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${totalEnt.toLocaleString('pt-BR',{maximumFractionDigits:0})}</div>
                </div>
                <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:10px;color:var(--red);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">💸 Saídas (custo)</div>
                    <div style="font-size:20px;font-weight:700;color:var(--red);font-family:JetBrains Mono,monospace;">R$ ${totalSaiCusto.toLocaleString('pt-BR',{maximumFractionDigits:0})}</div>
                </div>
                <div style="background:rgba(124,58,237,0.06);border:1px solid rgba(124,58,237,0.20);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:10px;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;">📦 Investimento (mercadoria)</div>
                    <div style="font-size:20px;font-weight:700;color:var(--purple-light);font-family:JetBrains Mono,monospace;">R$ ${totalSaiInvest.toLocaleString('pt-BR',{maximumFractionDigits:0})}</div>
                </div>
            </div>
            ${filtradas.map(m => {
        const cx = caixas.find(c => c.id == m.caixaId);
        const cxDest = m.caixaDestinoId ? caixas.find(c => c.id == m.caixaDestinoId) : null;
        const lojaObj= m.lojaId ? lojas.find(l => String(l.id) === String(m.lojaId)) : null;
        const cor = tipoColor[m.tipo] || 'var(--text-muted)';
        const sinal = m.tipo === 'entrada' ? '+' : m.tipo === 'saida' ? '-' : '⇄';
        // Tag de tipo de saída
        let tagSaida = '';
        if (m.tipo === 'saida') {
            const ts = tipoSaidaDe(m);
            if (ts === 'investimento') {
                tagSaida = '<span style="background:rgba(124,58,237,0.10);border:1px solid rgba(124,58,237,0.30);color:var(--purple-light);font-size:9px;font-weight:700;padding:2px 7px;border-radius:5px;margin-left:6px;text-transform:uppercase;letter-spacing:0.04em;">📦 INVESTIMENTO</span>';
            } else {
                tagSaida = '<span style="background:rgba(244,63,94,0.06);border:1px solid rgba(244,63,94,0.18);color:var(--red);font-size:9px;font-weight:700;padding:2px 7px;border-radius:5px;margin-left:6px;text-transform:uppercase;letter-spacing:0.04em;">💸 CUSTO</span>';
            }
        }
        const tagLoja = lojaObj ? `<span style="color:var(--blue);font-size:10px;font-weight:600;margin-left:6px;">📍 ${lojaObj.nome}</span>` : '';
        const tagVL = m.origem === 'venda_livre' ? '<span style="background:rgba(16,185,129,0.10);border:1px solid rgba(16,185,129,0.30);color:var(--green);font-size:9px;font-weight:700;padding:2px 7px;border-radius:5px;margin-left:6px;text-transform:uppercase;letter-spacing:0.04em;">⚡ VENDA LIVRE</span>' : '';
        return `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid ${cor};border-radius:8px;padding:10px 14px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;font-size:12px;gap:10px;">
                    <div style="flex:1;min-width:0;">
                        <div style="font-weight:600;color:var(--text-main);display:flex;align-items:center;flex-wrap:wrap;">
                            <span>${tipoLabel[m.tipo]||m.tipo} ${catLabel[m.categoria]||''}</span>${tagSaida}${tagLoja}${tagVL}
                        </div>
                        <div style="color:var(--text-muted);">${cx?.nome||'?'} ${cxDest?'→ '+cxDest.nome:''} ${m.data?'· '+m.data:''} ${m.autoGerado?'<span style="color:var(--text-dim);font-size:10px;">auto</span>':''}</div>
                        ${m.descricao?`<div style="color:var(--text-dim);font-size:11px;">${m.descricao}</div>`:''}
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                        <div style="font-size:18px;font-weight:700;color:${cor};font-family:JetBrains Mono,monospace;">${sinal} R$ ${(m.valor||0).toFixed(2)}</div>
                        ${m.tipo === 'saida' ? `<button onclick="abrirEdicaoMovimentacao(${m.id})" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:4px 9px;font-size:10px;border-radius:6px;cursor:pointer;font-family:inherit;font-weight:600;" title="Editar tipo/loja">✏️</button>` : ''}
                        <button onclick="deletarMovimentacao(${m.id})" class="btn-danger" style="padding:3px 8px;font-size:10px;">🗑️</button>
                    </div>
                </div>`;
    }).join('')}`;
}
// ─── Editar movimentação (tipo de saída, loja, categoria) ───
function abrirEdicaoMovimentacao(id) {
    var movs = _ler('fin-movs') || [];
    var m = movs.find(function(x){ return x.id === id; });
    if (!m) return;
    var lojas = _ler('lojas') || [];
    var lojaObj = m.lojaId ? lojas.find(function(l){ return String(l.id) === String(m.lojaId); }) : null;
    var tsAtual = m.tipoSaida || 'custo';

    // Modal overlay simples reusando padrão do app
    var areaId = 'mov-edit-modal-area';
    var prev = document.getElementById(areaId);
    if (prev) prev.remove();
    var modal = document.createElement('div');
    modal.id = areaId;
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';

    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(168,85,247,0.25);border-radius:18px;padding:24px;width:100%;max-width:500px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;gap:14px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#7a7a96;text-transform:uppercase;letter-spacing:0.1em;font-weight:600;margin-bottom:4px;">✏️ Editar movimentação</div>' +
                    '<div style="font-size:16px;font-weight:700;color:#fff;">' + (m.descricao || 'Saída sem descrição') + '</div>' +
                    '<div style="font-size:12px;color:#b4b4cc;margin-top:2px;font-family:JetBrains Mono,monospace;">R$ ' + (m.valor||0).toFixed(2) + ' · ' + (m.data || '') + '</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'mov-edit-modal-area\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr;gap:10px;margin-bottom:16px;">' +
                // ─── NOVA CLASSIFICAÇÃO ───
                '<div class="form-group"><label>Natureza *</label>' +
                    '<select id="mov-edit-natureza" onchange="_movEditAtualizarSubcats()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                        '<option value="">— não classificado —</option>' +
                        (function(natAtual){
                            return ['operacional','estoque','socios','transferencia','ajuste'].map(function(n){
                                var lbl = {operacional:'Operacional',estoque:'Estoque',socios:'Sócios',transferencia:'Transferência',ajuste:'Ajuste'}[n];
                                return '<option value="' + n + '"' + (natAtual === n ? ' selected' : '') + '>' + lbl + '</option>';
                            }).join('');
                        })(m.natureza || '') +
                    '</select>' +
                '</div>' +
                '<div class="form-group" id="mov-edit-subcat-wrap" style="display:none;"><label>Subcategoria *</label>' +
                    '<select id="mov-edit-subcat" onchange="_movEditToggleCustom()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;"></select>' +
                '</div>' +
                '<div class="form-group" id="mov-edit-subcat-custom-wrap" style="display:none;"><label>Nome da subcategoria personalizada *</label>' +
                    '<input type="text" id="mov-edit-subcat-custom" placeholder="Ex: Manutenção da loja" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                '</div>' +
                // ─── CAMPOS EXISTENTES (mantidos) ───
                '<div class="form-group"><label>Tipo de saída (legado)</label>' +
                    '<select id="mov-edit-tipoSaida" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                        '<option value="custo"' + (tsAtual === 'custo' ? ' selected' : '') + '>💸 Custo (sai do patrimônio)</option>' +
                        '<option value="investimento"' + (tsAtual === 'investimento' ? ' selected' : '') + '>📦 Investimento em mercadoria</option>' +
                    '</select>' +
                '</div>' +
                '<div class="form-group"><label>Negócio (opcional)</label>' +
                    '<select id="mov-edit-loja" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                        '<option value="">— não atribuído —</option>' +
                        lojas.map(function(l){ return '<option value="' + l.id + '"' + (String(m.lojaId) === String(l.id) ? ' selected' : '') + '>' + l.nome + '</option>'; }).join('') +
                    '</select>' +
                '</div>' +
                '<div class="form-group"><label>Categoria (legado)</label>' +
                    '<select id="mov-edit-categoria" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                        ['venda','trafego','frete','estoque','operacional','prolabore','retirada_lucro','imposto','outros'].map(function(c){
                            var lbl = {venda:'💰 Venda', trafego:'📢 Tráfego', frete:'🚚 Frete', estoque:'📦 Estoque', operacional:'⚙️ Operacional', prolabore:'👤 Pró-labore', retirada_lucro:'💵 Retirada de lucro', imposto:'🧾 Imposto', outros:'📝 Outros'};
                            return '<option value="' + c + '"' + (m.categoria === c ? ' selected' : '') + '>' + lbl[c] + '</option>';
                        }).join('') +
                    '</select>' +
                '</div>' +
                '<div class="form-group"><label>Descrição</label>' +
                    '<input type="text" id="mov-edit-descricao" value="' + (m.descricao || '').replace(/"/g,'&quot;') + '" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                '</div>' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'mov-edit-modal-area\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="salvarEdicaoMovimentacao(' + id + ')" style="flex:2;background:linear-gradient(135deg,#7c3aed,#a855f7);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">💾 Salvar alterações</button>' +
            '</div>' +
        '</div>';

    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    // Se já tem natureza salva, popular subcategoria
    if (m.natureza) _movEditAtualizarSubcats(m.subcategoriaLabel || m.subcategoria || null);
}
// Handler do dropdown Natureza/Subcategoria no modal "Editar movimentação"
// Reusa _NAT_SUBCATS, _finSlug, _finLerSubcatsCustom (Fase 1 UI)
function _movEditAtualizarSubcats(preSelecionar) {
    var elNat = document.getElementById('mov-edit-natureza');
    var wrapSub = document.getElementById('mov-edit-subcat-wrap');
    var wrapCustom = document.getElementById('mov-edit-subcat-custom-wrap');
    if (!elNat || !wrapSub) return;
    var nat = elNat.value;
    var sel = document.getElementById('mov-edit-subcat');

    if (!nat || typeof _NAT_SUBCATS === 'undefined' || !_NAT_SUBCATS[nat]) {
        wrapSub.style.display = 'none';
        if (wrapCustom) wrapCustom.style.display = 'none';
        return;
    }

    var custom = (typeof _finLerSubcatsCustom === 'function' ? _finLerSubcatsCustom() : {})[nat] || [];
    var todas = _NAT_SUBCATS[nat].concat(custom);
    var slugPre = preSelecionar && typeof _finSlug === 'function' ? _finSlug(preSelecionar) : null;
    if (sel) {
        sel.innerHTML = '<option value="">— selecione —</option>' +
            todas.map(function(nome){
                var isSel = preSelecionar && (preSelecionar === nome || (slugPre && _finSlug(nome) === slugPre));
                return '<option value="' + nome.replace(/"/g,'&quot;') + '"' + (isSel ? ' selected' : '') + '>' + nome + '</option>';
            }).join('') +
            '<option value="__custom__">+ Personalizada</option>';
    }
    wrapSub.style.display = '';
    if (wrapCustom) wrapCustom.style.display = (sel && sel.value === '__custom__') ? '' : 'none';
}
// Só mostra/esconde custom — NÃO reconstrói o <select>
function _movEditToggleCustom() {
    var sel = document.getElementById('mov-edit-subcat');
    var wrapCustom = document.getElementById('mov-edit-subcat-custom-wrap');
    if (!sel || !wrapCustom) return;
    wrapCustom.style.display = (sel.value === '__custom__') ? '' : 'none';
}
async function salvarEdicaoMovimentacao(id) {
    var movs = _ler('fin-movs') || [];
    var idx = movs.findIndex(function(x){ return x.id === id; });
    if (idx < 0) return;

    // ─── NOVA CLASSIFICAÇÃO (Fase 1 UI) ───
    var natureza = document.getElementById('mov-edit-natureza')?.value || '';
    var subValor = document.getElementById('mov-edit-subcat')?.value || '';
    var subCustomInput = document.getElementById('mov-edit-subcat-custom')?.value?.trim() || '';
    if (natureza) {
        if (!subValor) { alert('Selecione a subcategoria'); return; }
        if (subValor === '__custom__') {
            if (!subCustomInput) { alert('Informe o nome da subcategoria personalizada'); return; }
            subValor = subCustomInput;
            if (typeof _finSalvarSubcatCustom === 'function') {
                try { await _finSalvarSubcatCustom(natureza, subCustomInput); } catch(_){}
            }
            movs[idx].subcategoriaCustom = subCustomInput;
        } else {
            movs[idx].subcategoriaCustom = null;
        }
        movs[idx].natureza = natureza;
        movs[idx].subcategoriaLabel = subValor;
        movs[idx].subcategoria = (typeof _finSlug === 'function') ? _finSlug(subValor) : String(subValor).toLowerCase();
        movs[idx].classificacaoManual = true;
        // Manter categoria/tipoSaida legados coerentes
        if (typeof _finDerivarCategoriaLegada === 'function') {
            movs[idx].categoria = _finDerivarCategoriaLegada(natureza, subValor);
        }
        movs[idx].tipoSaida = (natureza === 'estoque') ? 'investimento' : 'custo';
    } else {
        // Sem natureza — respeita campos legados manuais
        movs[idx].tipoSaida  = document.getElementById('mov-edit-tipoSaida')?.value || 'custo';
        movs[idx].categoria  = document.getElementById('mov-edit-categoria')?.value || movs[idx].categoria;
    }

    movs[idx].lojaId     = document.getElementById('mov-edit-loja')?.value || null;
    movs[idx].descricao  = document.getElementById('mov-edit-descricao')?.value || '';
    await _salvar('fin-movs', movs);
    var modal = document.getElementById('mov-edit-modal-area');
    if (modal) modal.remove();
    renderHistoricoMovimentacoes();
    if (typeof renderDashboard === 'function') renderDashboard();
}
async function deletarMovimentacao(id) {
    if (!confirm('Deletar esta movimentação?')) return;
    const movs = (_ler('fin-movs') || []).filter(m => m.id !== id);
    await _salvar('fin-movs', movs);
    renderHistoricoMovimentacoes();
    renderContasList();
}
// ── EDITAR MOVIMENTAÇÃO (modal simples) ──
function editarMovimentacao(movId) {
    var movs = _ler('fin-movs') || [];
    var m = movs.find(function(x){ return x.id === movId; });
    if (!m) { alert('Movimentação não encontrada'); return; }

    var prev = document.getElementById('mov-edit-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'mov-edit-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:24px;width:100%;max-width:480px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ EDITAR MOVIMENTAÇÃO</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">' + (m.tipo === 'entrada' ? 'Entrada' : m.tipo === 'saida' ? 'Saída' : 'Transferência') + '</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'mov-edit-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:12px;"><label>Descrição</label>' +
                '<input type="text" id="mov-edit-desc" value="' + _esc(m.descricao || '') + '" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:12px;"><label>Valor (R$)</label>' +
                '<input type="number" id="mov-edit-valor" value="' + (m.valor || 0) + '" step="0.01" min="0" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;width:100%;font-weight:700;">' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:16px;"><label>Data</label>' +
                '<input type="date" id="mov-edit-data" value="' + (m.data ? String(m.data).slice(0,10) : _hojeLocal()) + '" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="_movEditExcluir(' + movId + ')" style="background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.35);color:#ef4444;padding:11px 14px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;">Excluir</button>' +
                '<button onclick="document.getElementById(\'mov-edit-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_movEditSalvar(' + movId + ')" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
}
async function _movEditSalvar(movId) {
    var movs = _ler('fin-movs') || [];
    var m = movs.find(function(x){ return x.id === movId; });
    if (!m) return;
    var desc  = document.getElementById('mov-edit-desc').value.trim();
    var valor = parseFloat(document.getElementById('mov-edit-valor').value) || 0;
    var data  = document.getElementById('mov-edit-data').value;
    if (!valor || valor <= 0) { alert('Informe um valor válido'); return; }
    if (!data) { alert('Informe a data'); return; }
    m.descricao = desc;
    m.valor = valor;
    m.data = data;
    try {
        await _salvar('fin-movs', movs);
        document.getElementById('mov-edit-modal').remove();
        if (typeof renderFinVisaoGeral === 'function') renderFinVisaoGeral();
        if (typeof renderHistoricoMovimentacoes === 'function') renderHistoricoMovimentacoes();
    } catch(err) { alert('Erro ao salvar: ' + err.message); }
}
async function _movEditExcluir(movId) {
    if (!confirm('Excluir essa movimentação? Não pode ser desfeito.')) return;
    var movs = _ler('fin-movs') || [];
    movs = movs.filter(function(x){ return x.id !== movId; });
    try {
        await _salvar('fin-movs', movs);
        document.getElementById('mov-edit-modal').remove();
        if (typeof renderFinVisaoGeral === 'function') renderFinVisaoGeral();
        if (typeof renderHistoricoMovimentacoes === 'function') renderHistoricoMovimentacoes();
    } catch(err) { alert('Erro ao excluir: ' + err.message); }
}
