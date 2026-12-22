// Obrigações a pagar e receber

// ===== CONTAS A PAGAR / RECEBER =====
function toggleCaixaSocio() {
    const v = document.getElementById('finCaixaTitular')?.value;
    const g = document.getElementById('finCaixaSocioGroup');
    if (g) g.style.display = v === 'compartilhado' ? 'block' : 'none';
}
async function salvarObrigacao() {
    const descricao = document.getElementById('obDescricao')?.value.trim();
    const nome      = document.getElementById('obNome')?.value.trim();
    const valor     = parseFloat(document.getElementById('obValor')?.value) || 0;
    const venc      = document.getElementById('obVencimento')?.value;
    // Descrição OU nome é obrigatório (não precisa dos dois)
    const identificacao = descricao || nome;
    if (!identificacao || valor <= 0 || !venc) {
        mostrarMensagem('msg-ob','Preencha nome (ou descrição), valor e vencimento','error');
        mostrarMensagem('msg-obrigacao','Preencha nome (ou descrição), valor e vencimento','error');
        return;
    }

    const obs = [...(_ler('fin-obrigacoes') || [])];
    const _cat = document.getElementById('obCategoria')?.value;
    const _temParcela = _cat === 'emprestimo' || _cat === 'cartao';
    obs.push({
        id:           Date.now(),
        tipo:         document.getElementById('obTipo')?.value,
        pessoaTipo:   document.getElementById('obPessoaTipo')?.value,
        nome:         nome,
        descricao:    descricao || nome,  // usa nome se descricao vazia
        categoria:    _cat,
        valor,
        pago:         parseFloat(document.getElementById('obPago')?.value) || 0,
        caixaId:      document.getElementById('obCaixa')?.value || null,
        vencimento:   venc,
        recorrencia:  document.getElementById('obRecorrencia')?.value,
        obs:          document.getElementById('obObs')?.value,
        parcelaAtual: _temParcela ? (parseInt(document.getElementById('obParcelaAtual')?.value)   || null) : null,
        parcelaTotal: _temParcela ? (parseInt(document.getElementById('obParcelaTotal')?.value)   || null) : null,
        valorParcela: _temParcela ? (parseFloat(document.getElementById('obValorParcela')?.value) || null) : null,
        criadoEm:     new Date().toLocaleDateString('pt-BR')
    });
    await _salvar('fin-obrigacoes', obs);

    // Limpar
    ['obDescricao','obNome','obDocumento','obValor','obObs'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
    const elPago = document.getElementById('obPago'); if (elPago) elPago.value = '0';
    const elPrev = document.getElementById('ob-preview'); if (elPrev) elPrev.style.display = 'none';
    mostrarMensagem('msg-ob','✓ Obrigação salva!','success');
    mostrarMensagem('msg-obrigacao','✓ Obrigação salva!','success');
    renderObrigacoes();
}
async function pagarParcial(id) {
    const obs = [...(_ler('fin-obrigacoes') || [])];
    const ob = obs.find(o => o.id === id);
    if (!ob) return;
    const falta = ob.valor - (ob.pago || 0);
    const valStr = prompt(`Quanto deseja registrar como pago/recebido agora?\nFalta: R$ ${falta.toFixed(2)}`, falta.toFixed(2));
    if (!valStr) return;
    const val = parseFloat(valStr);
    if (isNaN(val) || val <= 0) return;

    const idx = obs.findIndex(o => o.id === id);
    obs[idx].pago = Math.min((obs[idx].pago||0) + val, obs[idx].valor);
    await _salvar('fin-obrigacoes', obs);

    if (ob.caixaId) {
        const movs = [...(_ler('fin-movs') || [])];
        var tipoMov = ob.tipo === 'pagar' ? 'saida' : 'entrada';
        var catMov  = tipoMov === 'saida' ? _categoriaSaida(ob.caixaId, val) : (ob.categoria || 'outros');
        movs.push({
            id: Date.now(), tipo: tipoMov,
            caixaId: ob.caixaId, valor: val,
            categoria: catMov,
            deducao: tipoMov === 'saida' ? (catMov === 'saida_lucro' ? 'lucro' : 'faturamento') : undefined,
            data: _hojeLocal(),
            descricao: (ob.tipo==='pagar'?'Pag.':'Rec.') + ' ' + ob.descricao + ' — ' + (ob.nome||''),
            criadoEm: new Date().toISOString(), autoGerado: true
        });
        await _salvar('fin-movs', movs);
    }
    renderObrigacoes();
    renderFinVisaoGeral();
}
async function deletarObrigacao(id) {
    if (!confirm('Deletar esta obrigação?')) return;
    const obs = (_ler('fin-obrigacoes') || []).filter(o => o.id !== id);
    await _salvar('fin-obrigacoes', obs);
    renderObrigacoes();
}
function renderObrigacoes() {
    const el = document.getElementById('lista-obrigacoes');
    if (!el) return;

    let obs     = _ler('fin-obrigacoes') || [];
    const caixas= _ler('fin-caixas') || [];
    const hoje  = new Date(); hoje.setHours(0,0,0,0);

    // Filtros
    const busca  = document.getElementById('filtro-ob-busca')?.value.toLowerCase()  || '';
    const tipoF  = document.getElementById('filtro-ob-tipo')?.value                 || '';
    const statusF= document.getElementById('filtro-ob-status')?.value               || '';

    // Calcular capital total disponível
    let saldoTotalDisp = 0;
    caixas.forEach(c => { saldoTotalDisp += calcularSaldoCaixa(c.id).saldoDisponivel; });

    const getStatus = (ob) => {
        const pct   = ob.valor > 0 ? (ob.pago||0)/ob.valor : 0;
        const venc  = new Date(ob.vencimento); venc.setHours(0,0,0,0);
        if (pct >= 1) return 'quitado';
        if (venc < hoje && ob.tipo === 'pagar') return 'vencido';
        if (pct > 0) return 'parcial';
        return 'pendente';
    };

    let filtradas = obs.filter(o => {
        const matchBusca  = !busca  || (o.descricao+o.nome+o.documento).toLowerCase().includes(busca);
        const matchTipo   = !tipoF  || o.tipo === tipoF;
        const matchStatus = !statusF|| getStatus(o) === statusF;
        return matchBusca && matchTipo && matchStatus;
    }).sort((a,b) => new Date(a.vencimento) - new Date(b.vencimento));

    // Resumo
    const totalPagar    = obs.filter(o=>o.tipo==='pagar'   && getStatus(o)!=='quitado').reduce((s,o)=>s+Math.max(o.valor-(o.pago||0),0),0);
    const totalReceber  = obs.filter(o=>o.tipo==='receber' && getStatus(o)!=='quitado').reduce((s,o)=>s+Math.max(o.valor-(o.pago||0),0),0);
    const totalVencido  = obs.filter(o=>getStatus(o)==='vencido').reduce((s,o)=>s+Math.max(o.valor-(o.pago||0),0),0);
    const saldoLiquido  = saldoTotalDisp - totalPagar;

    const resumo = document.getElementById('ob-resumo');
    if (resumo) {
        resumo.innerHTML = `
                    <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.2);border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:10px;color:var(--red);text-transform:uppercase;letter-spacing:0.5px;">Total a Pagar</div>
                        <div style="font-size:22px;font-weight:700;color:var(--red);font-family:JetBrains Mono,monospace;">R$ ${totalPagar.toFixed(2)}</div>
                        ${totalVencido>0?`<div style="font-size:11px;color:var(--red);margin-top:3px;">⚠️ R$ ${totalVencido.toFixed(2)} vencido</div>`:''}
                    </div>
                    <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:10px;color:var(--green);text-transform:uppercase;letter-spacing:0.5px;">Total a Receber</div>
                        <div style="font-size:22px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${totalReceber.toFixed(2)}</div>
                    </div>
                    <div style="background:${saldoLiquido>=0?'var(--green-bg)':'rgba(255,77,77,0.06)'};border:1px solid ${saldoLiquido>=0?'rgba(0,230,118,0.2)':'rgba(255,77,77,0.2)'};border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:10px;color:${saldoLiquido>=0?'var(--green)':'var(--red)'};text-transform:uppercase;letter-spacing:0.5px;">Saldo Líquido</div>
                        <div style="font-size:22px;font-weight:700;color:${saldoLiquido>=0?'var(--green)':'var(--red)'};font-family:JetBrains Mono,monospace;">R$ ${saldoLiquido.toFixed(2)}</div>
                        <div style="font-size:11px;color:var(--text-dim);">capital - obrigações</div>
                    </div>`;
    }

    if (!filtradas.length) { el.innerHTML = '<div class="no-data" style="padding:40px;">Nenhuma obrigação encontrada</div>'; return; }

    const statusLabel = { pendente:'⏳ Pendente', parcial:'🟡 Parcial', quitado:'✅ Quitado', vencido:'🔴 Vencido' };
    const statusCor   = { pendente:'var(--text-muted)', parcial:'#ffc107', quitado:'var(--green)', vencido:'var(--red)' };
    const catEmoji    = { fornecedor:'🏭', frete:'🚚', trafego:'📢', aluguel:'🏠', funcionario:'👷', imposto:'🧾', emprestimo:'💳', cliente:'👤', outros:'📝' };
    const pessoaLabel = { fisica:'👤 Pessoa Física', juridica:'🏢 Pessoa Jurídica' };

    el.innerHTML = filtradas.map(ob => {
        const st      = getStatus(ob);
        const falta   = Math.max(ob.valor-(ob.pago||0), 0);
        const pct     = ob.valor > 0 ? ((ob.pago||0)/ob.valor*100) : 0;
        const venc    = new Date(ob.vencimento);
        const diffDias= Math.ceil((venc - hoje)/(1000*60*60*24));
        const caixa   = caixas.find(c=>c.id==ob.caixaId);

        // Capital disponível para esta conta
        let saldoDisp = 0;
        if (ob.caixaId) saldoDisp = calcularSaldoCaixa(ob.caixaId).saldoDisponivel;
        else saldoDisp = saldoTotalDisp;

        const temCap  = saldoDisp >= falta;
        const corSt   = statusCor[st];

        return `
                <div style="background:var(--bg-surface);border:1px solid ${st==='vencido'?'rgba(255,77,77,0.3)':st==='quitado'?'rgba(0,230,118,0.2)':'var(--border)'};border-left:4px solid ${corSt};border-radius:10px;padding:16px;margin-bottom:10px;${st==='quitado'?'opacity:0.65;':''}">

                    <!-- Header -->
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
                        <div style="flex:1;">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                                <span style="font-size:15px;font-weight:700;color:var(--text-main);">${catEmoji[ob.categoria]||'📝'} ${ob.descricao}</span>
                                <span style="font-size:11px;background:${ob.tipo==='pagar'?'rgba(255,77,77,0.1)':'var(--green-bg)'};color:${ob.tipo==='pagar'?'var(--red)':'var(--green)'};padding:2px 8px;border-radius:10px;">${ob.tipo==='pagar'?'📤 A Pagar':'📥 A Receber'}</span>
                                <span style="font-size:11px;background:${corSt}15;color:${corSt};padding:2px 8px;border-radius:10px;">${statusLabel[st]}</span>
                            </div>
                            ${ob.nome ? `<div style="font-size:12px;color:var(--text-muted);">${pessoaLabel[ob.pessoaTipo]||''} · ${ob.nome}${ob.documento?' · '+ob.documento:''}</div>` : ''}
                            <div style="font-size:11px;color:var(--text-dim);">
                                📅 ${ob.vencimento ? new Date(ob.vencimento+'T00:00:00').toLocaleDateString('pt-BR') : ''}
                                ${st!=='quitado'
                            ? diffDias > 0
                                ? ` · <span style="background:${diffDias<=3?'rgba(255,77,77,0.12)':diffDias<=7?'rgba(255,193,7,0.12)':'rgba(100,100,100,0.1)'};color:${diffDias<=3?'var(--red)':diffDias<=7?'#ffc107':'var(--text-muted)'};padding:2px 7px;border-radius:10px;font-weight:700;">⏱ ${diffDias}d</span>`
                                : diffDias === 0
                                    ? ` · <span style="background:rgba(255,193,7,0.15);color:#ffc107;padding:2px 7px;border-radius:10px;font-weight:700;">🟡 HOJE</span>`
                                    : ` · <span style="background:rgba(255,77,77,0.12);color:var(--red);padding:2px 7px;border-radius:10px;font-weight:700;">🔴 ${Math.abs(diffDias)}d atraso</span>`
                            : ''}
                                ${caixa?` · Caixa: ${caixa.nome}`:''}
                                ${ob.recorrencia!=='unica'?` · <span style="color:var(--blue);">🔄 ${ob.recorrencia}</span>`:''}
                            </div>
                        </div>
                        <div style="display:flex;gap:6px;align-items:start;">
                            ${st!=='quitado'?`<button onclick="pagarParcial(${ob.id})" class="btn-success" style="padding:6px 12px;font-size:11px;">💰 ${ob.tipo==='pagar'?'Pagar':'Receber'}</button>`:''}
                            <button onclick="deletarObrigacao(${ob.id})" class="btn-danger" style="padding:6px 10px;font-size:11px;">🗑️</button>
                        </div>
                    </div>

                    <!-- Valores -->
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;">
                        <div style="background:var(--bg-hover);border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Valor total</div>
                            <div style="font-size:17px;font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">R$ ${ob.valor.toFixed(2)}</div>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">${ob.tipo==='pagar'?'Pago':'Recebido'}</div>
                            <div style="font-size:17px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${(ob.pago||0).toFixed(2)}</div>
                        </div>
                        <div style="background:${falta>0?'rgba(255,77,77,0.06)':'var(--green-bg)'};border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:${falta>0?'var(--red)':'var(--green)'};text-transform:uppercase;">Falta</div>
                            <div style="font-size:17px;font-weight:700;color:${falta>0?'var(--red)':'var(--green)'};font-family:JetBrains Mono,monospace;">R$ ${falta.toFixed(2)}</div>
                        </div>
                    </div>

                    <!-- Barra de progresso -->
                    <div style="margin-bottom:${ob.tipo==='pagar'&&st!=='quitado'?'10':'0'}px;">
                        <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-bottom:3px;">
                            <span>Progresso</span>
                            <span style="font-weight:700;color:${pct>=100?'var(--green)':pct>=50?'#ffc107':'var(--red)'};">${pct.toFixed(0)}%</span>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:4px;height:8px;">
                            <div style="width:${Math.min(pct,100).toFixed(0)}%;background:${pct>=100?'var(--green)':pct>=50?'#ffc107':'var(--red)'};height:100%;border-radius:4px;transition:width 0.4s;"></div>
                        </div>
                    </div>

                    <!-- Capital disponível (só para pagar e não quitado) -->
                    ${ob.tipo==='pagar' && st!=='quitado' && falta>0 ? `
                    <div style="background:${temCap?'var(--green-bg)':'rgba(255,77,77,0.04)'};border:1px solid ${temCap?'rgba(0,230,118,0.2)':'rgba(255,77,77,0.15)'};border-radius:8px;padding:10px;font-size:12px;margin-bottom:10px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;">
                            <div>
                                <div style="font-weight:600;color:${temCap?'var(--green)':'var(--red)'};">
                                    ${temCap ? '✅ Capital suficiente para quitar' : `⏳ Faltam R$ ${(falta-saldoDisp).toFixed(2)} para quitar`}
                                </div>
                                <div style="color:var(--text-muted);margin-top:2px;">
                                    Disponível ${caixa?'no caixa '+caixa.nome:'no total'}: <strong style="color:${temCap?'var(--green)':'#ffc107'};">R$ ${saldoDisp.toFixed(2)}</strong>
                                </div>
                            </div>
                            <div style="font-size:18px;">${temCap?'💰':'⌛'}</div>
                        </div>
                        ${!temCap && saldoDisp > 0 ? `
                        <div style="background:var(--bg-hover);border-radius:3px;height:5px;margin-top:6px;">
                            <div style="width:${Math.min((saldoDisp/falta)*100,100).toFixed(0)}%;background:#ffc107;height:100%;border-radius:3px;"></div>
                        </div>
                        <div style="font-size:10px;color:var(--text-dim);margin-top:3px;">${((saldoDisp/falta)*100).toFixed(0)}% do capital necessário acumulado</div>` : ''}
                    </div>` : ''}

                    <!-- Ações -->
                    ${st !== 'quitado' ? `
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        <button onclick="_obRegistrarPagamento(${ob.id})" style="flex:1;min-width:140px;background:linear-gradient(135deg,${ob.tipo==='pagar'?'#8b5cf6,#3b82f6':'#34d399,#10b981'});border:none;color:#fff;padding:8px 12px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;">
                            + Registrar ${ob.tipo==='pagar'?'pagamento':'recebimento'}
                        </button>
                        <button onclick="_obQuitarTudo(${ob.id})" style="background:rgba(52,211,153,0.10);border:1px solid rgba(52,211,153,0.30);color:#34d399;padding:8px 12px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;">
                            ✓ Quitar tudo
                        </button>
                    </div>` : ''}
                </div>`;
    }).join('');
}
// Modal de pagamento parcial — só registra valor, não mexe em caixa
function _obRegistrarPagamento(obId) {
    var obs = _ler('fin-obrigacoes') || [];
    var ob = obs.find(function(o){ return o.id === obId; });
    if (!ob) return;
    var falta = Math.max(ob.valor - (ob.pago || 0), 0);
    var acao = ob.tipo === 'pagar' ? 'pagamento' : 'recebimento';
    var acaoCap = acao.charAt(0).toUpperCase() + acao.slice(1);

    var prev = document.getElementById('modal-ob-pagamento');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'modal-ob-pagamento';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:420px;margin:auto;">' +
            '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ REGISTRAR ' + acao.toUpperCase() + '</div>' +
            '<div style="font-size:18px;font-weight:800;color:#fff;margin-bottom:4px;">' + _esc(ob.descricao || ob.nome || '') + '</div>' +
            '<div style="font-size:12px;color:var(--text-muted);margin-bottom:16px;">Total R$ ' + ob.valor.toFixed(2) + ' · Já ' + (ob.tipo==='pagar'?'pago':'recebido') + ' R$ ' + (ob.pago||0).toFixed(2) + ' · <strong style="color:#fbbf24;">Falta R$ ' + falta.toFixed(2) + '</strong></div>' +

            '<div class="form-group" style="margin-bottom:14px;"><label>Valor ' + (ob.tipo==='pagar'?'pago agora':'recebido agora') + ' (R$)</label>' +
                '<input type="number" id="ob-pag-valor" step="0.01" min="0.01" max="' + falta + '" value="' + falta.toFixed(2) + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:12px;border-radius:8px;font-family:JetBrains Mono,monospace;font-size:16px;font-weight:700;text-align:center;" autofocus>' +
                '<div style="font-size:10px;color:var(--text-dim);margin-top:4px;">Máximo: R$ ' + falta.toFixed(2) + '. Não gera lançamento no caixa — lance separado se quiser.</div>' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'modal-ob-pagamento\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_obConfirmarPagamento(' + obId + ')" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Confirmar ' + acaoCap + '</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('ob-pag-valor')?.select(); }, 100);
}
async function _obConfirmarPagamento(obId) {
    var input = document.getElementById('ob-pag-valor');
    var valor = parseFloat(input?.value) || 0;
    if (valor <= 0) { alert('Informe um valor válido'); return; }
    var obs = _ler('fin-obrigacoes') || [];
    var ob = obs.find(function(o){ return o.id === obId; });
    if (!ob) return;
    var falta = Math.max(ob.valor - (ob.pago || 0), 0);
    if (valor > falta) valor = falta;

    ob.pago = (ob.pago || 0) + valor;
    ob.historicoPagamentos = ob.historicoPagamentos || [];
    ob.historicoPagamentos.push({
        valor: valor,
        data: new Date().toISOString(),
        tipo: ob.tipo
    });
    try {
        await _salvar('fin-obrigacoes', obs);
        document.getElementById('modal-ob-pagamento')?.remove();
        renderObrigacoes();
    } catch(err) { alert('Erro: ' + err.message); }
}
async function _obQuitarTudo(obId) {
    if (!confirm('Marcar como totalmente ' + (obId ? 'quitado' : '') + '?')) return;
    var obs = _ler('fin-obrigacoes') || [];
    var ob = obs.find(function(o){ return o.id === obId; });
    if (!ob) return;
    var falta = Math.max(ob.valor - (ob.pago || 0), 0);
    ob.pago = ob.valor;
    ob.historicoPagamentos = ob.historicoPagamentos || [];
    ob.historicoPagamentos.push({
        valor: falta,
        data: new Date().toISOString(),
        tipo: ob.tipo,
        quitacao: true
    });
    try {
        await _salvar('fin-obrigacoes', obs);
        renderObrigacoes();
    } catch(err) { alert('Erro: ' + err.message); }
}
// ═══════════════════════════════════════════════════
// DIVISÃO DE CONTA ENTRE MÚLTIPLOS CAIXAS
// ═══════════════════════════════════════════════════
let _obCaixasCount = 0;
function atualizarDivisaoResumo() {
    const el    = document.getElementById('ob-divisao-resumo');
    const valor = parseFloat(document.getElementById('obValor')?.value) || 0;
    if (!el) return;
    const rows  = [...document.querySelectorAll('.ob-cx-pct')];
    const total = rows.reduce((s,r) => s + (parseFloat(r.value)||0), 0);
    const cor   = total === 100 ? 'var(--green)' : total > 100 ? 'var(--red)' : '#ffc107';
    if (rows.length === 0) {
        el.textContent = 'Clique em "+ Caixa" para dividir';
        return;
    }
    el.innerHTML = `Total: <strong style="color:${cor};">${total}%</strong>${total!==100?` — faltam ${100-total}%`:''}${valor>0?` · cada 1% = R$ ${(valor/100).toFixed(2)}`:''}`;
}
function _coletarDivisaoCaixas() {
    const rows = [...document.querySelectorAll('#ob-caixas-divisao > div')];
    return rows.map(row => ({
        caixaId: row.querySelector('.ob-cx-sel')?.value || null,
        pct:     parseFloat(row.querySelector('.ob-cx-pct')?.value) || 0,
    })).filter(r => r.caixaId && r.pct > 0);
}
function _limparDivisaoCaixas() {
    const c = document.getElementById('ob-caixas-divisao');
    if (c) c.innerHTML = '';
    _obCaixasCount = 0;
    atualizarDivisaoResumo();
}
window.salvarObrigacaoMulti = async function() {
    const divisao = _coletarDivisaoCaixas();
    const valor   = parseFloat(document.getElementById('obValor')?.value) || 0;
    const desc    = document.getElementById('obDescricao')?.value?.trim() || '';
    const nome    = document.getElementById('obNome')?.value?.trim() || '';
    // Aceita Nome OU Descrição
    const identificacao = desc || nome;

    if (!identificacao || valor <= 0) {
        mostrarMensagem('msg-obrigacao', 'Preencha nome (ou descrição) e valor', 'error');
        return;
    }

    // Se sem divisão, usar comportamento original
    if (!divisao.length) {
        salvarObrigacao();
        return;
    }

    // Validar soma = 100%
    const totalPct = divisao.reduce((s,d) => s+d.pct, 0);
    if (Math.abs(totalPct - 100) > 0.5) {
        mostrarMensagem('msg-obrigacao', `A divisão soma ${totalPct}% — precisa ser 100%`, 'error');
        return;
    }

    // Criar uma obrigação por caixa
    const obs2 = [...(_ler('fin-obrigacoes') || [])];
    const caixas = _ler('fin-caixas') || [];
    const venc   = document.getElementById('obVencimento')?.value;
    if (!venc) { mostrarMensagem('msg-obrigacao', 'Informe o vencimento', 'error'); return; }

    divisao.forEach((d, i) => {
        const valorCaixa = Math.round(valor * d.pct / 100 * 100) / 100;
        let caixaId = d.caixaId;
        let nomeCaixa = '';
        if (caixaId === 'pessoal') {
            const pes = caixas.find(c => c.tipo === '_pessoal');
            caixaId  = pes?.id || null;
            nomeCaixa= pes?.nome || 'Caixa Pessoal';
        } else {
            nomeCaixa = caixas.find(c => c.id == caixaId)?.nome || '';
        }
        obs2.push({
            id:          Date.now() + i,
            tipo:        document.getElementById('obTipo')?.value || 'pagar',
            pessoaTipo:  document.getElementById('obPessoaTipo')?.value || 'juridica',
            nome:        nome,
            descricao:   `${identificacao}${divisao.length > 1 ? ` (${d.pct}% — ${nomeCaixa})` : ''}`,
            categoria:   document.getElementById('obCategoria')?.value || 'outros',
            valor:       valorCaixa,
            pago:        0,
            caixaId,
            lojaId:      caixas.find(c=>c.id==caixaId)?.lojaId || null,
            vencimento:  venc,
            recorrencia: document.getElementById('obRecorrencia')?.value || 'unica',
            obs:         document.getElementById('obObs')?.value || '',
            parcelaAtual:null, parcelaTotal:null, valorParcela:null,
            status:      'pendente',
            criadoEm:    new Date().toLocaleDateString('pt-BR'),
            _divisaoGrupo: identificacao, // para agrupar na visualização
        });
    });

    try {
        await _salvar('fin-obrigacoes', obs2);
        mostrarMensagem('msg-obrigacao', `✅ Criadas ${divisao.length} conta(s) — uma por caixa!`, 'success');
        // Limpar form
        ['obNome','obDescricao','obValor','obPago','obObs'].forEach(id => {
            const el = document.getElementById(id); if (el) el.value = id === 'obPago' ? '0' : '';
        });
        _limparDivisaoCaixas();
        renderObrigacoes();
        atualizarSelectsFinanceiro();
    } catch(e) {
        mostrarMensagem('msg-obrigacao', '❌ Erro ao salvar', 'error');
    }
};
