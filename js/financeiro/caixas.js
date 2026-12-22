// Contas e caixas, com cálculo de saldo

// ── CONTAS BANCÁRIAS ──
async function salvarContaBancaria() {
    const nome = document.getElementById('finContaNome')?.value.trim();
    if (!nome) { mostrarMensagem('msg-fin-conta','Nome obrigatório','error'); return; }
    const contas = [...(_ler('fin-contas') || []), { id: Date.now(), nome, tipo: document.getElementById('finContaTipo')?.value, saldoInicial: parseFloat(document.getElementById('finContaSaldo')?.value)||0, criadoEm: new Date().toLocaleDateString('pt-BR') }];
    await _salvar('fin-contas', contas);
    document.getElementById('finContaNome').value = '';
    document.getElementById('finContaSaldo').value = '';
    mostrarMensagem('msg-fin-conta','✓ Conta adicionada!','success');
    atualizarSelectsFinanceiro();
    renderContasList();
}
async function salvarCaixa() {
    const nome  = document.getElementById('finCaixaNome')?.value.trim();
    const conta = document.getElementById('finCaixaConta')?.value;
    if (!nome || !conta) { mostrarMensagem('msg-fin-caixa','Nome e conta obrigatórios','error'); return; }
    // Caixas especiais são gerenciados automaticamente — não criar manualmente
    if (/pessoal|reserva/i.test(nome)) {
        mostrarMensagem('msg-fin-caixa','O Caixa Pessoal e Fundo de Reserva são criados automaticamente. Veja na seção Caixas Pessoais abaixo.','error');
        return;
    }
    const _titular = document.getElementById('finCaixaTitular')?.value || 'solo';
    const _meuPct  = _titular === 'compartilhado' ? (parseFloat(document.getElementById('finCaixaMeuPct')?.value)||50) : 100;
    const caixas = [...(_ler('fin-caixas') || [])];
    caixas.push({
        id: Date.now(), nome, contaId: conta,
        lojaId:       document.getElementById('finCaixaLoja')?.value || null,
        saldoInicial: parseFloat(document.getElementById('finCaixaSaldo')?.value)||0,
        saldoMinimo:  parseFloat(document.getElementById('finCaixaMinimo')?.value)||0,
        metaMensal:   parseFloat(document.getElementById('finCaixaMeta')?.value)||0,
        titular:      _titular,
        meuPct:       _meuPct,
        criadoEm: new Date().toLocaleDateString('pt-BR')
    });
    await _salvar('fin-caixas', caixas);
    document.getElementById('finCaixaNome').value  = '';
    document.getElementById('finCaixaSaldo').value = '';
    mostrarMensagem('msg-fin-caixa','✓ Caixa adicionado!','success');
    atualizarSelectsFinanceiro();
    renderContasList();
}
async function deletarCaixa(caixaId) {
    const caixas  = _ler('fin-caixas') || [];
    const cx      = caixas.find(function(c){ return c.id === caixaId; });
    if (!cx) return;

    // Bloquear exclusão dos caixas especiais
    if (cx.tipo === '_pessoal' || cx.tipo === '_reserva') {
        alert('O Caixa Pessoal e o Fundo de Reserva não podem ser excluídos.');
        return;
    }

    const saldo = calcularSaldoCaixa(caixaId).saldo;
    const aviso = saldo !== 0
        ? 'Excluir o caixa "' + cx.nome + '"?\n\nAtencao: saldo de R$ ' + saldo.toFixed(2) + ' ainda no caixa. As movimentacoes serao mantidas no historico mas o caixa sumira da tela.\n\nConfirma?'
        : 'Excluir o caixa "' + cx.nome + '"? Esta acao nao pode ser desfeita.';

    if (!confirm(aviso)) return;

    await _salvar('fin-caixas', caixas.filter(function(c){ return c.id !== caixaId; }));
    renderContasList();
    atualizarSelectsFinanceiro();
}
function calcularSaldoCaixa(caixaId) {
    const movs   = _ler('fin-movs')   || [];
    const caixas = _ler('fin-caixas') || [];
    const vendas = _ler('vendas')     || [];
    const caixa  = caixas.find(c => c.id == caixaId);
    if (!caixa) return { faturamento:0, lucro:0, proLaboreReservado:0, proLaboreSacado:0, saidas:0, saldo:0, saldoReservado:0, saldoDisponivel:0, porProduto:{} };

    let faturamento = 0, proLaboreReservado = 0, proLaboreSacado = 0, saidas = 0, saidasDoLucro = 0;
    const porProduto = {}; // { produtoNome: { faturamento, lucro, proLabore, qtd, saidas } }

    // Vendas vinculadas a este caixa (origem real do lucro)
    const vendasCaixa = vendas.filter(v => v.caixaId == caixaId);
    vendasCaixa.forEach(v => {
        const nome = v.produto || 'Sem produto';
        if (!porProduto[nome]) porProduto[nome] = { faturamento:0, lucro:0, proLabore:0, qtd:0, saidas:0 };
        const fat = (v.precoFinal||0) * (v.quantidade||1);
        const luc = v.lucroTotal || 0;
        const pl  = luc * 0.30;
        porProduto[nome].faturamento += fat;
        porProduto[nome].lucro       += luc;
        porProduto[nome].proLabore   += pl;
        porProduto[nome].qtd         += v.quantidade||1;
    });

    const CATS_EMPRESTIMO = new Set(['emprestimo_entrada','emprestimo_saida','emprestimo']);
    // Caixas especiais (pessoal e reserva) contam os empréstimos no saldo
    const ehCaixaEspecial = (caixa.tipo === '_pessoal' || caixa.tipo === '_reserva');
    movs.filter(m => m.caixaId == caixaId).forEach(m => {
        const v = parseFloat(m.valor) || 0;
        // Empréstimos: excluir só em caixas de negócio (não especiais)
        if (!ehCaixaEspecial && CATS_EMPRESTIMO.has(m.categoria)) return;
        if (m.tipo === 'entrada') {
            faturamento += v;
            if (m.categoria === 'venda' && !vendasCaixa.length) {
                // fallback: sem vendas vinculadas, usar movimentação
                const lucroMov = parseFloat(m.lucro) || (v * 0.30);
                const pl = lucroMov * 0.30;
                proLaboreReservado += pl;
                const nome = m.produtoNome || m.descricao || 'Sem produto';
                if (!porProduto[nome]) porProduto[nome] = { faturamento:0, lucro:0, proLabore:0, qtd:0, saidas:0 };
                porProduto[nome].faturamento += v;
                porProduto[nome].lucro       += lucroMov;
                porProduto[nome].proLabore   += pl;
            }
        } else if (m.tipo === 'saida') {
            saidas += v;
            if (m.categoria === 'prolabore') proLaboreSacado += v;
            // Saídas do lucro: deduzir do lucroTotal calculado
            if (m.categoria === 'saida_lucro' || m.deducao === 'lucro') saidasDoLucro += v;
            // Saídas operacionais deduzem do produto se vinculadas
            if (m.produtoNome && porProduto[m.produtoNome]) {
                porProduto[m.produtoNome].saidas = (porProduto[m.produtoNome].saidas||0) + v;
            }
        } else if (m.tipo === 'transferencia') {
            if (m.caixaDestinoId != caixaId) saidas += v;
            else faturamento += v;
        }
    });

    // Calcular pro-labore reservado a partir das vendas
    Object.values(porProduto).forEach(pp => { proLaboreReservado += pp.proLabore; });

    const saldo           = (caixa.saldoInicial||0) + faturamento - saidas;
    const saldoReservado  = Math.max(proLaboreReservado - proLaboreSacado, 0);
    const saldoDisponivel = Math.max(saldo - saldoReservado, 0);
    const lucroTotal      = Math.max(Object.values(porProduto).reduce((s,p) => s + p.lucro, 0) - saidasDoLucro, 0);

    return { faturamento, lucroTotal, proLaboreReservado, proLaboreSacado, saidas, saidasDoLucro, saldo, saldoReservado, saldoDisponivel, porProduto };
}
function toggleFormFin(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var aberto = el.style.display !== 'none';
    // Fechar todos os outros forms primeiro
    ['form-nova-conta','form-novo-caixa'].forEach(function(fid){
        var f = document.getElementById(fid);
        if (f) f.style.display = 'none';
    });
    if (!aberto) el.style.display = 'block';
}
function renderCaixaCard(cx, s, loja, alerta) {
    var lucroTotal    = s.lucroTotal;
    var proLabore     = s.saldoReservado;
    var proLaboreSac  = s.proLaboreSacado;
    var proLaboreDisp = Math.max(proLabore - proLaboreSac, 0);
    var lucroLivre    = Math.max(lucroTotal - proLabore, 0);
    var saidasLucro   = s.saidasDoLucro || 0;
    var lucroDisp     = Math.max(lucroLivre - saidasLucro, 0);
    var saidasFat     = s.saidas - proLaboreSac - saidasLucro;
    var fatDisp       = Math.max(s.faturamento - Math.max(saidasFat, 0), 0);

    // Cor do indicador lateral baseado em saldo vs meta
    var corInd = 'var(--border)';
    if (alerta) corInd = 'var(--red)';
    else if (cx.metaMensal > 0) {
        var pctMeta = s.faturamento / cx.metaMensal * 100;
        corInd = pctMeta >= 100 ? 'var(--green)' : pctMeta >= 60 ? '#ffc107' : 'var(--red)';
    } else if (s.saldo > 0) corInd = 'var(--green)';

    // Contas a pagar com dias restantes
    var mesAtual  = new Date().toISOString().slice(0,7);
    var hoje      = new Date(); hoje.setHours(0,0,0,0);
    var obrig     = (_ler('fin-obrigacoes')||[]).filter(function(o){ return o.caixaId==cx.id && o.status!=='quitado' && o.tipo!=='receber'; });
    var parcCards = (_ler('fin-parcelas')||[]).filter(function(p){ return p.caixaId==cx.id && p.mesParcela===mesAtual && !p.paga; });
    var contasMesCx = (_ler('contas-mes')||[]).filter(function(c){ return c.caixaId==cx.id && c.mes===mesAtual && !c.paga; });
    var totalObrig = obrig.reduce(function(s,o){ return s+Math.max((o.valor||0)-(o.pago||0),0); },0)
                   + parcCards.reduce(function(s,p){ return s+(p.valor||0); },0)
                   + contasMesCx.reduce(function(s,c){ return s+(c.valor||0); },0);

    var htmlObrig = '';
    if (obrig.length || parcCards.length || contasMesCx.length) {
        var EMPS = new Set(['emprestimo_entrada','emprestimo_saida','emprestimo']);
    var allContas = [];
        obrig.forEach(function(o){
            var venc = o.vencimento ? new Date(o.vencimento+'T00:00:00') : null;
            var dias = venc ? Math.ceil((venc-hoje)/86400000) : null;
            allContas.push({ nome: o.descricao||o.nome, valor: Math.max((o.valor||0)-(o.pago||0),0), dias });
        });
        contasMesCx.forEach(function(c){
            var venc = c.vencimento ? new Date(c.vencimento+'T00:00:00') : null;
            var dias = venc ? Math.ceil((venc-hoje)/86400000) : null;
            allContas.push({ nome: c.descricao||c.nome, valor: c.valor||0, dias });
        });
        parcCards.forEach(function(p){
            var cartoes = _ler('fin-cartoes')||[];
            var ct = cartoes.find(function(c){ return c.id===p.cartaoId; });
            var dias = ct && ct.diaVencimento ? Math.ceil((new Date(hoje.getFullYear(),hoje.getMonth(),ct.diaVencimento)-hoje)/86400000) : null;
            allContas.push({ nome: p.descricao + (ct?' · '+ct.nome:''), valor: p.valor||0, dias });
        });
        allContas.sort(function(a,b){ return (a.dias??999)-(b.dias??999); });
        htmlObrig = '<div style="margin-top:12px;border-top:1px solid var(--border);padding-top:10px;">' +
            '<div style="font-size:10px;color:var(--red);font-weight:700;text-transform:uppercase;margin-bottom:6px;">⚠️ Contas a Pagar — R$ ' + totalObrig.toFixed(0) + '</div>' +
            allContas.slice(0,5).map(function(c){
                var corDias = c.dias===null?'var(--text-dim)':c.dias<0?'var(--red)':c.dias<=3?'#ffc107':'var(--text-dim)';
                var labelDias = c.dias===null?'':c.dias<0?'('+Math.abs(c.dias)+'d atraso)':c.dias===0?'(vence hoje!)':'('+c.dias+'d)';
                return '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.04);">' +
                    '<span style="color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:60%;">' + c.nome + '</span>' +
                    '<span style="display:flex;gap:6px;align-items:center;flex-shrink:0;">' +
                        '<span style="color:' + corDias + ';font-size:10px;">' + labelDias + '</span>' +
                        '<span style="color:var(--red);font-weight:700;">R$ ' + c.valor.toFixed(0) + '</span>' +
                    '</span>' +
                '</div>';
            }).join('') +
            (allContas.length>5?'<div style="font-size:10px;color:var(--text-dim);margin-top:4px;">+ '+(allContas.length-5)+' mais no painel</div>':'') +
        '</div>';
    }

    var uid = 'cx-det-' + cx.id;

    var _fotoCx = cx.fotoUrl || '';
    var _avatarCx = _fotoCx
        ? '<img src="' + _fotoCx + '" style="width:36px;height:36px;border-radius:8px;object-fit:cover;border:2px solid var(--border);flex-shrink:0;">'
        : '<div style="width:36px;height:36px;border-radius:8px;background:rgba(124,58,237,0.12);border:1px solid rgba(124,58,237,0.2);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">💼</div>';

    return '<div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid ' + corInd + ';border-radius:10px;padding:14px 16px;position:relative;">' +
        (alerta ? '<div style="position:absolute;top:-8px;right:12px;background:var(--red);color:white;font-size:9px;font-weight:700;padding:2px 8px;border-radius:8px;">⚠️ Saldo baixo</div>' : '') +

        // Linha principal: foto + nome + saldo + botões
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
            _avatarCx +
            '<div style="flex:1;min-width:0;cursor:pointer;" onclick="toggleCaixaDetalhe(\x27' + uid + '\x27)">' +
                '<div style="font-size:14px;font-weight:700;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + cx.nome + (loja?' <span style="font-size:11px;color:var(--text-dim);font-weight:400;">· '+loja.nome+'</span>':'') + '</div>' +
                (totalObrig>0?'<div style="font-size:10px;color:var(--red);font-weight:600;">⚠️ R$ '+totalObrig.toFixed(0)+' a pagar</div>':'') +
            '</div>' +
            // Saldo
            '<div style="text-align:right;cursor:pointer;flex-shrink:0;" onclick="toggleCaixaDetalhe(\x27' + uid + '\x27)">' +
                '<div style="font-size:18px;font-weight:900;color:' + (s.saldo>=0?'var(--green)':'var(--red)') + ';font-family:JetBrains Mono,monospace;">R$ ' + s.saldo.toFixed(0) + '</div>' +
                '<div style="font-size:10px;color:var(--text-dim);">saldo total</div>' +
            '</div>' +
            // Botões compactos
            '<div style="display:flex;gap:4px;flex-shrink:0;">' +
                '<button onclick="abrirMovRapida('+cx.id+',\x27entrada\x27)" class="btn-success" style="padding:6px 10px;font-size:11px;" title="Entrada">+R$</button>' +
                '<button onclick="abrirMovRapida('+cx.id+',\x27saida\x27)" class="btn-danger" style="padding:6px 10px;font-size:11px;" title="Saída">-R$</button>' +
                '<button onclick="abrirVendaRapidaCaixa('+cx.id+')" style="padding:6px 10px;font-size:11px;background:linear-gradient(135deg,rgba(16,185,129,0.8),rgba(59,130,246,0.8));border:1px solid rgba(16,185,129,0.5);color:#fff;border-radius:6px;cursor:pointer;" title="Venda">🛒</button>' +
                '<button onclick="abrirModalVendaLivre();setTimeout(function(){var s=document.getElementById(\x27vl-caixa\x27);if(s)s.value=\x27'+cx.id+'\x27;},150);" style="padding:6px 10px;font-size:11px;background:rgba(16,185,129,0.10);border:1px solid rgba(16,185,129,0.35);color:var(--green);border-radius:6px;cursor:pointer;" title="Venda livre (sem estoque)">⚡</button>' +
                '<button onclick="abrirPainelCaixa('+cx.id+')" style="padding:6px 10px;font-size:11px;background:rgba(124,58,237,0.1);border:1px solid rgba(124,58,237,0.3);color:var(--purple-light);border-radius:6px;cursor:pointer;" title="Painel completo">📊</button>' +
                '<button onclick="toggleCaixaDetalhe(\x27'+uid+'\x27)" style="padding:6px 8px;font-size:11px;background:none;border:1px solid var(--border);color:var(--text-muted);border-radius:6px;cursor:pointer;" title="Ver detalhes" id="btn-det-'+cx.id+'">▾</button>' +
            '</div>' +
        '</div>' +

        // Painel de detalhes (colapsado por padrão)
        '<div id="' + uid + '" style="display:none;margin-top:12px;">' +
            '<div style="height:1px;background:var(--border);margin-bottom:10px;"></div>' +
            // KPIs detalhados
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">' +
                '<div style="background:var(--bg-hover);border-radius:7px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">📥 Faturamento</div><div style="font-size:15px;font-weight:800;color:var(--blue);font-family:JetBrains Mono,monospace;">R$ '+s.faturamento.toFixed(0)+'</div></div>' +
                '<div style="background:var(--bg-hover);border-radius:7px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">📤 Saídas</div><div style="font-size:15px;font-weight:800;color:var(--red);font-family:JetBrains Mono,monospace;">R$ '+s.saidas.toFixed(0)+'</div></div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">' +
                '<div style="background:rgba(16,185,129,0.07);border:1px solid rgba(16,185,129,0.15);border-radius:7px;padding:8px;"><div style="font-size:9px;color:var(--green);text-transform:uppercase;font-weight:700;">📈 Lucro gerado</div><div style="font-size:15px;font-weight:800;color:var(--green);font-family:JetBrains Mono,monospace;">R$ '+lucroTotal.toFixed(0)+'</div></div>' +
                '<div style="background:rgba(255,193,7,0.07);border:1px solid rgba(255,193,7,0.15);border-radius:7px;padding:8px;"><div style="font-size:9px;color:#ffc107;text-transform:uppercase;font-weight:700;">💰 Pró-labore</div><div style="font-size:15px;font-weight:800;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ '+proLabore.toFixed(0)+'<span style="font-size:10px;color:var(--text-dim);font-weight:400;"> / disp. '+proLaboreDisp.toFixed(0)+'</span></div></div>' +
            '</div>' +
            '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;font-weight:700;margin:6px 0 4px;">💡 Disponível</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin-bottom:8px;">' +
                '<div style="text-align:center;background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.15);border-radius:7px;padding:7px;"><div style="font-size:9px;color:var(--blue);font-weight:700;">💵 Fat.</div><div style="font-size:13px;font-weight:800;color:var(--blue);">R$ '+fatDisp.toFixed(0)+'</div></div>' +
                '<div style="text-align:center;background:rgba(255,193,7,0.07);border:1px solid rgba(255,193,7,0.15);border-radius:7px;padding:7px;"><div style="font-size:9px;color:#ffc107;font-weight:700;">💰 Pró-lab</div><div style="font-size:13px;font-weight:800;color:#ffc107;">R$ '+proLaboreDisp.toFixed(0)+'</div></div>' +
                '<div style="text-align:center;background:rgba(16,185,129,0.07);border:1px solid rgba(16,185,129,0.15);border-radius:7px;padding:7px;"><div style="font-size:9px;color:var(--green);font-weight:700;">📈 Lucro</div><div style="font-size:13px;font-weight:800;color:var(--green);">R$ '+lucroDisp.toFixed(0)+'</div></div>' +
            '</div>' +
            // Meta mensal
            (cx.metaMensal > 0 ? (function(){
                var pctM = Math.min((s.faturamento/cx.metaMensal)*100,100);
                var corM = pctM>=100?'var(--green)':pctM>=60?'#ffc107':'var(--red)';
                return '<div style="background:var(--bg-hover);border-radius:7px;padding:8px;margin-bottom:8px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:3px;">' +
                        '<span style="color:var(--text-dim);">🎯 Meta mensal</span>' +
                        '<span style="font-weight:700;color:'+corM+';">'+pctM.toFixed(0)+'% — R$ '+s.faturamento.toFixed(0)+'/'+cx.metaMensal.toFixed(0)+'</span>' +
                    '</div>' +
                    '<div style="height:5px;background:var(--bg-surface);border-radius:3px;overflow:hidden;">' +
                        '<div style="height:100%;background:'+corM+';width:'+pctM.toFixed(0)+'%;border-radius:3px;"></div>' +
                    '</div>' +
                '</div>';
            })() : '') +
            // Contas a pagar
            htmlObrig +
            // ═════ ANOTAÇÕES ═════
            _cxRenderAnotacoes(cx.id) +
            // Botões secundários
            '<div style="display:flex;gap:5px;margin-top:10px;flex-wrap:wrap;">' +
                '<button onclick="abrirEmprestimoCaixa('+cx.id+')" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;">🔄 Empréstimo</button>' +
                '<button onclick="abrirEditarCaixa('+cx.id+')" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;">✏️ Editar</button>' +
                '<button onclick="deletarCaixa('+cx.id+')" style="background:none;border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:5px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;">🗑️ Excluir</button>' +
            '</div>' +
        '</div>' +
    '</div>';
}
function toggleCaixaDetalhe(uid) {
    var el  = document.getElementById(uid);
    var btn = document.getElementById('btn-det-' + uid.replace('cx-det-',''));
    if (!el) return;
    var aberto = el.style.display !== 'none';
    el.style.display  = aberto ? 'none' : 'block';
    if (btn) btn.textContent = aberto ? '▾' : '▴';
}
// ═══════════════════════════════════════════════════════════════
// ANOTAÇÕES POR CAIXA (Financeiro → Contas e Caixas)
// ═══════════════════════════════════════════════════════════════
var _cxVerTodasNotas = {}; // { caixaId: bool } — expandir todas
function _cxLerNotas() {
    return _ler('caixa-anotacoes') || [];
}
function _cxNotasDoCaixa(caixaId) {
    var todas = _cxLerNotas();
    return todas.filter(function(n){ return String(n.caixaId) === String(caixaId); })
                .sort(function(a,b){ return new Date(b.criadoEm || 0) - new Date(a.criadoEm || 0); });
}
function _cxFormatarData(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var dia = String(d.getDate()).padStart(2, '0');
    var mes = String(d.getMonth() + 1).padStart(2, '0');
    var hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return dia + '/' + mes + ' · ' + hora;
}
function _cxRenderAnotacoes(caixaId) {
    var notas = _cxNotasDoCaixa(caixaId);
    var verTodas = !!_cxVerTodasNotas[caixaId];
    var mostrar = verTodas ? notas : notas.slice(0, 2);

    var html = '<div style="margin-top:12px;padding-top:12px;border-top:1px dashed rgba(255,255,255,0.06);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
            '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:flex;align-items:center;gap:6px;">' +
                '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>' +
                'Anotações' + (notas.length ? ' (' + notas.length + ')' : '') +
            '</div>' +
            '<button onclick="_cxAbrirModalNota(' + caixaId + ',null)" style="background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:3px 10px;border-radius:6px;font-family:inherit;font-size:10px;font-weight:700;cursor:pointer;">+ Nova</button>' +
        '</div>';

    if (notas.length === 0) {
        html += '<div style="font-size:11px;color:var(--text-dim);font-style:italic;padding:6px;text-align:center;">Nenhuma anotação</div>';
    } else {
        mostrar.forEach(function(n){
            html += '<div style="background:rgba(255,255,255,0.015);border:1px solid rgba(255,255,255,0.03);border-radius:6px;padding:8px 10px;margin-bottom:5px;font-size:11px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:3px;">' +
                    '<span style="font-size:10px;color:var(--text-dim);font-family:JetBrains Mono,monospace;font-weight:600;">' + _cxFormatarData(n.criadoEm) + '</span>' +
                    '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                        '<button onclick="_cxAbrirModalNota(' + caixaId + ',' + n.id + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-size:10px;padding:0;">✏️</button>' +
                        '<button onclick="_cxExcluirNota(' + n.id + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-size:10px;padding:0;">🗑</button>' +
                    '</div>' +
                '</div>' +
                '<div style="color:var(--text-main);line-height:1.5;white-space:pre-wrap;word-wrap:break-word;">' + _esc(n.texto || '') + '</div>' +
            '</div>';
        });

        if (notas.length > 2) {
            html += '<div style="text-align:center;margin-top:4px;">' +
                '<button onclick="_cxToggleVerTodasNotas(' + caixaId + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;padding:4px 8px;">' +
                    (verTodas ? '▾ Recolher' : '▸ Ver todas (' + notas.length + ')') +
                '</button>' +
            '</div>';
        }
    }

    html += '</div>';
    return html;
}
function _cxToggleVerTodasNotas(caixaId) {
    _cxVerTodasNotas[caixaId] = !_cxVerTodasNotas[caixaId];
    if (typeof renderContasList === 'function') renderContasList();
}
function _cxAbrirModalNota(caixaId, notaId) {
    var prev = document.getElementById('cx-nota-modal');
    if (prev) prev.remove();

    var nota = null;
    if (notaId) {
        var todas = _cxLerNotas();
        nota = todas.find(function(n){ return n.id === notaId; });
    }

    var caixas = _ler('fin-caixas') || [];
    var caixa = caixas.find(function(c){ return c.id === caixaId; });
    var nomeCaixa = caixa ? caixa.nome : '';

    var modal = document.createElement('div');
    modal.id = 'cx-nota-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:480px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ ANOTAÇÃO · ' + _esc(nomeCaixa).toUpperCase() + '</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">' + (nota ? 'Editar anotação' : 'Nova anotação') + '</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'cx-nota-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:14px;">' +
                '<textarea id="cx-nota-texto" placeholder="Digite sua anotação..." style="width:100%;min-height:140px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:12px;border-radius:8px;font-family:inherit;font-size:13px;line-height:1.5;resize:vertical;">' + (nota ? _esc(nota.texto || '') : '') + '</textarea>' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'cx-nota-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_cxSalvarNota(' + caixaId + ',' + (notaId || 'null') + ')" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('cx-nota-texto')?.focus(); }, 100);
}
async function _cxSalvarNota(caixaId, notaId) {
    var texto = document.getElementById('cx-nota-texto').value.trim();
    if (!texto) { alert('Digite algum texto'); return; }

    var todas = _cxLerNotas();
    if (notaId) {
        var n = todas.find(function(x){ return x.id === notaId; });
        if (n) {
            n.texto = texto;
            n.atualizadoEm = new Date().toISOString();
        }
    } else {
        todas.push({
            id: Date.now() + Math.floor(Math.random() * 1000),
            caixaId: caixaId,
            texto: texto,
            criadoEm: new Date().toISOString(),
            atualizadoEm: new Date().toISOString()
        });
    }
    try {
        await _salvar('caixa-anotacoes', todas);
        document.getElementById('cx-nota-modal')?.remove();
        if (typeof renderContasList === 'function') renderContasList();
    } catch(err) { alert('Erro ao salvar: ' + err.message); }
}
async function _cxExcluirNota(notaId) {
    if (!confirm('Excluir esta anotação?')) return;
    var todas = _cxLerNotas();
    todas = todas.filter(function(n){ return n.id !== notaId; });
    try {
        await _salvar('caixa-anotacoes', todas);
        if (typeof renderContasList === 'function') renderContasList();
    } catch(err) { alert('Erro: ' + err.message); }
}
// ═══════════════════════════════════════════════════════════════
// RESCUE: consertar contas fantasmas
// ═══════════════════════════════════════════════════════════════
// Quando o Supabase falha ou perde o link entre caixa.contaId e fin-contas,
// esta função reconstrói as contas faltantes com nomes que o usuário informa.
async function _consertarContasFantasmas() {
    var caixas = _ler('fin-caixas') || [];
    var contas = _ler('fin-contas') || [];
    var caixasEspeciais = new Set([900000002, 900000003]);
    var idsCadastrados = new Set(contas.map(function(c){ return String(c.id); }));
    var idsFantasmas = [];
    caixas.forEach(function(c){
        if (!c.contaId || caixasEspeciais.has(c.id)) return;
        var cid = String(c.contaId);
        if (!idsCadastrados.has(cid) && idsFantasmas.indexOf(cid) === -1) {
            idsFantasmas.push(cid);
        }
    });
    if (idsFantasmas.length === 0) {
        alert('✅ Nenhuma conta fantasma encontrada — tudo em ordem.');
        return;
    }

    var msg = 'Encontradas ' + idsFantasmas.length + ' conta(s) sem nome. Vou pedir o nome de cada uma:';
    if (!confirm(msg)) return;

    for (var i = 0; i < idsFantasmas.length; i++) {
        var idFant = idsFantasmas[i];
        // Mostrar quais caixas estão vinculados a essa conta pra dar contexto
        var caixasVinc = caixas.filter(function(c){ return String(c.contaId) === idFant; }).map(function(c){ return c.nome; });
        var contexto = caixasVinc.length ? '\nCaixas vinculados: ' + caixasVinc.join(', ') : '';
        var nome = prompt('Nome da conta #' + idFant + '?' + contexto, '');
        if (!nome || !nome.trim()) continue;
        var idNum = /^\d+$/.test(idFant) ? Number(idFant) : idFant;
        contas.push({
            id: idNum,
            nome: nome.trim(),
            tipo: 'corrente',
            fotoUrl: '',
            criadoEm: _hojeLocal()
        });
    }

    try {
        await _salvar('fin-contas', contas);
        alert('✅ Contas restauradas com sucesso!');
        renderContasList();
    } catch(err) {
        alert('❌ Erro ao salvar: ' + err.message);
    }
}
function renderContasList() {
    const contas  = _ler('fin-contas')  || [];
    const caixas  = _ler('fin-caixas')  || [];
    const lojas   = _ler('lojas')       || [];
    const el = document.getElementById('fin-contas-lista');
    if (!el) return;
    // Excluir caixas especiais e conta pessoal das contas normais (têm seção própria abaixo)
    const caixasEspeciais = new Set([900000002, 900000003]);
    const contasNegocio = contas.filter(c => c.tipo !== '_pessoal');

    // Caixas sem conta bancária vinculada (não são especiais nem pessoais)
    const caixasSemConta = caixas.filter(function(c) {
        return !c.contaId && !caixasEspeciais.has(c.id) && c.tipo !== '_pessoal' && c.tipo !== '_reserva';
    });

    // Renderizar caixas sem conta em grupo próprio
    var htmlSemConta = '';
    if (caixasSemConta.length) {
        htmlSemConta = '<div class="form-section" style="margin-bottom:20px;">' +
            '<div style="font-size:13px;font-weight:700;color:var(--text-muted);margin-bottom:14px;padding-bottom:10px;border-bottom:1px solid var(--border);">💼 Caixas (sem conta bancária vinculada)</div>' +
            '<div style="display:flex;flex-direction:column;gap:14px;">' +
            caixasSemConta.map(function(cx) {
                const s    = calcularSaldoCaixa(cx.id);
                const loja = lojas.find(function(l){ return l.id == cx.lojaId; });
                const alerta = cx.saldoMinimo > 0 && s.saldo <= cx.saldoMinimo;
                return renderCaixaCard(cx, s, loja, alerta);
            }).join('') +
            '</div></div>';
    }

    // Caixas com contaId mas sem conta cadastrada
    const todosOsCaixasComContaCheck = caixas.filter(c => c.contaId && !caixasEspeciais.has(c.id));
    if (!contasNegocio.length && !caixasSemConta.length && !todosOsCaixasComContaCheck.length) {
        el.innerHTML = htmlSemConta || '<div class="no-data" style="padding:40px;">Nenhuma conta ou caixa cadastrado.</div>';
    } else {
    // Todos os caixas que têm contaId (qualquer conta)
    const todosOsCaixasComConta = caixas.filter(c => c.contaId && !caixasEspeciais.has(c.id));
    // IDs das contas já cadastradas (como strings para comparação segura)
    const contasCadastradasIds = new Set(contasNegocio.map(c => String(c.id)));
    // IDs de contas usadas por caixas MAS que NÃO estão em fin-contas → fantasmas
    const idsFantasmas = [...new Set(
        todosOsCaixasComConta
            .map(c => String(c.contaId))
            .filter(cid => !contasCadastradasIds.has(cid))
    )];
    const contasFantasmas = idsFantasmas.map(cid => ({
        id: cid, nome: 'Conta #' + cid + ' — clique ✏️ para nomear',
        tipo: 'desconhecida', criadoEm: '', _fantasma: true
    }));
    // Renderiza AS DUAS: cadastradas primeiro, fantasmas depois
    const contasParaRender = [...contasNegocio, ...contasFantasmas];
    var bannerFantasmas = '';
    if (contasFantasmas.length > 0) {
        bannerFantasmas = '<div style="background:rgba(251,191,36,0.08);border:1px solid rgba(251,191,36,0.30);border-radius:12px;padding:12px 16px;margin-bottom:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">' +
            '<div style="flex:1;min-width:200px;">' +
                '<div style="font-size:12px;font-weight:800;color:#fbbf24;margin-bottom:2px;">⚠ ' + contasFantasmas.length + ' conta' + (contasFantasmas.length > 1 ? 's' : '') + ' sem nome</div>' +
                '<div style="font-size:11px;color:var(--text-muted);line-height:1.5;">Seus caixas estão vinculados a contas que não têm nome cadastrado. Clique em "Consertar" pra nomeá-las de uma vez.</div>' +
            '</div>' +
            '<button onclick="_consertarContasFantasmas()" style="background:linear-gradient(135deg,#fbbf24,#f59e0b);border:none;color:#000;padding:9px 16px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:800;">Consertar contas</button>' +
        '</div>';
    }
    el.innerHTML = htmlSemConta + bannerFantasmas + contasParaRender.map(conta => {
        const caixasConta = caixas.filter(c => String(c.contaId) === String(conta.id) && !caixasEspeciais.has(c.id));
        const saldoTotal  = caixasConta.reduce((s,c) => s + calcularSaldoCaixa(c.id).saldo, 0);
        const plTotal     = caixasConta.reduce((s,c) => s + calcularSaldoCaixa(c.id).saldoReservado, 0);
        const dispTotal   = caixasConta.reduce((s,c) => s + calcularSaldoCaixa(c.id).saldoDisponivel, 0);

        const _fotoC = conta.fotoUrl || '';
        return `
                <div class="form-section" style="margin-bottom:20px;">
                    <!-- Header da conta -->
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border);">
                        <div style="display:flex;align-items:center;gap:12px;">
                            ${_fotoC
                        ? `<img src="${_fotoC}" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:2px solid var(--border);flex-shrink:0;" >`
                        : `<div style="width:44px;height:44px;border-radius:10px;background:rgba(124,58,237,0.12);border:2px solid rgba(124,58,237,0.25);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0;">🏦</div>`
                    }
                            <div>
                                <div style="font-size:16px;font-weight:700;color:var(--text-main);">${conta.nome}</div>
                                <div style="font-size:11px;color:var(--text-muted);">${conta.tipo||''} · Criado em ${conta.criadoEm||''}</div>
                            </div>
                        </div>
                        <div style="display:flex;align-items:center;gap:14px;">
                            <div style="text-align:right;">
                                <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;">Saldo total</div>
                                <div style="font-size:18px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${saldoTotal.toFixed(0)}</div>
                            </div>
                            <button onclick="abrirEditarConta(${conta.id})" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 9px;border-radius:7px;cursor:pointer;font-size:12px;flex-shrink:0;" title="Editar conta">✏️</button>
                        </div>
                    </div>

                    <!-- Caixas desta conta -->
                    <div style="display:flex;flex-direction:column;gap:14px;">
                        ${caixasConta.length === 0
                    ? '<div style="color:var(--text-dim);font-size:12px;text-align:center;padding:20px;">Nenhum caixa nesta conta</div>'
                    : caixasConta.map(cx => {
                        const s     = calcularSaldoCaixa(cx.id);
                        const loja  = lojas.find(l => l.id == cx.lojaId);
                        const alerta= cx.saldoMinimo > 0 && s.saldo <= cx.saldoMinimo;
                        const produtos = Object.entries(s.porProduto);

                        return renderCaixaCard(cx, s, loja, alerta);
                        }).join('')}
                    </div>
                </div>`;
    }).join('');
    } // end else (contasNegocio)

    // ── Adicionar seção de Caixas Especiais ──
    // Lê do cache (garantirCaixasEspeciais já rodou no iniciarFinanceiro)
    const caixaPessoal = caixas.find(c => c.tipo === '_pessoal');
    const caixaReserva = caixas.find(c => c.tipo === '_reserva');
    // Render contas pessoais e empréstimos do fundo após DOM construído
    setTimeout(() => {
        if (caixaPessoal) {
            const sPes = calcularSaldoCaixa(caixaPessoal.id);
            renderContasPessoaisCard(caixaPessoal.id, sPes.saldo);
        }
        renderEmprestimosReserva();
    }, 50);
    const debitos = _ler('fin-debitos-reserva') || [];
    const debitosAtivos = debitos.filter(d => !d.quitado);

    el.innerHTML += `
            <div style="margin-top:24px;">
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
                    <div style="flex:1;height:1px;background:var(--border);"></div>
                    Caixas Pessoais
                    <div style="flex:1;height:1px;background:var(--border);"></div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;">

                    ${caixaPessoal ? (() => {
                const s = calcularSaldoCaixa(caixaPessoal.id);
                const uid_pes = 'det-pessoal-' + caixaPessoal.id;
                return `
                        <div style="background:linear-gradient(135deg,rgba(124,58,237,0.08),rgba(124,58,237,0.03));border:1px solid rgba(124,58,237,0.25);border-left:3px solid var(--purple-light);border-radius:10px;padding:14px 16px;">
                            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                                <div style="flex:1;min-width:0;cursor:pointer;" onclick="toggleCaixaDetalhe('${uid_pes}')">
                                    <div style="font-size:14px;font-weight:700;color:var(--purple-light);">💜 Caixa Pessoal</div>
                                    <div style="font-size:10px;color:var(--text-dim);">Pró-labore · Gastos pessoais</div>
                                </div>
                                <div style="text-align:right;cursor:pointer;flex-shrink:0;" onclick="toggleCaixaDetalhe('${uid_pes}')">
                                    <div style="font-size:18px;font-weight:900;color:${s.saldo>=0?'var(--purple-light)':'var(--red)'};font-family:JetBrains Mono,monospace;">R$ ${s.saldo.toFixed(0)}</div>
                                    <div style="font-size:10px;color:var(--text-dim);">saldo total</div>
                                </div>
                                <div style="display:flex;gap:4px;flex-shrink:0;">
                                    <button onclick="abrirMovRapidaPessoal('entrada')" class="btn-success" style="padding:6px 10px;font-size:11px;" title="Entrada">+R$</button>
                                    <button onclick="abrirMovRapidaPessoal('saida')" class="btn-danger" style="padding:6px 10px;font-size:11px;" title="Saída">-R$</button>
                                    <button onclick="sacarPessoal()" style="padding:6px 10px;font-size:11px;background:rgba(124,58,237,0.15);border:1px solid rgba(124,58,237,0.3);color:var(--purple-light);border-radius:6px;cursor:pointer;" title="Gastar">💸</button>
                                    <button onclick="abrirPainelCaixa(${caixaPessoal.id})" style="padding:6px 10px;font-size:11px;background:rgba(124,58,237,0.1);border:1px solid rgba(124,58,237,0.3);color:var(--purple-light);border-radius:6px;cursor:pointer;" title="Painel completo (entradas, saídas, ajuste)">📊</button>
                                    <button onclick="toggleCaixaDetalhe('${uid_pes}')" style="padding:6px 8px;font-size:11px;background:none;border:1px solid var(--border);color:var(--text-muted);border-radius:6px;cursor:pointer;" id="btn-det-${uid_pes}">▾</button>
                                </div>
                            </div>
                            <div id="${uid_pes}" style="display:none;margin-top:12px;border-top:1px solid rgba(124,58,237,0.2);padding-top:10px;">
                                <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                                    <button onclick="abrirEntradaProgramadaPessoal(_idCaixaPessoal())" style="flex:1;background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.3);color:var(--blue);padding:7px;border-radius:8px;cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;">📅 Entrada futura</button>
                                    <button onclick="editarCaixaEspecial('pessoal')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:7px 10px;border-radius:8px;cursor:pointer;font-size:11px;font-family:inherit;">✏️</button>
                                </div>
                                <div id="pessoal-contas-wrap" style="margin-bottom:10px;"></div>
                                <div style="background:rgba(124,58,237,0.05);border:1px solid rgba(124,58,237,0.2);border-radius:8px;padding:10px;margin-bottom:10px;">
                                    <div style="display:flex;justify-content:space-between;align-items:center;">
                                        <div style="font-size:11px;font-weight:700;color:var(--purple-light);">🎯 Simulador de Meta</div>
                                        <button onclick="abrirSimuladorMeta()" style="background:rgba(124,58,237,0.15);border:1px solid rgba(124,58,237,0.35);color:var(--purple-light);padding:3px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;font-family:inherit;">Simular →</button>
                                    </div>
                                </div>
                            </div>
                        </div>`;
            })() : ''}

                    ${caixaReserva ? (() => {
                const s = calcularSaldoCaixa(caixaReserva.id);
                const meta = caixaReserva.metaReserva || 10000;
                const pctMeta = Math.min((s.saldo / meta) * 100, 100);
                const corMeta = pctMeta >= 100 ? 'var(--green)' : pctMeta >= 50 ? '#ffc107' : 'var(--red)';
                const uid_res = 'det-reserva-' + caixaReserva.id;
                return `
                        <div style="background:linear-gradient(135deg,rgba(16,185,129,0.06),rgba(16,185,129,0.02));border:1px solid rgba(16,185,129,0.25);border-left:3px solid var(--green);border-radius:10px;padding:14px 16px;">
                            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                                <div style="flex:1;min-width:0;cursor:pointer;" onclick="toggleCaixaDetalhe('${uid_res}')">
                                    <div style="font-size:14px;font-weight:700;color:var(--green);">🛡️ Fundo de Reserva</div>
                                    <div style="font-size:10px;color:var(--text-dim);">${pctMeta.toFixed(0)}% da meta · R$ ${s.saldo.toFixed(0)}</div>
                                </div>
                                <div style="text-align:right;cursor:pointer;flex-shrink:0;" onclick="toggleCaixaDetalhe('${uid_res}')">
                                    <div style="font-size:18px;font-weight:900;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${s.saldo.toFixed(0)}</div>
                                    <div style="font-size:10px;color:${corMeta};font-weight:700;">meta R$ ${meta.toLocaleString('pt-BR')}</div>
                                </div>
                                <div style="display:flex;gap:4px;flex-shrink:0;">
                                    <button onclick="aportarCaixaEspecial('reserva')" class="btn-success" style="padding:6px 10px;font-size:11px;" title="Aportar">+R$</button>
                                    <button onclick="saidaFundoReserva()" class="btn-danger" style="padding:6px 10px;font-size:11px;" title="Saída">-R$</button>
                                    <button onclick="abrirPainelCaixa(${caixaReserva.id})" style="padding:6px 10px;font-size:11px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);border-radius:6px;cursor:pointer;" title="Painel completo (entradas, saídas, ajuste)">📊</button>
                                    <button onclick="toggleCaixaDetalhe('${uid_res}')" style="padding:6px 8px;font-size:11px;background:none;border:1px solid var(--border);color:var(--text-muted);border-radius:6px;cursor:pointer;" id="btn-det-${uid_res}">▾</button>
                                </div>
                            </div>
                            <div style="margin-top:8px;height:5px;background:var(--bg-hover);border-radius:3px;overflow:hidden;">
                                <div style="height:100%;background:${corMeta};width:${pctMeta.toFixed(0)}%;border-radius:3px;transition:width 0.4s;"></div>
                            </div>
                            <div id="${uid_res}" style="display:none;margin-top:12px;border-top:1px solid rgba(16,185,129,0.2);padding-top:10px;">
                                <div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
                                    <button onclick="definirMetaReserva()" style="flex:1;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:7px;border-radius:8px;cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;">🎯 Definir meta</button>
                                    <button onclick="editarCaixaEspecial('reserva')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:7px 10px;border-radius:8px;cursor:pointer;font-size:11px;font-family:inherit;">✏️</button>
                                </div>
                                <div id="reserva-emprestimos-wrap"></div>
                                ${pctMeta < 100 ? `<div style="font-size:11px;color:var(--text-dim);margin-top:6px;">Faltam R$ ${(meta-s.saldo).toFixed(0)} para completar o fundo</div>` : '<div style="font-size:11px;color:var(--green);margin-top:6px;font-weight:600;">✅ Fundo completo!</div>'}
                            </div>
                        </div>`;
            })() : ''}

                </div>
            </div>`;
}
