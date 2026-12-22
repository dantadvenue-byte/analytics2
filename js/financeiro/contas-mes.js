// Contas do mês

// ═══════════════════════════════════════════════════
// CONTAS DO MÊS — Controle pessoal e empresarial
// ═══════════════════════════════════════════════════
let _cmFiltro   = 'todos';
let _cmEditId   = null;
const CM_CAT_EMOJI = {
    moradia:'🏠', alimentacao:'🍽️', transporte:'🚗', saude:'💊',
    educacao:'📚', lazer:'🎮', energia:'⚡', cartao:'💳',
    trafego:'📢', fornecedor:'🏭', imposto:'🧾', funcionario:'👷', outros:'📝'
};
const CM_FORMA_LABEL = { pix:'💸 PIX/Boleto', cartao:'💳 Cartão', debito:'🏦 Débito Auto', dinheiro:'💵 Dinheiro' };
function iniciarContasMes() {
    // Setar mês atual
    const el = document.getElementById('cmMes');
    if (el && !el.value) el.value = new Date().toISOString().slice(0,7);
    // Preencher selects
    _preencherSelectCMLojas();
    _preencherSelectCMCaixas();
    // Gerar contas recorrentes do mês atual
    _gerarRecorrentes();
    renderContasMes();
}
function _preencherSelectCMLojas() {
    const lojas = _ler('lojas') || [];
    const el = document.getElementById('cmLoja');
    if (!el) return;
    el.innerHTML = '<option value="">— Todas as lojas —</option>' +
        lojas.map(l => `<option value="${l.id}">${l.nome}</option>`).join('');
}
function _preencherSelectCMCaixas() {
    const caixas = _ler('fin-caixas') || [];
    const el = document.getElementById('cmCaixa');
    if (!el) return;
    el.innerHTML = '<option value="">— Não vincular —</option>' +
        caixas.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
}
function filtrarCM(filtro) {
    _cmFiltro = filtro;
    document.querySelectorAll('[id^="cmFiltro-"]').forEach(b => b.style.borderColor = 'var(--border)');
    const el = document.getElementById('cmFiltro-' + filtro);
    if (el) el.style.borderColor = 'var(--purple)';
    renderContasMes();
}
function toggleCmLoja() {
    const tipo = document.getElementById('cmTipo')?.value;
    const grupo = document.getElementById('cm-loja-group');
    if (grupo) grupo.style.display = tipo === 'empresarial' ? '' : 'none';
}
// ── Gerar recorrentes automaticamente ────────────
function _gerarRecorrentes() {
    const mesAtual = new Date().toISOString().slice(0,7);
    const todas    = _ler('contas-mes') || [];
    const fixas    = todas.filter(c => c.recorrencia === 'mensal');
    let mudou = false;

    fixas.forEach(c => {
        // Verificar se já existe cópia desse mês
        const jaExiste = todas.some(x =>
            x.origemId === c.id && x.mes === mesAtual
        );
        if (!jaExiste && c.mes !== mesAtual) {
            // Criar cópia para o mês atual
            const dia = c.vencimento?.slice(8,10) || '10';
            todas.push({
                ...c,
                id:        Date.now() + Math.random(),
                mes:       mesAtual,
                vencimento:`${mesAtual}-${dia}`,
                paga:      false,
                paga_em:   null,
                origemId:  c.id,
                recorrencia: 'mensal' // manter como recorrente
            });
            mudou = true;
        }
    });

    if (mudou) {
        _db['contas-mes'] = todas;
        _salvar('contas-mes', todas).catch(() => {});
    }
}
// ── Render principal ──────────────────────────────
function renderContasMes() {
    const mes   = document.getElementById('cmMes')?.value || new Date().toISOString().slice(0,7);
    const hoje  = new Date(); hoje.setHours(0,0,0,0);
    const lojas = _ler('lojas') || [];

    // Contas cadastradas diretamente na aba Contas do Mês
    const contasProprias = (_ler('contas-mes') || []).filter(c => c.mes === mes);

    // Obrigações da aba Contas a Pagar/Receber — convertidas para o mesmo formato
    const obrigacoes = (_ler('fin-obrigacoes') || [])
        .filter(o => {
            if (!o.vencimento) return false;
            return o.vencimento.slice(0,7) === mes;
        })
        .map(o => ({
            id:          'ob_' + o.id,          // prefixo para não colidir
            tipo:        o.pessoaTipo === 'fisica' ? 'pessoal' : 'empresarial',
            lojaId:      o.lojaId || null,
            descricao:   o.descricao || o.nome || 'Sem descrição',
            categoria:   o.categoria || 'outros',
            valor:       parseFloat(o.valor) || 0,
            vencimento:  o.vencimento,
            forma:       'pix',
            recorrencia: o.recorrencia || 'unica',
            caixaId:     o.caixaId || null,
            mes,
            paga:         o.status === 'quitado' || o.pago >= o.valor,
            paga_em:      o.status === 'quitado' ? (o.vencimento || '') : null,
            parcelaAtual: o.parcelaAtual || null,
            parcelaTotal: o.parcelaTotal || null,
            valorParcela: o.valorParcela || null,
            _origem:      'obrigacao',
            _origemId:    o.id,
        }));

    // Unir as duas fontes (evitar duplicatas pelo id)
    const idsObrigacoes = new Set(obrigacoes.map(o => o.id));
    const todas = [
        ...contasProprias,
        ...obrigacoes
    ];

    // Aplicar filtro de tipo
    const pessoais    = todas.filter(c => c.tipo === 'pessoal');
    const empresariais= todas.filter(c => c.tipo === 'empresarial');
    const visivelPes  = _cmFiltro !== 'empresarial';
    const visivelEmp  = _cmFiltro !== 'pessoal';

    // ── Alertas de vencimento ──
    const elAlerta = document.getElementById('cm-alertas');
    if (elAlerta) {
        const urgentes = todas.filter(c => {
            if (c.paga) return false;
            const vc   = new Date(c.vencimento + 'T00:00:00');
            const dias = Math.ceil((vc - hoje) / 86400000);
            return dias <= 3;
        }).sort((a,b) => new Date(a.vencimento) - new Date(b.vencimento));

        elAlerta.innerHTML = urgentes.length ? `
                <div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.25);border-radius:12px;padding:12px 14px;margin-bottom:4px;">
                    <div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:8px;">🚨 ${urgentes.length} conta(s) vencendo em breve</div>
                    ${urgentes.map(c => {
                const vc   = new Date(c.vencimento + 'T00:00:00');
                const dias = Math.ceil((vc - hoje) / 86400000);
                const txt  = dias < 0 ? `${Math.abs(dias)}d atrasada` : dias === 0 ? 'Vence HOJE' : `${dias}d`;
                return `<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 8px;background:rgba(255,77,77,0.06);border-radius:7px;margin-bottom:4px;">
                            <span style="font-size:13px;color:var(--text-main);">${CM_CAT_EMOJI[c.categoria]||'📝'} <strong>${c.descricao}</strong> <span style="font-size:10px;color:var(--text-dim);">(${c.tipo==='pessoal'?'👤':'🏢'})</span></span>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <span style="font-weight:700;color:var(--red);font-size:12px;">${txt}</span>
                                <span style="font-weight:700;color:var(--text-main);">R$ ${c.valor.toFixed(2)}</span>
                                <button onclick="pagarContaMes(${c.id})" class="btn-success" style="padding:3px 8px;font-size:10px;">✓ Pagar</button>
                            </div>
                        </div>`;
            }).join('')}
                </div>` : '';
    }

    // ── KPIs totais ──
    const totalPes    = pessoais.reduce((s,c) => s+c.valor, 0);
    const pagosPes    = pessoais.filter(c=>c.paga).reduce((s,c) => s+c.valor, 0);
    const totalEmp    = empresariais.reduce((s,c) => s+c.valor, 0);
    const pagosEmp    = empresariais.filter(c=>c.paga).reduce((s,c) => s+c.valor, 0);
    const totalGeral  = totalPes + totalEmp;
    const pagosGeral  = pagosPes + pagosEmp;
    const faltaGeral  = totalGeral - pagosGeral;

    const elKpis = document.getElementById('cm-kpis');
    if (elKpis) elKpis.innerHTML = [
        { icon:'🗓️', label:'Total do mês',    v:totalGeral, cor:'var(--text-main)',   bg:'var(--bg-surface)' },
        { icon:'✅', label:'Já pago',          v:pagosGeral, cor:'var(--green)',        bg:'var(--green-bg)'  },
        { icon:'⏳', label:'Falta pagar',      v:faltaGeral, cor:faltaGeral>0?'var(--red)':'var(--green)', bg:'rgba(255,77,77,0.06)' },
        { icon:'👤', label:'Pessoal',          v:totalPes,   cor:'var(--blue)',         bg:'var(--blue-bg)'   },
        { icon:'🏢', label:'Empresarial',      v:totalEmp,   cor:'var(--purple-light)', bg:'var(--purple-bg)' },
    ].map(k => `
                <div style="background:${k.bg};border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:18px;margin-bottom:4px;">${k.icon}</div>
                    <div style="font-size:20px;font-weight:800;color:${k.cor};">R$ ${k.v.toFixed(0)}</div>
                    <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;">${k.label}</div>
                </div>`).join('');

    // ── Badges das seções ──
    const setarBadges = (tipo, contas) => {
        const pagas    = contas.filter(c=>c.paga);
        const pendentes= contas.filter(c=>!c.paga);
        const sufixo   = tipo === 'pessoal' ? 'pessoal' : 'emp';
        const elPagas  = document.getElementById(`cm-badge-${sufixo}-pagas`);
        const elPend   = document.getElementById(`cm-badge-${sufixo}-pendentes`);
        const elTotal  = document.getElementById(`cm-total-${sufixo === 'emp' ? 'empresarial' : 'pessoal'}`);
        if (elPagas)  elPagas.textContent  = pagas.length    ? `✅ ${pagas.length} paga(s)` : '';
        if (elPend)   elPend.textContent   = pendentes.length ? `⏳ ${pendentes.length} pendente(s)` : '';
        if (elTotal)  elTotal.textContent  = `— R$ ${contas.reduce((s,c)=>s+c.valor,0).toFixed(2)}`;
    };
    setarBadges('pessoal', pessoais);
    setarBadges('emp',     empresariais);

    // ── Visibilidade das seções ──
    const secPes = document.getElementById('cm-secao-pessoal');
    const secEmp = document.getElementById('cm-secao-empresarial');
    const sep    = secEmp?.previousElementSibling;
    if (secPes) secPes.style.display = visivelPes ? 'block' : 'none';
    if (secEmp) secEmp.style.display = visivelEmp ? 'block' : 'none';
    if (sep)    sep.style.display    = (visivelPes && visivelEmp) ? 'block' : 'none';

    // ── Render lista por tipo ──
    const renderLista = (contas, elId, tipo) => {
        const el = document.getElementById(elId);
        if (!el) return;
        if (!contas.length) {
            el.innerHTML = `<div style="padding:14px;text-align:center;color:var(--text-dim);font-size:13px;">Nenhuma conta ${tipo === 'pessoal' ? 'pessoal' : 'empresarial'} em ${mes}. Clique em "+ Nova Conta".</div>`;
            return;
        }

        // Agrupar: pendentes primeiro, depois pagas
        const pendentes = contas.filter(c=>!c.paga).sort((a,b)=>new Date(a.vencimento)-new Date(b.vencimento));
        const pagas     = contas.filter(c=> c.paga).sort((a,b)=>new Date(a.vencimento)-new Date(b.vencimento));

        const renderCard = (c) => {
            const vc   = new Date(c.vencimento + 'T00:00:00');
            const dias = Math.ceil((vc - hoje) / 86400000);
            const atrasada  = !c.paga && dias < 0;
            const vencendo  = !c.paga && dias >= 0 && dias <= 3;
            const lojaNome  = c.lojaId ? (lojas.find(l=>l.id==c.lojaId)?.nome || '') : '';
            const badgeTxt  = c.paga ? '✅ Paga' : atrasada ? `🔴 ${Math.abs(dias)}d atraso` : dias === 0 ? '🟡 Hoje' : vencendo ? `🟡 ${dias}d` : `⏱ ${dias}d (vence ${vc.getDate().toString().padStart(2,'0')}/${(vc.getMonth()+1).toString().padStart(2,'0')})`;
            const badgeCor  = c.paga ? 'var(--green)' : atrasada ? 'var(--red)' : vencendo ? '#ffc107' : dias <= 15 ? 'var(--blue)' : 'var(--text-muted)';
            const borderCor = atrasada ? 'var(--red)' : vencendo ? '#ffc107' : 'var(--border)';

            const deObrigacao = c._origem === 'obrigacao';
            return `<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 14px;background:var(--bg-surface);border:1px solid ${borderCor};border-radius:10px;margin-bottom:8px;${c.paga?'opacity:0.55;':''}flex-wrap:wrap;gap:8px;">
                        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;">
                            <span style="font-size:20px;flex-shrink:0;">${CM_CAT_EMOJI[c.categoria]||'📝'}</span>
                            <div style="min-width:0;">
                                <div style="font-size:13px;font-weight:700;color:var(--text-main);${c.paga?'text-decoration:line-through;':''}">${c.descricao}</div>
                                <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:10px;color:var(--text-dim);margin-top:2px;">
                                    ${lojaNome ? `<span>🏪 ${lojaNome}</span>` : ''}
                                    <span>${CM_FORMA_LABEL[c.forma]||''}</span>
                                    ${c.recorrencia==='mensal'?'<span>🔁 Fixa</span>':''}
                                    ${c.paga_em?`<span>Paga ${c.paga_em}</span>`:''}
                                    ${c.parcelaAtual && c.parcelaTotal ? `<span style="color:#ffc107;font-weight:700;">💳 ${c.parcelaAtual}/${c.parcelaTotal} · ${Math.max(c.parcelaTotal-c.parcelaAtual+1,0)}x restam</span>` : ''}
                                    ${deObrigacao?'<span style="color:var(--purple-light);">📋 Contas a Pagar</span>':''}
                                </div>
                            </div>
                        </div>
                        <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                            <span style="font-size:11px;font-weight:700;color:${badgeCor};">${badgeTxt}</span>
                            <span style="font-size:16px;font-weight:800;color:var(--text-main);">R$ ${c.valor.toFixed(2)}</span>
                            ${!c.paga && !deObrigacao ? `<button onclick="pagarContaMes(${c.id})" class="btn-success" style="padding:4px 10px;font-size:11px;">✓ Pagar</button>` : ''}
                            ${!deObrigacao ? `<button onclick="editarContaMes(${c.id})" class="btn-info" style="padding:4px 8px;font-size:11px;">✏️</button>` : ''}
                            ${!deObrigacao ? `<button onclick="deletarContaMes(${c.id})" class="btn-danger" style="padding:4px 8px;font-size:11px;">🗑️</button>` : `<span style="font-size:10px;color:var(--text-dim);">Gerencie em<br>Contas a Pagar</span>`}
                        </div>
                    </div>`;
        };

        let html = '';
        if (pendentes.length) {
            html += `<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:8px;">⏳ Pendentes (${pendentes.length})</div>`;
            html += pendentes.map(renderCard).join('');
        }
        if (pagas.length) {
            html += `<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;margin:12px 0 8px;">✅ Pagas (${pagas.length})</div>`;
            html += pagas.map(renderCard).join('');
        }
        el.innerHTML = html;
    };

    renderLista(pessoais,     'cm-lista-pessoal',     'pessoal');
    renderLista(empresariais, 'cm-lista-empresarial', 'empresarial');

    // ── Comparativo mês anterior ──
    const elComp = document.getElementById('cm-comparativo');
    if (elComp) {
        const [ano, mesN] = mes.split('-').map(Number);
        const mesAnt  = mesN===1 ? `${ano-1}-12` : `${ano}-${String(mesN-1).padStart(2,'0')}`;
        const todasAnt= (_ler('contas-mes')||[]).filter(c=>c.mes===mesAnt);
        if (todasAnt.length) {
            const totalAnt  = todasAnt.reduce((s,c)=>s+c.valor,0);
            const delta     = totalGeral - totalAnt;
            elComp.innerHTML = `
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;">📊 Comparativo com mês anterior</div>
                        <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;">
                            <div style="text-align:center;padding:10px 16px;background:var(--bg-hover);border-radius:8px;">
                                <div style="font-size:10px;color:var(--text-dim);">Mês anterior</div>
                                <div style="font-size:18px;font-weight:800;color:var(--text-main);">R$ ${totalAnt.toFixed(0)}</div>
                            </div>
                            <div style="font-size:20px;color:var(--text-dim);">→</div>
                            <div style="text-align:center;padding:10px 16px;background:var(--bg-hover);border-radius:8px;">
                                <div style="font-size:10px;color:var(--text-dim);">Este mês</div>
                                <div style="font-size:18px;font-weight:800;color:var(--text-main);">R$ ${totalGeral.toFixed(0)}</div>
                            </div>
                            <div style="text-align:center;padding:10px 16px;background:${delta<=0?'var(--green-bg)':'rgba(255,77,77,0.06)'};border:1px solid ${delta<=0?'rgba(16,185,129,0.2)':'rgba(255,77,77,0.2)'};border-radius:8px;">
                                <div style="font-size:10px;color:var(--text-dim);">Variação</div>
                                <div style="font-size:18px;font-weight:800;color:${delta<=0?'var(--green)':'var(--red)'};">${delta>=0?'+':''}R$ ${delta.toFixed(0)}</div>
                            </div>
                        </div>
                    </div>`;
        } else { elComp.innerHTML = ''; }
    }
}
        // ── CRUD ──────────────────────────────────────────
