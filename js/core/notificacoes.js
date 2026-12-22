// Avisos do sino

// ═══════════════════════════════════════════════════
// NOTIFICAÇÕES
// ═══════════════════════════════════════════════════
function toggleNotificacoes() {
    const panel = document.getElementById('notif-panel');
    if (panel.style.display === 'none') {
        gerarNotificacoes();
        panel.style.display = 'block';
    } else {
        panel.style.display = 'none';
    }
}
function gerarNotificacoes() {
    const produtos  = (_ler('produtos') || []);
    const estoque   = (_ler('estoque') || {});
    const vendas    = (_ler('vendas') || []);
    const metricas  = (_ler('metricas') || []);
    const compras   = (_ler('fin-compras') || []);
    const obrig     = (_ler('fin-obrigacoes') || []);
    const lojas     = (_ler('lojas') || []);
    const metas     = (_ler('metas-lojas') || {});
    const hoje      = new Date();
    const mesAtual  = hoje.toISOString().slice(0,7);
    const alertas   = [];

    // 1. Estoque crítico
    produtos.forEach(p => {
        const k = Object.keys(estoque).find(k => String(k) === String(p.id));
        const qtd = k ? estoque[k].quantidade : 0;
        if (qtd <= 2) alertas.push({ tipo:'danger', icon:'📦', msg:`<strong>${p.nome}</strong> com ${qtd} unidade(s) em estoque — repor urgente!`, acao: "document.querySelector('[data-tab=estoque]').click()" });
    });

    // 2. Contas a pagar vencendo
    const amanha = new Date(); amanha.setDate(amanha.getDate() + 3);
    obrig.filter(o => o.tipo === 'pagar' && (o.pago||0) < o.valor).forEach(o => {
        const venc = new Date(o.vencimento);
        const diff = Math.ceil((venc - hoje) / (1000*60*60*24));
        if (diff < 0) alertas.push({ tipo:'danger', icon:'💳', msg:`<strong>${o.descricao}</strong> venceu há ${Math.abs(diff)} dia(s) — R$ ${o.valor.toFixed(2)}`, acao: "document.querySelector('[data-tab=financeiro]').click()" });
        else if (diff <= 3) alertas.push({ tipo:'warning', icon:'⏰', msg:`<strong>${o.descricao}</strong> vence em ${diff} dia(s) — R$ ${o.valor.toFixed(2)}`, acao: "document.querySelector('[data-tab=financeiro]').click()" });
    });

    // 3. Capital disponível pra compra planejada
    compras.filter(c => c.status !== 'concluida').forEach(c => {
        const saldo = calcularSaldoCaixa(c.caixaId).saldoDisponivel;
        if (saldo >= c.valorTotal) alertas.push({ tipo:'success', icon:'🛒', msg:`Capital disponível pra comprar <strong>${c.produtoNome}</strong> — R$ ${c.valorTotal.toFixed(2)}!`, acao: "document.querySelector('[data-tab=financeiro]').click()" });
    });

    // 4. CPL acima do ideal
    const metF = metricas.filter(m => m.data?.startsWith(mesAtual));
    const trafTotal = metF.reduce((s,m) => s+(m.trafego||0), 0);
    const leadsTotal = metF.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const cplMes = leadsTotal > 0 ? trafTotal / leadsTotal : 0;
    if (cplMes > 5) alertas.push({ tipo:'warning', icon:'📢', msg:`CPL este mês em <strong>R$ ${cplMes.toFixed(2)}</strong> — acima do ideal (≤R$5). Revise os criativos.`, acao: "document.querySelector('[data-tab=metricas]').click()" });

    // 5. Meta do mês em risco
    lojas.forEach(loja => {
        const meta = metas[loja.id];
        if (!meta?.unidades) return;
        const diasMes = new Date(hoje.getFullYear(), hoje.getMonth()+1, 0).getDate();
        const diaAtual = hoje.getDate();
        const progressoEsperado = (diaAtual / diasMes) * 100;
        const vendasMes = vendas.filter(v => v.data?.startsWith(mesAtual));
        const vendidas = vendasMes.reduce((s,v) => s+(v.quantidade||0), 0);
        const pct = (vendidas / meta.unidades) * 100;
        if (pct < progressoEsperado * 0.6) alertas.push({ tipo:'warning', icon:'🎯', msg:`Meta de <strong>${loja.nome}</strong> em risco — ${vendidas}/${meta.unidades} un (${pct.toFixed(0)}%)`, acao: "document.querySelector('[data-tab=lojas-gestao]').click()" });
    });

    // 6. Sem métricas hoje
    const hoje_str = _hojeLocal(hoje);
    if (!metricas.find(m => m.data === hoje_str)) alertas.push({ tipo:'info', icon:'📊', msg:'Nenhuma métrica registrada hoje. Clique para registrar.', acao: "abrirMetricaRapida()" });

    // 8. Tarefas vencendo hoje ou atrasadas
    try {
        const tarefas = _ler('tarefas') || [];
        const tarefasHoje = tarefas.filter(function(t){ return t.prazo && t.status!=='concluida' && t.prazo <= hoje_str; });
        if (tarefasHoje.length) {
            const atrasadas = tarefasHoje.filter(function(t){ return t.prazo < hoje_str; });
            if (atrasadas.length) alertas.push({ tipo:'danger', icon:'✅', msg:'<strong>' + atrasadas.length + ' tarefa(s) atrasada(s)</strong> — revise agora!', acao:"document.querySelector('[data-tab=tarefas]').click()" });
            const deHoje = tarefasHoje.filter(function(t){ return t.prazo === hoje_str; });
            if (deHoje.length) alertas.push({ tipo:'warning', icon:'✅', msg:'<strong>' + deHoje.length + ' tarefa(s)</strong> para concluir hoje', acao:"document.querySelector('[data-tab=tarefas]').click()" });
        }
    } catch(e) {}

    // 9. Parcelas de cartão vencendo esta semana
    try {
        const mesAtualCC = hoje.toISOString().slice(0,7);
        const parcelas   = _ler('fin-parcelas') || [];
        const cartoes    = _ler('fin-cartoes')  || [];
        const caixasCC   = _ler('fin-caixas')   || [];
        cartoes.forEach(function(ct) {
            if (!ct.diaVencimento) return;
            var vencDia  = new Date(hoje.getFullYear(), hoje.getMonth(), ct.diaVencimento);
            var diffVenc = Math.ceil((vencDia - hoje) / 86400000);
            var parcsAbertas = parcelas.filter(function(p){ return p.cartaoId===ct.id && p.mesParcela===mesAtualCC && !p.paga; });
            var totalFatura  = parcsAbertas.reduce(function(s,p){ return s+(p.valor||0); }, 0);
            if (totalFatura > 0) {
                if (diffVenc < 0) alertas.push({ tipo:'danger', icon:'💳', msg:'<strong>' + ct.nome + '</strong> — fatura vencida! R$ ' + totalFatura.toFixed(0) + ' em aberto', acao:"document.querySelector('[data-fin-sub=sub-fin-cartoes]')?.click()||document.querySelector('[data-tab=financeiro]').click()" });
                else if (diffVenc <= 5) alertas.push({ tipo:'warning', icon:'💳', msg:'<strong>' + ct.nome + '</strong> vence em ' + diffVenc + 'd — R$ ' + totalFatura.toFixed(0) + ' pendente', acao:"document.querySelector('[data-tab=financeiro]').click()" });
            }
        });
    } catch(e) {}

    // 10. Metas mensais de caixa
    try {
        var caixasAll = _ler('fin-caixas') || [];
        caixasAll.forEach(function(cx) {
            if (!cx.metaMensal || cx.metaMensal <= 0) return;
            var sc = calcularSaldoCaixa(cx.id);
            var pct = sc.faturamento / cx.metaMensal * 100;
            var diasMes = new Date(hoje.getFullYear(), hoje.getMonth()+1, 0).getDate();
            var progressoEsperado = (hoje.getDate() / diasMes) * 100;
            if (pct < progressoEsperado * 0.6) {
                alertas.push({ tipo:'warning', icon:'🎯', msg:'Meta de <strong>' + cx.nome + '</strong> em risco — ' + pct.toFixed(0) + '% atingido (esperado ' + progressoEsperado.toFixed(0) + '%)', acao:"document.querySelector('[data-tab=financeiro]').click()" });
            }
        });
    } catch(e) {}

    // 11. Entregas de fornecedores
    try {
        var fornComps = _ler('forn-compras') || [];
        var forns     = _ler('fornecedores') || [];
        fornComps.filter(function(c){ return c.prazoEntrega && c.prazoEntrega >= hoje_str; }).forEach(function(c){
            var diff = Math.ceil((new Date(c.prazoEntrega) - hoje) / 86400000);
            if (diff <= 2) {
                var forn = forns.find(function(f){ return f.id===c.fornecedorId; });
                alertas.push({ tipo:'info', icon:'🚚', msg:'Entrega de <strong>' + (forn?forn.nome:'fornecedor') + '</strong> em ' + diff + ' dia(s) — ' + (c.descricao||''), acao:"document.querySelector('[data-tab=fornecedores]').click()" });
            }
        });
    } catch(e) {}

    // 7. Saúde do Fundo de Reserva
    try {
        const { caixaReserva } = garantirCaixasEspeciais();
        if (caixaReserva) {
            const sRes = calcularSaldoCaixa(caixaReserva.id);
            const meta = caixaReserva.metaReserva || 10000;
            // Empréstimos pendentes
            const debitos = (_ler('fin-debitos-reserva') || []);
            const pendentes = debitos.filter(d=>!d.quitado);
            if (pendentes.length > 0) {
                const total = pendentes.reduce((s,d)=>s+(d.valor-d.valorPago),0);
                alertas.push({ tipo:'warning', icon:'💳', msg:`<strong>${pendentes.length} empréstimo(s)</strong> pendente(s) com o Fundo de Reserva — R$ ${total.toFixed(2)} a devolver`, acao:"document.querySelector('[data-tab=financeiro]').click()" });
            }
        }
    } catch(e) {}

    // Renderizar
    const badge = document.getElementById('notif-badge');
    const lista  = document.getElementById('notif-lista');
    if (badge) badge.style.display = alertas.length > 0 ? 'block' : 'none';
    if (!lista) return;
    if (!alertas.length) { lista.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-dim);font-size:12px;">✅ Tudo certo! Sem alertas no momento.</div>'; return; }
    const cores = { danger:'var(--red)', warning:'var(--yellow)', success:'var(--green-light)', info:'var(--blue)' };
    lista.innerHTML = alertas.map(a => `
                <div onclick="${a.acao};document.getElementById('notif-panel').style.display='none'" style="display:flex;align-items:start;gap:10px;padding:10px;background:var(--bg-surface);border:1px solid ${cores[a.tipo]}20;border-left:3px solid ${cores[a.tipo]};border-radius:8px;margin-bottom:6px;cursor:pointer;transition:background 0.15s;" onmouseover="this.style.background='var(--bg-hover)'" onmouseout="this.style.background='var(--bg-surface)'">
                    <span style="font-size:18px;flex-shrink:0;">${a.icon}</span>
                    <span style="font-size:12px;color:var(--text-main);line-height:1.5;">${a.msg}</span>
                </div>`).join('');
}
// Fechar painel de notificações ao clicar fora
document.addEventListener('click', e => {
    const panel = document.getElementById('notif-panel');
    const btn   = document.getElementById('btn-notif');
    if (panel && !panel.contains(e.target) && btn && !btn.contains(e.target)) {
        panel.style.display = 'none';
    }
});