function abrirFormCM() {
    _cmEditId = null;
    document.getElementById('cm-form-title').textContent = '➕ Nova Conta';
    ['cmDesc','cmValor'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
    document.getElementById('cmTipo').value = 'pessoal';
    document.getElementById('cmCategoria').value = 'moradia';
    document.getElementById('cmForma').value = 'pix';
    document.getElementById('cmRecorrencia').value = 'unica';
    document.getElementById('cmCaixa').value = '';
    document.getElementById('cm-loja-group').style.display = 'none';
    // Default: dia 10 do mês atual
    const mes = document.getElementById('cmMes')?.value || new Date().toISOString().slice(0,7);
    document.getElementById('cmVencimento').value = `${mes}-10`;
    _preencherSelectCMLojas();
    _preencherSelectCMCaixas();
    const el = document.getElementById('cm-form');
    if (el) { el.style.display = 'flex'; }
}
function fecharFormCM() {
    const el = document.getElementById('cm-form');
    if (el) el.style.display = 'none';
    _cmEditId = null;
}
function editarContaMes(id) {
    const contas = _ler('contas-mes') || [];
    const c = contas.find(x => x.id === id);
    if (!c) return;
    _cmEditId = id;
    document.getElementById('cm-form-title').textContent = '✏️ Editar Conta';
    document.getElementById('cmTipo').value        = c.tipo || 'pessoal';
    document.getElementById('cmDesc').value        = c.descricao || '';
    document.getElementById('cmValor').value       = c.valor || '';
    document.getElementById('cmVencimento').value  = c.vencimento || '';
    document.getElementById('cmCategoria').value   = c.categoria || 'outros';
    document.getElementById('cmForma').value       = c.forma || 'pix';
    document.getElementById('cmRecorrencia').value = c.recorrencia || 'unica';
    document.getElementById('cmCaixa').value       = c.caixaId || '';
    toggleCmLoja();
    if (c.lojaId) document.getElementById('cmLoja').value = c.lojaId;
    _preencherSelectCMLojas();
    _preencherSelectCMCaixas();
    document.getElementById('cm-form').style.display = 'flex';
}
async function salvarContaMes() {
    const desc  = document.getElementById('cmDesc')?.value.trim();
    const valor = parseFloat(document.getElementById('cmValor')?.value);
    const venc  = document.getElementById('cmVencimento')?.value;
    if (!desc || !valor || valor <= 0 || !venc) {
        mostrarMensagem('msg-cm', 'Preencha descrição, valor e vencimento', 'error');
        return;
    }
    const mes = venc.slice(0,7);
    const contas = [...(_ler('contas-mes') || [])];

    if (_cmEditId) {
        const idx = contas.findIndex(c => c.id === _cmEditId);
        if (idx !== -1) {
            contas[idx] = { ...contas[idx],
                tipo:        document.getElementById('cmTipo')?.value || 'pessoal',
                lojaId:      document.getElementById('cmLoja')?.value || null,
                descricao:   desc,
                categoria:   document.getElementById('cmCategoria')?.value,
                valor,
                vencimento:  venc,
                forma:       document.getElementById('cmForma')?.value,
                recorrencia: document.getElementById('cmRecorrencia')?.value,
                caixaId:     document.getElementById('cmCaixa')?.value || null,
                mes,
            };
        }
    } else {
        contas.push({
            id:          Date.now(),
            tipo:        document.getElementById('cmTipo')?.value || 'pessoal',
            lojaId:      document.getElementById('cmLoja')?.value || null,
            descricao:   desc,
            categoria:   document.getElementById('cmCategoria')?.value,
            valor,
            vencimento:  venc,
            forma:       document.getElementById('cmForma')?.value || 'pix',
            recorrencia: document.getElementById('cmRecorrencia')?.value || 'unica',
            caixaId:     document.getElementById('cmCaixa')?.value || null,
            mes,
            paga:        false,
            paga_em:     null,
            criadoEm:    new Date().toISOString()
        });
    }

    try {
        await _salvar('contas-mes', contas);
        fecharFormCM();
        // Atualizar seletor de mês para o mês da conta recém-criada
        const elMes = document.getElementById('cmMes');
        if (elMes) elMes.value = mes;
        renderContasMes();
    } catch(e) {
        mostrarMensagem('msg-cm', '❌ Erro ao salvar. Tente novamente.', 'error');
    }
}
async function pagarContaMes(id) {
    const contas = [...(_ler('contas-mes') || [])];
    const idx    = contas.findIndex(c => c.id === id);
    if (idx === -1) return;
    const c = contas[idx];

    // Debitar do caixa se vinculado — deduz do lucro se disponível
    if (c.caixaId) {
        const movs = [...(_ler('fin-movs') || [])];
        var catCM = _categoriaSaida(c.caixaId, c.valor);
        movs.push({
            id:        Date.now(),
            tipo:      'saida',
            caixaId:   c.caixaId,
            valor:     c.valor,
            categoria: catCM,
            deducao:   catCM === 'saida_lucro' ? 'lucro' : 'faturamento',
            data:      _hojeLocal(),
            descricao: 'Pagamento: ' + c.descricao,
            criadoEm:  new Date().toISOString()
        });
        await _salvar('fin-movs', movs);
    }

    contas[idx].paga    = true;
    contas[idx].paga_em = new Date().toLocaleDateString('pt-BR');
    await _salvar('contas-mes', contas);
    renderContasMes();
}
async function deletarContaMes(id) {
    if (!confirm('Deletar esta conta?')) return;
    const contas = (_ler('contas-mes') || []).filter(c => c.id !== id);
    await _salvar('contas-mes', contas);
    renderContasMes();
}
