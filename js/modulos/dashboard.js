// Painel principal

function renderDashboard() {
    // ═══════════════════════════════════════════════════════
    // NOVO DASHBOARD — Etapa A (visual com dados reais onde possível)
    // ═══════════════════════════════════════════════════════
    const vendas     = _ler('vendas')      || [];
    const produtos   = _ler('produtos')    || [];
    const lojas      = _ler('lojas')       || [];
    const metas      = _ler('metas-lojas') || {};
    const caixas     = _ler('fin-caixas')  || [];
    const estoqueMap = _ler('estoque')     || {};
    const obrigacoes = _ler('fin-obrigacoes') || [];

    // ─── Helpers ───
    const fmtBR = (n, casas=2) => 'R$ ' + (Number(n)||0).toLocaleString('pt-BR', {minimumFractionDigits:casas, maximumFractionDigits:casas});
    const fmtBRk = (n) => {
        const v = Number(n)||0;
        if (Math.abs(v) >= 1000) return 'R$ ' + (v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1}) + 'k';
        return 'R$ ' + v.toLocaleString('pt-BR',{maximumFractionDigits:0});
    };

    // ═══════════════════════════════════════════════
    // 1) HERO — PATRIMÔNIO LÍQUIDO (real)
    // ═══════════════════════════════════════════════
    let totalCaixa = 0;
    caixas.forEach(c => {
        const s = (typeof calcularSaldoCaixa === 'function') ? calcularSaldoCaixa(c.id) : { saldo: 0, lucroTotal: 0 };
        const titular = c.titular || 'solo';
        const receberDoCaixa = obrigacoes
            .filter(o => o.caixaId == c.id && o.tipo === 'receber' && o.status !== 'quitado')
            .reduce((acc, o) => acc + Math.max((parseFloat(o.valor)||0) - (parseFloat(o.pago)||0), 0), 0);

        let meuVal = 0;
        if (titular === 'socio_lucro') {
            const minhaParteLucro = Math.min(s.lucroTotal || 0, Math.max(s.saldo || 0, 0));
            meuVal = minhaParteLucro + receberDoCaixa;
        } else if (titular === 'compartilhado') {
            const meuPct = (c.meuPct != null ? c.meuPct : 100) / 100;
            meuVal = (s.saldo + receberDoCaixa) * meuPct;
        } else {
            meuVal = s.saldo + receberDoCaixa;
        }
        totalCaixa += meuVal;
    });

    let totalEstoque = 0;
    produtos.forEach(p => {
        const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
        const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
        if (qtd <= 0) return;
        const custoBase = parseFloat(p.precoCusto || p.custoDireto) || 0;
        const custosAdic = Object.values(p.custos||{}).reduce((s,v)=>s+(parseFloat(v)||0),0);
        const comissao = parseFloat(p.comissao) || 0;
        const custo = custoBase + custosAdic + comissao;
        const venda = parseFloat(p.precoVenda) || 0;
        const lucro = venda - custo;
        const soc = p.sociedade || 'solo';

        let meuEstPct, meuLucPct;
        if (soc === 'solo')             { meuEstPct = 1.0; meuLucPct = 1.0; }
        else if (soc === 'meio_a_meio') { meuEstPct = 0.5; meuLucPct = 0.5; }
        else if (soc === 'socio_lucro') { meuEstPct = 0.0; meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
        else if (soc === 'personalizado'){ meuEstPct = ((p.meuEstoquePct ?? 100) / 100); meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
        else                            { meuEstPct = ((p.meuEstoquePct ?? 100) / 100); meuLucPct = ((p.meuLucroPct ?? 100) / 100); }

        const meuValor = (custo * meuEstPct) + (lucro * meuLucPct);
        totalEstoque += qtd * meuValor;
    });

    const patrimonioLiq = totalCaixa + totalEstoque;

    const setText = (id, txt) => { const e = document.getElementById(id); if (e) e.textContent = txt; };
    const setHTML = (id, html) => { const e = document.getElementById(id); if (e) e.innerHTML = html; };

    const elPatNum = document.getElementById('dx-pat-num');
    if (elPatNum) elPatNum.innerHTML = `<span class="cur">R$</span>${patrimonioLiq.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})}`;

    // ─── Entradas/Saídas do mês ───
    const movs = _ler('fin-movs') || [];
    const hoje = new Date();
    const inicioMes = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    let totalEntradas = 0, totalSaidasCusto = 0, totalSaidasInvest = 0;
    movs.forEach(m => {
        const d = new Date(m.data);
        if (d < inicioMes) return;
        const v = parseFloat(m.valor) || 0;
        if (m.tipo === 'entrada') totalEntradas += v;
        else if (m.tipo === 'saida') {
            const ts = m.tipoSaida || 'custo';
            if (ts === 'investimento') totalSaidasInvest += v;
            else                       totalSaidasCusto  += v;
        }
    });
    // totalSaidas legado = só os custos (não conta investimento como despesa)
    const totalSaidas = totalSaidasCusto;
    setText('dx-entradas', fmtBR(totalEntradas, 2));
    setText('dx-saidas',   fmtBR(totalSaidas, 2));
    // Card específico de investimento se existir
    const elInvest = document.getElementById('dx-invest-merc');
    if (elInvest) elInvest.textContent = 'R$ ' + totalSaidasInvest.toLocaleString('pt-BR',{maximumFractionDigits:0});

    // Delta do mês (vs anterior) — placeholder até Etapa B
    const elDelta = document.getElementById('dx-pat-delta');
    if (elDelta) elDelta.innerHTML = `<span class="arrow">▲</span><span>Visual em desenvolvimento</span>`;

    // ─── Chart hero (curva ascendente decorativa por enquanto) ───
    const areaPath = "M0,120 C 40,115 80,108 120,100 S 200,90 240,75 S 320,65 360,55 S 440,35 480,28 S 560,20 600,18 L 600,160 L 0,160 Z";
    const linePath = "M0,120 C 40,115 80,108 120,100 S 200,90 240,75 S 320,65 360,55 S 440,35 480,28 S 560,20 600,18";
    const aPath = document.getElementById('dx-pat-area'); if (aPath) aPath.setAttribute('d', areaPath);
    const lPath = document.getElementById('dx-pat-line'); if (lPath) lPath.setAttribute('d', linePath);
    const dPath = document.getElementById('dx-pat-dot');  if (dPath) { dPath.setAttribute('cx', 600); dPath.setAttribute('cy', 18); }

    // ═══════════════════════════════════════════════
    // BLOCO COMPARTILHADO — usado em Score, KPIs e Previsão de Saldo
    // (Calcular cedo pra evitar erros de "before initialization")
    // ═══════════════════════════════════════════════
    const inicio30 = new Date(); inicio30.setDate(inicio30.getDate() - 30);
    const hoje30   = new Date();
    let entradas30 = 0, saidas30 = 0;
    movs.forEach(m => {
        const d = new Date(m.data);
        if (d < inicio30 || d > hoje30) return;
        const v = parseFloat(m.valor) || 0;
        if (m.tipo === 'entrada') entradas30 += v;
        else if (m.tipo === 'saida') saidas30 += v;
    });
    const taxaDiariaLiq = (entradas30 - saidas30) / 30;
    const saldoAtualTotal = caixas.reduce((s, c) => {
        const sc = (typeof calcularSaldoCaixa === 'function') ? calcularSaldoCaixa(c.id) : { saldo: 0 };
        return s + (sc.saldo || 0);
    }, 0);
    const saldoProjetado30d = saldoAtualTotal + (taxaDiariaLiq * 30);

    // ═══════════════════════════════════════════════
    // 3) KPI ROW — Receita / Lucro / CPL (DADOS REAIS)
    // ═══════════════════════════════════════════════
    const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    const nomeMes = meses[hoje.getMonth()];
    setText('dx-receita-mes', nomeMes);
    setText('dx-lucro-mes', nomeMes);

    // Mês atual e anterior
    const mesAtualStr = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
    const mesAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    const mesAntStr = `${mesAnt.getFullYear()}-${String(mesAnt.getMonth()+1).padStart(2,'0')}`;

    // Receita = faturamento total das vendas (preço final × qtd)
    // Lucro = lucroTotal das vendas (já calculado considerando sociedade)
    let receitaMes = 0, lucroMes = 0, receitaMesAnt = 0, lucroMesAnt = 0;
    vendas.forEach(v => {
        const d = v.data || '';
        const valVenda = (parseFloat(v.precoFinal) || 0) * (parseFloat(v.quantidade) || 1);
        const valLucro = parseFloat(v.lucroTotal) || 0;
        if (d.startsWith(mesAtualStr)) {
            receitaMes += valVenda;
            lucroMes   += valLucro;
        } else if (d.startsWith(mesAntStr)) {
            receitaMesAnt += valVenda;
            lucroMesAnt   += valLucro;
        }
    });
    const margemMes = receitaMes > 0 ? (lucroMes / receitaMes * 100) : 0;
    const deltaReceita = receitaMesAnt > 0 ? ((receitaMes - receitaMesAnt) / receitaMesAnt * 100) : 0;
    const deltaLucro   = lucroMesAnt > 0 ? ((lucroMes   - lucroMesAnt)   / lucroMesAnt   * 100) : 0;

    setHTML('dx-receita-n', `<span class="cur">R$</span>${receitaMes.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);
    setHTML('dx-lucro-n',   `<span class="cur">R$</span>${lucroMes.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);

    const chipReceita = document.getElementById('dx-receita-chip');
    if (chipReceita) {
        if (receitaMesAnt === 0) {
            chipReceita.className = 'dx-chip';
            chipReceita.textContent = '—';
        } else {
            chipReceita.className = 'dx-chip ' + (deltaReceita >= 0 ? 'up' : 'down');
            chipReceita.textContent = (deltaReceita >= 0 ? '▲' : '▼') + ' ' + Math.abs(deltaReceita).toFixed(1) + '%';
        }
    }
    const chipLucro = document.getElementById('dx-lucro-chip');
    if (chipLucro) {
        if (lucroMesAnt === 0) {
            chipLucro.className = 'dx-chip';
            chipLucro.textContent = '—';
        } else {
            chipLucro.className = 'dx-chip ' + (deltaLucro >= 0 ? 'up' : 'down');
            chipLucro.textContent = (deltaLucro >= 0 ? '▲' : '▼') + ' ' + Math.abs(deltaLucro).toFixed(1) + '%';
        }
    }

    const dReceita = document.getElementById('dx-receita-d');
    if (dReceita) {
        if (receitaMesAnt > 0) {
            dReceita.className = 'd ' + (deltaReceita >= 0 ? 'up' : 'down');
            dReceita.textContent = `vs ${fmtBRk(receitaMesAnt)} em ${meses[mesAnt.getMonth()]}`;
        } else {
            dReceita.className = 'd';
            dReceita.style.color = '#7a7a96';
            dReceita.textContent = 'sem dados do mês anterior';
        }
    }
    const dLucro = document.getElementById('dx-lucro-d');
    if (dLucro) {
        dLucro.className = 'd ' + (deltaLucro >= 0 ? 'up' : 'down');
        dLucro.textContent = `Margem: ${margemMes.toFixed(1)}%`;
    }

    // CPL Médio dos últimos 14 dias (via métricas)
    // ═══════════════════════════════════════════════
    // Card de CHECKLISTS no dashboard
    // ═══════════════════════════════════════════════
    _dashRenderChecklists();

    // ═══════════════════════════════════════════════
    // ═══════════════════════════════════════════════
    // 2) SCORE FINANCEIRO — calculado a partir de 5 fatores
    // ═══════════════════════════════════════════════
    // Fórmula: cada fator vale 0-20 pontos (total 100)
    //   F1: Margem do mês (≥30% = 20pts, escala linear)
    //   F2: Saldo positivo dos caixas (sem caixa negativo = 20pts)
    //   F3: Crescimento da receita mês a mês (≥10% = 20pts)
    //   F4: Pontualidade — obrigações vencidas penalizam
    //   F5: Liquidez — caixa cobre próx. 30d de saídas (≥1.0 = 20pts)

    // F1: Margem
    const f1 = Math.max(0, Math.min(20, (margemMes / 30) * 20));

    // F2: Saldos
    let caixasOK = 0;
    caixas.forEach(c => {
        const s = (typeof calcularSaldoCaixa === 'function') ? calcularSaldoCaixa(c.id) : { saldo: 0 };
        if ((s.saldo || 0) >= 0) caixasOK++;
    });
    const f2 = caixas.length > 0 ? (caixasOK / caixas.length) * 20 : 10;

    // F3: Crescimento
    const f3 = Math.max(0, Math.min(20, ((deltaReceita || 0) / 10) * 20));

    // F4: Pontualidade
    const obrigVencidas = obrigacoes.filter(o => {
        if (o.status === 'quitado' || o.tipo !== 'pagar') return false;
        if (!o.vencimento) return false;
        return new Date(o.vencimento) < hoje;
    }).length;
    const f4 = Math.max(0, 20 - obrigVencidas * 5);

    // F5: Liquidez (saldo total / saídas projetadas 30d)
    const saidasProjetadas = Math.abs(taxaDiariaLiq < 0 ? taxaDiariaLiq * 30 : saidas30);
    const liquidez = saidasProjetadas > 0 ? (saldoAtualTotal / saidasProjetadas) : 2;
    const f5 = Math.max(0, Math.min(20, liquidez * 20));

    const scoreCalc = Math.round(f1 + f2 + f3 + f4 + f5);
    let scoreStatus, scoreColor;
    if      (scoreCalc >= 80) { scoreStatus = 'Muito bom';   scoreColor = '#10b981'; }
    else if (scoreCalc >= 60) { scoreStatus = 'Bom';         scoreColor = '#14b8a6'; }
    else if (scoreCalc >= 40) { scoreStatus = 'Atenção';     scoreColor = '#f59e0b'; }
    else                      { scoreStatus = 'Crítico';     scoreColor = '#f43f5e'; }

    setText('dx-score-n', String(scoreCalc));
    const elScoreStatus = document.getElementById('dx-score-status');
    if (elScoreStatus) {
        elScoreStatus.textContent = scoreStatus;
        elScoreStatus.style.color = scoreColor;
    }
    // Anel: 439.8 = circunferência total (2π × 70). offset = total × (1 - score/100)
    const scoreProg = document.getElementById('dx-score-prog');
    if (scoreProg) {
        const totalC = 2 * Math.PI * 70;
        scoreProg.setAttribute('stroke-dasharray', totalC.toFixed(1));
        scoreProg.setAttribute('stroke-dashoffset', (totalC * (1 - scoreCalc/100)).toFixed(1));
    }
    // Evolução: comparar com mês anterior (margem anterior + delta receita)
    const margemAnt = receitaMesAnt > 0 ? (lucroMesAnt / receitaMesAnt * 100) : 0;
    const evolBase = Math.max(0, Math.min(20, (margemAnt / 30) * 20)) + (deltaReceita >= 0 ? 10 : 0);
    const evolPct = scoreCalc > 0 && evolBase > 0 ? ((scoreCalc - evolBase) / evolBase * 100) : 0;
    const elScoreEvol = document.getElementById('dx-score-evol-v');
    if (elScoreEvol) {
        elScoreEvol.textContent = (evolPct >= 0 ? '▲ ' : '▼ ') + Math.abs(evolPct).toFixed(1) + '%';
        elScoreEvol.style.color = evolPct >= 0 ? '#10b981' : '#f43f5e';
    }
    // Sparkline (não temos histórico de score — gerar curva visualmente baseada no score)
    const elSpark = document.getElementById('dx-score-spark');
    if (elSpark) {
        // Curva subindo gradualmente até score atual
        const sParts = [];
        for (let i = 0; i < 11; i++) {
            const x = i * 20;
            const y = 28 - ((scoreCalc/100) * (i/10) * 24);
            sParts.push(`${x},${y.toFixed(1)}`);
        }
        elSpark.setAttribute('d', 'M' + sParts.join(' L '));
    }

    // 4) DONUT — Composição do estoque (DADOS REAIS)
    // ═══════════════════════════════════════════════
    const _coresDonut = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#f43f5e', '#6366f1'];
    const _gradDonut  = ['url(#dxPurpleGrad)', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#f43f5e', '#6366f1'];

    const itensDonut = [];
    produtos.forEach(p => {
        const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
        const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
        if (qtd <= 0) return;
        const custoBase = parseFloat(p.precoCusto || p.custoDireto) || 0;
        const custosAdic = Object.values(p.custos||{}).reduce((s,v)=>s+(parseFloat(v)||0),0);
        const comissao = parseFloat(p.comissao) || 0;
        const custo = custoBase + custosAdic + comissao;
        const venda = parseFloat(p.precoVenda) || 0;
        const lucro = venda - custo;
        const soc = p.sociedade || 'solo';
        let meuEstPct, meuLucPct;
        if (soc === 'solo')             { meuEstPct = 1.0; meuLucPct = 1.0; }
        else if (soc === 'meio_a_meio') { meuEstPct = 0.5; meuLucPct = 0.5; }
        else if (soc === 'socio_lucro') { meuEstPct = 0.0; meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
        else                            { meuEstPct = ((p.meuEstoquePct ?? 100) / 100); meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
        const meuValor = qtd * ((custo * meuEstPct) + (lucro * meuLucPct));
        if (meuValor > 0.01) itensDonut.push({ nome: p.nome, valor: meuValor });
    });
    itensDonut.sort((a,b) => b.valor - a.valor);

    // Agrupar: top 3 + "Outros"
    const totalDonut = itensDonut.reduce((s,i) => s+i.valor, 0);
    const top3 = itensDonut.slice(0, 3);
    const restoVal = itensDonut.slice(3).reduce((s,i)=>s+i.valor, 0);
    const segs = top3.map((i, idx) => ({ nome: i.nome, valor: i.valor, cor: _coresDonut[idx], grad: _gradDonut[idx] }));
    if (restoVal > 0) segs.push({ nome: 'Outros', valor: restoVal, cor: _coresDonut[3], grad: _gradDonut[3] });

    // Gerar paths do donut (circunferência = 2πr = ~301.6 quando r=48)
    const r = 48, C = 2 * Math.PI * r;
    let offsetAcc = 0;
    const segsHTML = segs.map(s => {
        const pct = totalDonut > 0 ? (s.valor / totalDonut) : 0;
        const dashLen = pct * C;
        const restoDash = C - dashLen;
        const html = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${s.grad}" stroke-width="20" stroke-dasharray="${dashLen.toFixed(2)} ${restoDash.toFixed(2)}" stroke-dashoffset="${(-offsetAcc).toFixed(2)}" transform="rotate(-90 70 70)"/>`;
        offsetAcc += dashLen;
        return html;
    }).join('');
    setHTML('dx-donut-segs', segsHTML);

    // Total centro
    if (totalDonut >= 1000) {
        setHTML('dx-donut-total', `<span class="cur">R$</span>${(totalDonut/1000).toFixed(0)}k`);
    } else {
        setHTML('dx-donut-total', `<span class="cur">R$</span>${totalDonut.toFixed(0)}`);
    }

    // Legenda
    const legHTML = segs.map(s => {
        const pct = totalDonut > 0 ? (s.valor / totalDonut * 100).toFixed(0) : 0;
        return `<div class="dx-legend-item"><span class="left"><span class="dot" style="background:${s.cor};"></span>${s.nome}</span><span class="pct">${pct}%</span></div>`;
    }).join('');
    setHTML('dx-donut-legend', legHTML || `<div style="font-size:11px;color:#7a7a96;">Sem produtos em estoque</div>`);

    // ═══════════════════════════════════════════════
    // 5) PREVISÃO DE SALDO — DADOS REAIS
    // ═══════════════════════════════════════════════
    // Usa as variáveis já calculadas no bloco compartilhado:
    //   inicio30, hoje30, entradas30, saidas30, taxaDiariaLiq, saldoAtualTotal, saldoProjetado30d

    // Mostrar valor projetado
    const elPrevBig = document.getElementById('dx-saldo-prev');
    if (elPrevBig) {
        elPrevBig.className = 'big' + (saldoProjetado30d < 0 ? ' neg' : '');
        elPrevBig.innerHTML = `<span class="cur">R$</span>${saldoProjetado30d.toLocaleString('pt-BR', {minimumFractionDigits:2, maximumFractionDigits:2})}`;
    }
    const dirText = taxaDiariaLiq >= 0 ? 'em 30 dias (ritmo atual)' : 'em 30 dias (queda ' + fmtBR(Math.abs(taxaDiariaLiq), 0) + '/dia)';
    setText('dx-saldo-prev-sub', dirText);

    // Chart: 14 dias reais + 16 dias projeção tracejada
    // Vamos calcular o saldo diário acumulado dos últimos 14 dias
    const saldosDiarios = [];
    for (let i = 13; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
        // Reconstrução simplificada: pegar saldo atual e voltar pelos movs
        saldosDiarios.push({ data: new Date(d), saldo: saldoAtualTotal });
    }
    // Calcular saldo de cada dia subtraindo movs futuros (do dia i até hoje)
    for (let i = 0; i < 14; i++) {
        const corte = saldosDiarios[i].data;
        let movsPosteriores = 0;
        movs.forEach(m => {
            const d = new Date(m.data);
            if (d <= corte) return;
            const v = parseFloat(m.valor) || 0;
            if (m.tipo === 'entrada') movsPosteriores += v;
            else if (m.tipo === 'saida') movsPosteriores -= v;
        });
        saldosDiarios[i].saldo = saldoAtualTotal - movsPosteriores;
    }

    // Determinar min/max para escalar o chart (0 = topo, 80 = base, invertido)
    const valores = saldosDiarios.map(s => s.saldo).concat([0, saldoProjetado30d]);
    const minV = Math.min(...valores);
    const maxV = Math.max(...valores);
    const range = maxV - minV || 1;
    const scaleY = v => 75 - ((v - minV) / range) * 70;  // 5px topo, 75px base (linha do 0 no meio)

    // Path da linha real (14 pontos em x:0 a 140, espaçados 10px)
    const realPoints = saldosDiarios.map((s, i) => `${i*10},${scaleY(s.saldo).toFixed(1)}`).join(' L ');
    const realStartY = scaleY(saldosDiarios[0].saldo).toFixed(1);
    const realPath  = `M${realPoints}`;
    const areaPathSaldo = `M0,${realStartY} L ${saldosDiarios.slice(1).map((s,i)=>`${(i+1)*10},${scaleY(s.saldo).toFixed(1)}`).join(' L ')} L 130,80 L 0,80 Z`;
    const prevEndY = scaleY(saldoProjetado30d).toFixed(1);
    const prevStartX = 130;
    const lastRealY = scaleY(saldosDiarios[13].saldo).toFixed(1);
    const prevPath = `M ${prevStartX},${lastRealY} C 170,${((Number(lastRealY)+Number(prevEndY))/2).toFixed(1)} 200,${prevEndY} 240,${prevEndY}`;

    const elSA = document.getElementById('dx-saldo-area');     if (elSA) elSA.setAttribute('d', areaPathSaldo);
    const elSR = document.getElementById('dx-saldo-line-real');if (elSR) elSR.setAttribute('d', realPath);
    const elSP = document.getElementById('dx-saldo-line-prev');if (elSP) elSP.setAttribute('d', prevPath);

    // Alerta: ficará negativo?
    const alertEl = document.getElementById('dx-saldo-alert');
    const alertTxt = document.getElementById('dx-saldo-alert-txt');
    if (alertEl && alertTxt) {
        if (saldoProjetado30d < 0 && taxaDiariaLiq < 0) {
            // Dias até zerar
            const diasZero = Math.ceil(saldoAtualTotal / Math.abs(taxaDiariaLiq));
            alertEl.style.display = 'flex';
            alertEl.className = 'dx-forecast-alert';
            alertTxt.innerHTML = `Você ficará <b>negativo em ${diasZero} dias</b> se mantiver o ritmo atual de gastos.`;
        } else if (taxaDiariaLiq < 0 && saldoProjetado30d > 0) {
            alertEl.style.display = 'flex';
            alertEl.className = 'dx-forecast-alert';
            alertTxt.innerHTML = `Saídas excedem entradas em <b>${fmtBR(Math.abs(taxaDiariaLiq), 0)}/dia</b>. Monitore o saldo.`;
        } else if (taxaDiariaLiq > 0) {
            alertEl.style.display = 'flex';
            alertEl.className = 'dx-forecast-alert ok';
            alertTxt.innerHTML = `Saldo crescendo <b>${fmtBR(taxaDiariaLiq, 0)}/dia</b> em média.`;
        } else {
            alertEl.style.display = 'none';
        }
    }

    // ═══════════════════════════════════════════════
    // 6) FLUXO DE CAIXA — barras com dados REAIS (semanais do mês)
    // ═══════════════════════════════════════════════
    const barChart = document.getElementById('dx-bar-chart');
    if (barChart) {
        // 4 semanas do mês atual
        const semanas = [
            { i: 1, entradas: 0, saidas: 0 },
            { i: 2, entradas: 0, saidas: 0 },
            { i: 3, entradas: 0, saidas: 0 },
            { i: 4, entradas: 0, saidas: 0 }
        ];
        movs.forEach(m => {
            const d = new Date(m.data);
            if (d < inicioMes) return;
            if (d.getMonth() !== hoje.getMonth() || d.getFullYear() !== hoje.getFullYear()) return;
            const diaDoMes = d.getDate();
            const idx = Math.min(3, Math.floor((diaDoMes - 1) / 7));
            const v = parseFloat(m.valor) || 0;
            if (m.tipo === 'entrada') semanas[idx].entradas += v;
            else if (m.tipo === 'saida') semanas[idx].saidas += v;
        });
        // Escala (% do maior valor de qualquer barra)
        const maxBar = Math.max(...semanas.flatMap(s => [s.entradas, s.saidas]), 1);
        barChart.innerHTML = semanas.map(s => {
            const hE = (s.entradas / maxBar * 90).toFixed(1);
            const hS = (s.saidas   / maxBar * 90).toFixed(1);
            return `<div class="dx-bar-group" title="Semana ${s.i}: entradas ${fmtBR(s.entradas,0)}, saídas ${fmtBR(s.saidas,0)}"><div class="dx-bar-stack"><div class="dx-bar-blue" style="height:${hE}%;"></div><div class="dx-bar-pink" style="height:${hS}%;"></div></div></div>`;
        }).join('');
    }

    // ═══════════════════════════════════════════════
    // 7) PREVISÃO COM PRÓXIMAS COMPRAS — DADOS REAIS
    // ═══════════════════════════════════════════════
    const comprasProgr = (_ler('fin-compras') || []).filter(c => c.status !== 'concluida' && c.status !== 'cancelada');

    let totalInvestimento = 0;     // o que sai do caixa
    let totalPatrimAdd    = 0;     // o que entra no patrimônio (custo bancado + lucro projetado)
    const itensPrev = [];

    comprasProgr.forEach(c => {
        const itens = c.itens || [];
        const sociedade = c.sociedade || 'solo';
        const socioPct  = parseFloat(c.socioPct) || 0;

        // Determinar minha % no estoque e no lucro a partir da sociedade da compra
        let meuEstPct, meuLucPct;
        if (sociedade === 'solo') {
            meuEstPct = 1.0; meuLucPct = 1.0;
        } else {
            // "socio" = sócio entra com X% — significa que o sócio banca X% do estoque
            // e fica com X% do lucro. Eu fico com (100-X)% de cada.
            const meuParte = (100 - socioPct) / 100;
            meuEstPct = meuParte;
            meuLucPct = meuParte;
        }

        let custoTotalCompra = 0;
        let lucroProjetadoCompra = 0;
        let qtdTotal = 0;
        itens.forEach(it => {
            const qtd = parseFloat(it.qtd) || 0;
            const cu  = parseFloat(it.custoUnit) || 0;
            const vu  = parseFloat(it.vendaUnit) || 0;
            custoTotalCompra    += qtd * cu;
            lucroProjetadoCompra += qtd * Math.max(0, vu - cu);
            qtdTotal += qtd;
        });

        // Meu investimento = o que SAI do meu caixa (= o que eu banco do estoque)
        const meuInvestimento = custoTotalCompra * meuEstPct;
        // Meu patrimônio adicionado = custo que eu banquei (vira estoque) + lucro projetado que vai me caber
        const meuPatrimAdd = (custoTotalCompra * meuEstPct) + (lucroProjetadoCompra * meuLucPct);

        totalInvestimento += meuInvestimento;
        totalPatrimAdd    += meuPatrimAdd;

        const nomesItens = itens.map(i => i.nome).filter(Boolean).join(', ') || c.produtoNome || 'Compra programada';
        const socDesc = sociedade === 'solo'
            ? '100% meu'
            : `${(100-socioPct).toFixed(0)}/${socioPct.toFixed(0)} com sócio`;

        itensPrev.push({
            nome: nomesItens,
            desc: `${qtdTotal} un · ${socDesc}${c.prazo ? ' · prazo ' + c.prazo : ''}`,
            invest: meuInvestimento,
            patrim: meuPatrimAdd,
            custoTotal: custoTotalCompra,
            lucroProj: lucroProjetadoCompra
        });
    });

    // Patrimônio projetado = atual + adicionado pelas compras (estoque + lucro)
    //                       − investimento (que sai do caixa)
    // Importante: o "investimento" SAI do caixa mas ENTRA no estoque, então sai e entra do patrimônio,
    // resultando em zero efeito do investimento. O ganho líquido é só o lucro projetado.
    // Mas como você quer ver "cenário otimista", mostramos o impacto bruto.
    //
    // Fórmula correta:
    //   patrimônio projetado = atual + (lucro projetado × minha %)
    // Porque: investimento sai do caixa (−X) mas vira estoque seu (+X) → líquido zero
    //         lucro virá quando vender (+X×%)
    const lucroProjetadoMeu = itensPrev.reduce((s, i) => s + (i.lucroProj * (i.invest > 0 ? (i.patrim - i.invest) / i.lucroProj : 0)), 0);
    // Simplificando: o ganho líquido = totalPatrimAdd − totalInvestimento (= soma dos lucros projetados que serão meus)
    const ganhoLiquido = totalPatrimAdd - totalInvestimento;
    const patrimProjetado = patrimonioLiq + ganhoLiquido;

    setHTML('dx-prev-hoje', `<span class="cur">R$</span>${patrimonioLiq.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);

    if (comprasProgr.length === 0) {
        setHTML('dx-prev-add', `<span class="cur" style="color:rgba(16,185,129,0.6);">R$</span>0`);
        setText('dx-prev-add-s', 'nenhuma compra programada');
        setHTML('dx-prev-proj', `<span class="cur">R$</span>${patrimonioLiq.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);
        setText('dx-prev-proj-s', 'sem mudança projetada');
        setHTML('dx-prev-list', `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;">Nenhuma compra programada.<br><br><small>Cadastre em <b>Financeiro → Próximas Compras</b> para ver projeções aqui.</small></div>`);
        setText('dx-prev-count', '0 itens');
    } else {
        // Card do meio agora mostra o GANHO LÍQUIDO (lucro projetado), não o investimento
        setHTML('dx-prev-add', `<span class="cur" style="color:rgba(16,185,129,0.6);">R$</span>${ganhoLiquido.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);
        setText('dx-prev-add-s', `${comprasProgr.length} compra${comprasProgr.length!==1?'s':''} · investimento ${fmtBR(totalInvestimento, 0).replace('R$ ','R$ ')}`);
        setHTML('dx-prev-proj', `<span class="cur">R$</span>${patrimProjetado.toLocaleString('pt-BR',{maximumFractionDigits:0})}`);
        const pctCresc = patrimonioLiq > 0 ? ((ganhoLiquido / patrimonioLiq) * 100) : 0;
        setText('dx-prev-proj-s', ganhoLiquido > 0
            ? `+${fmtBR(ganhoLiquido, 0).replace('R$ ','R$ ')} (+${pctCresc.toFixed(1)}%)`
            : `${fmtBR(ganhoLiquido, 0).replace('R$ ','R$ ')} sem lucro projetado`);
        setText('dx-prev-count', `${itensPrev.length} ${itensPrev.length===1?'item':'itens'}`);

        // Ícone por tipo de item (heurística simples)
        const iconOf = (nome) => {
            const n = nome.toLowerCase();
            if (n.includes('scooter') || n.includes('moto')) return '🛵';
            if (n.includes('s10') || n.includes('hilux') || n.includes('caminhonete')) return '🚙';
            if (n.includes('star') || n.includes('antena')) return '📡';
            if (n.includes('vidro')) return '🪟';
            if (n.includes('onix') || n.includes('prisma') || n.includes('hb20')) return '🚗';
            return '📦';
        };

        setHTML('dx-prev-list', itensPrev.map(it => `
                    <div class="dx-prev-item" onclick="ativarAba('financeiro')">
                        <div class="ico">${iconOf(it.nome)}</div>
                        <div class="body">
                            <div class="t">${it.nome}</div>
                            <div class="s">${it.desc}</div>
                        </div>
                        <div class="invest">
                            <div class="l">investimento</div>
                            ${fmtBR(it.invest, 0).replace('R$ ','R$ ')}
                        </div>
                        <div class="lucro">
                            <div class="l">meu patrimônio</div>
                            ${(it.patrim - it.invest) >= 0 ? '+' : ''}${fmtBR(it.patrim - it.invest, 0).replace('R$ ','R$ ')}
                        </div>
                    </div>
                `).join(''));
    }

    // ═══════════════════════════════════════════════
    // 8) CAIXAS — lista real
    // ═══════════════════════════════════════════════
    const caixasList = document.getElementById('dx-caixas-list');
    if (caixasList) {
        if (!caixas.length) {
            caixasList.innerHTML = `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;">Nenhum caixa cadastrado</div>`;
        } else {
            const caixasComSaldo = caixas.map(c => {
                const s = (typeof calcularSaldoCaixa === 'function') ? calcularSaldoCaixa(c.id) : { saldo: 0, lucroTotal: 0 };
                const titular = c.titular || 'solo';
                const receber = obrigacoes
                    .filter(o => o.caixaId == c.id && o.tipo === 'receber' && o.status !== 'quitado')
                    .reduce((acc, o) => acc + Math.max((parseFloat(o.valor)||0) - (parseFloat(o.pago)||0), 0), 0);
                let meuVal = 0;
                let pctLabel = '100% meu';
                if (titular === 'socio_lucro') {
                    const lp = Math.min(s.lucroTotal || 0, Math.max(s.saldo || 0, 0));
                    meuVal = lp + receber;
                    pctLabel = 'sócio só no lucro';
                } else if (titular === 'compartilhado') {
                    const meuPct = (c.meuPct != null ? c.meuPct : 100) / 100;
                    meuVal = (s.saldo + receber) * meuPct;
                    pctLabel = (meuPct*100).toFixed(0) + '% meu';
                } else {
                    meuVal = s.saldo + receber;
                }
                return { nome: c.nome, meuVal, pctLabel, receber };
            }).filter(c => Math.abs(c.meuVal) > 0.01)
              .sort((a,b) => b.meuVal - a.meuVal);

            const totalC = caixasComSaldo.reduce((s,c)=>s+c.meuVal,0);
            caixasList.innerHTML = caixasComSaldo.slice(0, 5).map(c => {
                const pctDoCaixa = totalC > 0 ? (c.meuVal/totalC*100).toFixed(0) : 0;
                const extra = c.receber > 0 ? ` · +${fmtBRk(c.receber)} a receber` : '';
                return `
                        <div class="dx-comp-row" onclick="ativarAba('financeiro')">
                            <div class="ico cash">🏦</div>
                            <div class="body">
                                <div class="t">${c.nome}</div>
                                <div class="s">${c.pctLabel}${extra}</div>
                            </div>
                            <div class="value">
                                <div class="v">${fmtBR(c.meuVal, 0)}</div>
                                <div class="p">${pctDoCaixa}% do total</div>
                            </div>
                        </div>`;
            }).join('');
        }
    }

    // ═══════════════════════════════════════════════
    // 9) ESTOQUE — lista real
    // ═══════════════════════════════════════════════
    const estoqueList = document.getElementById('dx-estoque-list');
    const estoqueCount = document.getElementById('dx-estoque-count');
    if (estoqueList) {
        const itens = [];
        produtos.forEach(p => {
            const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
            const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
            if (qtd <= 0) return;
            const custoBase = parseFloat(p.precoCusto || p.custoDireto) || 0;
            const custosAdic = Object.values(p.custos||{}).reduce((s,v)=>s+(parseFloat(v)||0),0);
            const comissao = parseFloat(p.comissao) || 0;
            const custo = custoBase + custosAdic + comissao;
            const venda = parseFloat(p.precoVenda) || 0;
            const lucro = venda - custo;
            const soc = p.sociedade || 'solo';
            let meuEstPct, meuLucPct;
            if (soc === 'solo')             { meuEstPct = 1.0; meuLucPct = 1.0; }
            else if (soc === 'meio_a_meio') { meuEstPct = 0.5; meuLucPct = 0.5; }
            else if (soc === 'socio_lucro') { meuEstPct = 0.0; meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
            else                            { meuEstPct = ((p.meuEstoquePct ?? 100) / 100); meuLucPct = ((p.meuLucroPct ?? 100) / 100); }
            const meuUnit = (custo * meuEstPct) + (lucro * meuLucPct);
            const meuTotal = qtd * meuUnit;
            if (meuTotal > 0.01) {
                const socDesc = {solo:'100% meu', meio_a_meio:'50/50', socio_lucro:'sócio só no lucro', personalizado:`${(meuEstPct*100).toFixed(0)}%/${(meuLucPct*100).toFixed(0)}%`}[soc] || soc;
                itens.push({ nome: p.nome, qtd, meuTotal, socDesc });
            }
        });
        itens.sort((a,b)=>b.meuTotal - a.meuTotal);
        const totalE = itens.reduce((s,i)=>s+i.meuTotal,0);
        if (estoqueCount) estoqueCount.textContent = itens.length + (itens.length === 1 ? ' produto' : ' produtos');
        if (!itens.length) {
            estoqueList.innerHTML = `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;">Nenhum produto em estoque</div>`;
        } else {
            estoqueList.innerHTML = itens.slice(0, 5).map(i => {
                const pct = totalE > 0 ? (i.meuTotal/totalE*100).toFixed(1) : 0;
                return `
                        <div class="dx-comp-row" onclick="ativarAba('operacoes')">
                            <div class="ico stock">📦</div>
                            <div class="body">
                                <div class="t">${i.nome}</div>
                                <div class="s">${i.qtd} un · ${i.socDesc}</div>
                            </div>
                            <div class="value">
                                <div class="v">${fmtBR(i.meuTotal, 0)}</div>
                                <div class="p">${pct}% do estoque</div>
                            </div>
                        </div>`;
            }).join('');
        }
    }

    // ═══════════════════════════════════════════════
    // 10) META MÊS — total consolidado (DADOS REAIS)
    // ═══════════════════════════════════════════════
    // Soma as metas de faturamento de todas as lojas e compara com receita do mês
    let metaTotalFat = 0;
    Object.values(metas).forEach(m => {
        if (m && typeof m === 'object') {
            metaTotalFat += parseFloat(m.faturamento) || 0;
        }
    });
    // Dias do mês e dias restantes
    const ultimoDiaMes = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate();
    const diaAtual = hoje.getDate();
    const diasRestantes = Math.max(0, ultimoDiaMes - diaAtual);
    const diasCorridos = diaAtual;

    const pctMeta = metaTotalFat > 0 ? Math.min(100, (receitaMes / metaTotalFat * 100)) : 0;
    const falta = Math.max(0, metaTotalFat - receitaMes);
    const ritmoAtualDia = diasCorridos > 0 ? (receitaMes / diasCorridos) : 0;
    const necessarioDia = diasRestantes > 0 ? (falta / diasRestantes) : 0;

    setText('dx-meta-pct', metaTotalFat > 0 ? String(Math.round(pctMeta)) : '—');
    setText('dx-meta-dias', metaTotalFat > 0 ? `${diasRestantes} dias restantes` : 'sem meta');

    const elMetaH = document.getElementById('dx-meta-h');
    const elMetaP = document.getElementById('dx-meta-p');
    if (metaTotalFat > 0) {
        if (pctMeta >= 100) {
            if (elMetaH) elMetaH.textContent = '🎉 Meta batida!';
            if (elMetaP) elMetaP.innerHTML = `Realizado: <b>${fmtBR(receitaMes, 0)}</b>. Continue assim até fim do mês.`;
        } else {
            if (elMetaH) elMetaH.textContent = `Para bater a meta, vender ${fmtBR(necessarioDia, 0)}/dia`;
            const diff = necessarioDia - ritmoAtualDia;
            const diffTxt = diff > 0
                ? `Ritmo atual: <b>${fmtBR(ritmoAtualDia, 0)}/dia</b>. Faltam <b>${fmtBR(diff, 0)}/dia</b> a mais para fechar.`
                : `Ritmo atual: <b>${fmtBR(ritmoAtualDia, 0)}/dia</b> está acima do necessário.`;
            if (elMetaP) elMetaP.innerHTML = diffTxt;
        }
    } else {
        if (elMetaH) elMetaH.textContent = 'Configure suas metas mensais';
        if (elMetaP) elMetaP.textContent = 'Cadastre metas por loja em Operações → Gestão das Lojas para acompanhar aqui.';
    }
    setText('dx-meta-real', fmtBRk(receitaMes));
    setText('dx-meta-tot',  metaTotalFat > 0 ? fmtBRk(metaTotalFat) : '—');
    setText('dx-meta-falta', metaTotalFat > 0 ? fmtBRk(falta) : '—');

    // Anel da meta (345.6 = 2π × 55)
    const elMetaFill = document.getElementById('dx-meta-fill');
    if (elMetaFill) {
        const totalC2 = 2 * Math.PI * 55;
        elMetaFill.setAttribute('stroke-dasharray', totalC2.toFixed(1));
        elMetaFill.setAttribute('stroke-dashoffset', metaTotalFat > 0 ? (totalC2 * (1 - pctMeta/100)).toFixed(1) : totalC2.toFixed(1));
    }

    // ═══════════════════════════════════════════════
    // 11) METAS POR LOJA — DADOS REAIS
    // ═══════════════════════════════════════════════
    const lojasGrid = document.getElementById('dx-lojas-grid');
    const lojasCount = document.getElementById('dx-lojas-count');
    if (lojasGrid) {
        if (!lojas.length) {
            lojasGrid.innerHTML = `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;grid-column:1/-1;">Nenhuma loja cadastrada</div>`;
            if (lojasCount) lojasCount.textContent = '0 lojas';
        } else {
            if (lojasCount) lojasCount.textContent = lojas.length + (lojas.length === 1 ? ' loja' : ' lojas');
            // Pra cada loja: pegar meta de faturamento e calcular realizado do mês
            const lojasComMeta = lojas.map(l => {
                const lid = l.id || l;
                const m = metas[lid] || {};
                const metaFat = parseFloat(m.faturamento) || 0;
                // Vendas dessa loja no mês atual
                const produtosLoja = produtos.filter(p => p.loja == lid);
                const vendasMesLoja = vendas.filter(v => {
                    if (!v.data || !v.data.startsWith(mesAtualStr)) return false;
                    return produtosLoja.some(p => p.id == v.produtoId || p.nome === v.produtoNome);
                });
                const realizado = vendasMesLoja.reduce((s, v) => s + ((parseFloat(v.precoFinal)||0) * (parseFloat(v.quantidade)||1)), 0);
                const pct = metaFat > 0 ? Math.min(100, (realizado / metaFat * 100)) : 0;
                return { nome: l.nome || String(l), meta: metaFat, real: realizado, pct };
            });
            // Filtrar: mostrar só lojas com meta cadastrada OU com vendas
            const lojasMostrar = lojasComMeta.filter(l => l.meta > 0 || l.real > 0);
            if (!lojasMostrar.length) {
                lojasGrid.innerHTML = `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;grid-column:1/-1;">Nenhuma loja com meta cadastrada ou vendas no mês.<br><br><small>Configure metas em Operações → Gestão das Lojas</small></div>`;
            } else {
                lojasGrid.innerHTML = lojasMostrar.slice(0, 6).map(l => {
                    let classe = 'atrasada';
                    if (l.pct >= 80) classe = 'ok';
                    else if (l.pct >= 50) classe = 'atencao';
                    const pctTxt = l.meta > 0 ? Math.round(l.pct) + '%' : '—';
                    const realStr = l.real > 0 ? fmtBRk(l.real).replace('R$ ', 'R$') : 'R$ 0';
                    const metaStr = l.meta > 0 ? fmtBRk(l.meta).replace('R$ ', 'R$') : '—';
                    return `
                                <div class="dx-loja-tile ${classe}">
                                    <div class="htile"><div class="nome">${l.nome}</div><div class="pct-chip">${pctTxt}</div></div>
                                    <div class="vals"><span>Real: <b>${realStr}</b></span><span>Meta: <b>${metaStr}</b></span></div>
                                    <div class="dx-loja-bar"><div class="fill" style="width:${l.pct}%;"></div></div>
                                </div>`;
                }).join('');
            }
        }
    }

    // ═══════════════════════════════════════════════
    // 12) AÇÕES PRIORITÁRIAS — DADOS REAIS
    // ═══════════════════════════════════════════════
    // Analisa obrigações + estoque + receber e gera até 6 ações ordenadas por urgência
    const acoes = [];
    const hoje7d = new Date(); hoje7d.setDate(hoje7d.getDate() + 7);

    // 1. Contas a pagar vencidas
    obrigacoes.forEach(o => {
        if (o.status === 'quitado' || o.tipo !== 'pagar') return;
        if (!o.vencimento) return;
        const venc = new Date(o.vencimento);
        const valor = (parseFloat(o.valor)||0) - (parseFloat(o.pago)||0);
        if (valor <= 0) return;
        if (venc < hoje) {
            const diasAtraso = Math.floor((hoje - venc) / (1000*60*60*24));
            acoes.push({
                prio: 1, level: 'urgent', valor,
                tag: `Vencido há ${diasAtraso}d · ${fmtBRk(valor)}`,
                title: `Pagar ${o.descricao || o.fornecedor || 'conta vencida'}`,
                desc: `Conta vencida há ${diasAtraso} dia${diasAtraso!==1?'s':''}. Pagamento em atraso prejudica score e gera juros.`,
                cta: 'Marcar como pago',
                href: 'financeiro'
            });
        } else if (venc <= hoje7d) {
            const diasFalta = Math.ceil((venc - hoje) / (1000*60*60*24));
            acoes.push({
                prio: 2, level: 'medium', valor,
                tag: diasFalta === 0 ? `Vence hoje · ${fmtBRk(valor)}` : `Vence em ${diasFalta}d · ${fmtBRk(valor)}`,
                title: `${o.descricao || o.fornecedor || 'Conta'}`,
                desc: `Vencimento próximo. Programar pagamento evita juros e mantém o score saudável.`,
                cta: 'Programar pagamento',
                href: 'financeiro'
            });
        }
    });

    // 2. Contas a receber atrasadas
    obrigacoes.forEach(o => {
        if (o.status === 'quitado' || o.tipo !== 'receber') return;
        if (!o.vencimento) return;
        const venc = new Date(o.vencimento);
        const valor = (parseFloat(o.valor)||0) - (parseFloat(o.pago)||0);
        if (valor <= 0) return;
        if (venc < hoje) {
            const diasAtraso = Math.floor((hoje - venc) / (1000*60*60*24));
            acoes.push({
                prio: 1, level: 'urgent', valor,
                tag: `Atraso ${diasAtraso}d · ${fmtBRk(valor)}`,
                title: `Cobrar ${o.descricao || o.cliente || 'cliente em atraso'}`,
                desc: `Cliente em atraso há ${diasAtraso} dia${diasAtraso!==1?'s':''}. Cobrança ativa aumenta chance de recuperação.`,
                cta: 'Cobrar agora',
                href: 'financeiro'
            });
        }
    });

    // 3. Estoque crítico (menos de 7 dias até esgotar baseado em vendas dos últimos 30d)
    produtos.forEach(p => {
        const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
        const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
        if (qtd <= 0) return;
        // Vendas desse produto últimos 30d
        const inicio30d = new Date(); inicio30d.setDate(inicio30d.getDate() - 30);
        const vendasProd = vendas.filter(v => {
            if (!v.data) return false;
            if (new Date(v.data) < inicio30d) return false;
            return v.produtoId == p.id || v.produtoNome === p.nome;
        });
        const totalVendido = vendasProd.reduce((s,v) => s + (parseFloat(v.quantidade) || 1), 0);
        if (totalVendido === 0) return;
        const vendasPorDia = totalVendido / 30;
        const diasAteAcabar = Math.floor(qtd / vendasPorDia);
        if (diasAteAcabar <= 7) {
            acoes.push({
                prio: 3, level: 'low', valor: 0,
                tag: `Acaba em ${diasAteAcabar}d · ${qtd} un`,
                title: `Repor ${p.nome}`,
                desc: `Estoque atual: ${qtd} un. Ritmo de venda: ${vendasPorDia.toFixed(1)}/dia. Programar reposição evita ruptura.`,
                cta: 'Planejar compra',
                href: 'financeiro'
            });
        }
    });

    // Ordenar por prioridade depois por valor desc
    acoes.sort((a,b) => a.prio - b.prio || b.valor - a.valor);
    const top6 = acoes.slice(0, 6);

    const acoesGrid = document.getElementById('dx-acoes-grid');
    const acoesCount = document.getElementById('dx-acoes-count');
    if (acoesGrid) {
        if (acoesCount) acoesCount.textContent = top6.length + (top6.length === 1 ? ' ação' : ' ações');
        if (!top6.length) {
            acoesGrid.innerHTML = `
                        <div class="dx-action low" style="grid-column:1/-1;text-align:center;cursor:default;">
                            <h4 style="color:#10b981;">✓ Tudo em ordem</h4>
                            <p>Nenhuma ação urgente identificada agora. Continue acompanhando metas e fluxo de caixa.</p>
                        </div>`;
        } else {
            acoesGrid.innerHTML = top6.map(a => `
                        <div class="dx-action ${a.level}" onclick="ativarAba('${a.href}')">
                            <span class="tag">${a.tag}</span>
                            <h4>${a.title}</h4>
                            <p>${a.desc}</p>
                            <div class="cta">${a.cta}</div>
                        </div>
                    `).join('');
        }
    }

    // ═══════════════════════════════════════════════
    // 13) PROJEÇÕES — DADOS REAIS
    // ═══════════════════════════════════════════════
    const projecoes = [];

    // Projeção 1: Vendas próximos 7 dias (média 7d × 7)
    const hoje7dPassado = new Date(); hoje7dPassado.setDate(hoje7dPassado.getDate() - 7);
    const vendas7d = vendas.filter(v => v.data && new Date(v.data) >= hoje7dPassado).length;
    if (vendas7d > 0) {
        projecoes.push({
            t: 'Vendas próximos 7 dias',
            s: `Média 7d: ${(vendas7d/7).toFixed(1)} vendas/dia`,
            v: '≈ ' + vendas7d,
            u: 'vendas',
            classe: 'ok'
        });
    }

    // Projeção 2: produto com estoque crítico (top 1 menor dias)
    const estoqueCritico = [];
    produtos.forEach(p => {
        const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
        const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
        if (qtd <= 0) return;
        const inicio30d = new Date(); inicio30d.setDate(inicio30d.getDate() - 30);
        const vendasProd = vendas.filter(v => {
            if (!v.data || new Date(v.data) < inicio30d) return false;
            return v.produtoId == p.id || v.produtoNome === p.nome;
        });
        const totalVendido = vendasProd.reduce((s,v) => s + (parseFloat(v.quantidade) || 1), 0);
        if (totalVendido === 0) return;
        const dias = Math.floor(qtd / (totalVendido/30));
        estoqueCritico.push({ nome: p.nome, qtd, dias, vendaDia: (totalVendido/30) });
    });
    estoqueCritico.sort((a,b) => a.dias - b.dias);
    if (estoqueCritico[0]) {
        const ec = estoqueCritico[0];
        projecoes.push({
            t: `Estoque ${ec.nome}`,
            s: `${ec.qtd} unidades · venda ${ec.vendaDia.toFixed(1)}/dia`,
            v: String(ec.dias),
            u: 'dias',
            classe: ec.dias <= 7 ? 'crit' : ec.dias <= 14 ? 'warn' : 'ok'
        });
    }

    // Projeção 3: dias até caixa pessoal/operacional ficar baixo
    // Procurar caixa "pessoal" ou "principal" pelo nome
    const caixaPessoal = caixas.find(c => {
        const n = (c.nome || '').toLowerCase();
        return n.includes('pessoal') || n.includes('principal');
    }) || caixas[0];
    if (caixaPessoal) {
        const sc = (typeof calcularSaldoCaixa === 'function') ? calcularSaldoCaixa(caixaPessoal.id) : { saldo: 0 };
        // Gastos diários médios desse caixa (últimos 30d)
        let saidasCaixa30 = 0;
        movs.forEach(m => {
            if (m.caixaId != caixaPessoal.id) return;
            if (new Date(m.data) < inicio30) return;
            if (m.tipo === 'saida') saidasCaixa30 += parseFloat(m.valor) || 0;
        });
        if (saidasCaixa30 > 0) {
            const gastoDia = saidasCaixa30 / 30;
            const diasAteZero = Math.floor((sc.saldo || 0) / gastoDia);
            if (diasAteZero >= 0 && diasAteZero < 365) {
                projecoes.push({
                    t: `${caixaPessoal.nome} até zerar`,
                    s: `Gasto médio: ${fmtBR(gastoDia, 0)}/dia`,
                    v: String(diasAteZero),
                    u: 'dias',
                    classe: diasAteZero <= 7 ? 'crit' : diasAteZero <= 30 ? 'warn' : 'ok'
                });
            }
        }
    }

    // Projeção 4: produtos parados (sem venda há 30+ dias)
    const produtosParados = produtos.filter(p => {
        const k = Object.keys(estoqueMap).find(k => String(k) === String(p.id));
        const qtd = k ? (estoqueMap[k].quantidade || 0) : 0;
        if (qtd <= 0) return false;
        const inicio30d = new Date(); inicio30d.setDate(inicio30d.getDate() - 30);
        const tem = vendas.some(v => {
            if (!v.data || new Date(v.data) < inicio30d) return false;
            return v.produtoId == p.id || v.produtoNome === p.nome;
        });
        return !tem;
    });
    if (produtosParados.length > 0) {
        projecoes.push({
            t: produtosParados.length === 1 ? `${produtosParados[0].nome} — parado` : `${produtosParados.length} produtos parados`,
            s: 'Sem vendas nos últimos 30 dias',
            v: '—',
            u: 'parado',
            classe: 'crit'
        });
    }

    const projList = document.getElementById('dx-proj-list');
    if (projList) {
        if (!projecoes.length) {
            projList.innerHTML = `<div style="padding:18px;text-align:center;color:#7a7a96;font-size:12px;">Sem projeções relevantes no momento. Mais vendas serão necessárias para gerar previsões.</div>`;
        } else {
            projList.innerHTML = projecoes.map(p => `
                        <div class="dx-proj-row">
                            <div class="body"><div class="t">${p.t}</div><div class="s">${p.s}</div></div>
                            <div class="num"><span class="v ${p.classe}">${p.v}</span><span class="u">${p.u}</span></div>
                        </div>
                    `).join('');
        }
    }

    // ═══════════════════════════════════════════════
    // 14) TENDÊNCIAS — DADOS REAIS (4 cards no rodapé)
    // ═══════════════════════════════════════════════
    // 1) Vendas 7d vs 7d anteriores
    const hoje7d2 = new Date(); hoje7d2.setDate(hoje7d2.getDate() - 7);
    const hoje14d = new Date(); hoje14d.setDate(hoje14d.getDate() - 14);
    const vendas7dAtual = vendas.filter(v => v.data && new Date(v.data) >= hoje7d2);
    const vendas7dAnt   = vendas.filter(v => {
        if (!v.data) return false;
        const d = new Date(v.data);
        return d >= hoje14d && d < hoje7d2;
    });
    const qtdV7d    = vendas7dAtual.reduce((s, v) => s + (parseFloat(v.quantidade) || 1), 0);
    const qtdV7dAnt = vendas7dAnt.reduce((s, v) => s + (parseFloat(v.quantidade) || 1), 0);
    const deltaVendas = qtdV7dAnt > 0 ? ((qtdV7d - qtdV7dAnt) / qtdV7dAnt * 100) : 0;

    // 2) Ticket médio últimos 30d vs 30 anteriores
    const hoje60d = new Date(); hoje60d.setDate(hoje60d.getDate() - 60);
    const hoje30d = new Date(); hoje30d.setDate(hoje30d.getDate() - 30);
    let recente30 = 0, qtd30 = 0, anterior30 = 0, qtdAnt30 = 0;
    vendas.forEach(v => {
        if (!v.data) return;
        const d = new Date(v.data);
        const val = (parseFloat(v.precoFinal)||0) * (parseFloat(v.quantidade)||1);
        const q   = parseFloat(v.quantidade)||1;
        if (d >= hoje30d) { recente30 += val; qtd30 += q; }
        else if (d >= hoje60d) { anterior30 += val; qtdAnt30 += q; }
    });
    const ticketAtual = qtd30 > 0 ? (recente30 / qtd30) : 0;
    const ticketAnt   = qtdAnt30 > 0 ? (anterior30 / qtdAnt30) : 0;
    const deltaTicket = ticketAnt > 0 ? ((ticketAtual - ticketAnt) / ticketAnt * 100) : 0;

    // 3) CPL — já calculado acima (cplMedio, cplMedioAnt, deltaCpl)

    // 4) Margem bruta últimos 30d vs 30 anteriores
    let lucro30 = 0, lucroAnt30 = 0;
    vendas.forEach(v => {
        if (!v.data) return;
        const d = new Date(v.data);
        const l = parseFloat(v.lucroTotal) || 0;
        if (d >= hoje30d) lucro30 += l;
        else if (d >= hoje60d) lucroAnt30 += l;
    });
    const margem30   = recente30 > 0 ? (lucro30 / recente30 * 100) : 0;
    const margemAnt30= anterior30 > 0 ? (lucroAnt30 / anterior30 * 100) : 0;
    const deltaMargem= margemAnt30 > 0 ? (margem30 - margemAnt30) : 0; // diff em pontos percentuais

    // Função pra gerar sparkline a partir de dados diários
    const sparkPath = (valores, colorVar) => {
        if (!valores.length) return '';
        const min = Math.min(...valores);
        const max = Math.max(...valores);
        const range = max - min || 1;
        const points = valores.map((v, i) => {
            const x = (i / (valores.length - 1)) * 100;
            const y = 24 - ((v - min) / range) * 20;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        });
        return `M${points.join(' L ')}`;
    };

    // Sparkline de vendas (últimos 7 dias)
    const vendasPorDia = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
        const proxD = new Date(d); proxD.setDate(proxD.getDate() + 1);
        const ct = vendas.filter(v => {
            if (!v.data) return false;
            const vd = new Date(v.data);
            return vd >= d && vd < proxD;
        }).reduce((s,v) => s + (parseFloat(v.quantidade) || 1), 0);
        vendasPorDia.push(ct);
    }
    // Sparkline de ticket médio (últimos 7 dias)
    const ticketPorDia = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
        const proxD = new Date(d); proxD.setDate(proxD.getDate() + 1);
        const vs = vendas.filter(v => {
            if (!v.data) return false;
            const vd = new Date(v.data);
            return vd >= d && vd < proxD;
        });
        const fat = vs.reduce((s,v) => s + ((parseFloat(v.precoFinal)||0) * (parseFloat(v.quantidade)||1)), 0);
        const qtd = vs.reduce((s,v) => s + (parseFloat(v.quantidade) || 1), 0);
        ticketPorDia.push(qtd > 0 ? fat / qtd : 0);
    }
    // CPL: usar valores do mês
    const metricasArr = _ler('metricas') || [];
    // Cálculo local dos 14d atuais e 14d anteriores (pra sparkline e trend do CPL)
    const hoje14 = new Date(); const inicio14 = new Date(); inicio14.setDate(inicio14.getDate() - 14);
    const ant14ini = new Date(); ant14ini.setDate(ant14ini.getDate() - 28);
    const ant14fim = new Date(); ant14fim.setDate(ant14fim.getDate() - 14);
    let cplGasto14 = 0, cplLeads14 = 0, cplGastoAnt = 0, cplLeadsAnt = 0;
    metricasArr.forEach(m => {
        const d = new Date(m.data);
        const gasto = parseFloat(m.gastos || m.gastoTotal || 0);
        const leads = parseFloat(m.leads || m.contatos || 0);
        if (d >= inicio14 && d <= hoje14) { cplGasto14 += gasto; cplLeads14 += leads; }
        else if (d >= ant14ini && d < ant14fim) { cplGastoAnt += gasto; cplLeadsAnt += leads; }
    });
    const cplMedio    = cplLeads14  > 0 ? (cplGasto14  / cplLeads14)  : 0;
    const cplMedioAnt = cplLeadsAnt > 0 ? (cplGastoAnt / cplLeadsAnt) : 0;
    const deltaCpl    = cplMedioAnt > 0 ? ((cplMedio - cplMedioAnt) / cplMedioAnt * 100) : 0;
    const cplPorDia = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
        const proxD = new Date(d); proxD.setDate(proxD.getDate() + 1);
        let g = 0, l = 0;
        metricasArr.forEach(m => {
            const md = new Date(m.data);
            if (md >= d && md < proxD) { g += parseFloat(m.gastos||m.gastoTotal||0); l += parseFloat(m.leads||m.contatos||0); }
        });
        cplPorDia.push(l > 0 ? g/l : 0);
    }
    // Margem por dia (lucro / receita por dia)
    const margemPorDia = [];
    for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
        const proxD = new Date(d); proxD.setDate(proxD.getDate() + 1);
        const vs = vendas.filter(v => {
            if (!v.data) return false;
            const vd = new Date(v.data);
            return vd >= d && vd < proxD;
        });
        const r = vs.reduce((s,v) => s + ((parseFloat(v.precoFinal)||0) * (parseFloat(v.quantidade)||1)), 0);
        const l = vs.reduce((s,v) => s + (parseFloat(v.lucroTotal)||0), 0);
        margemPorDia.push(r > 0 ? (l/r*100) : 0);
    }

    const chipUp = (delta) => delta >= 0 ? 'up' : 'down';
    const chipArrow = (delta) => delta >= 0 ? '▲' : '▼';

    // CPL é inverso (subir = ruim)
    const trendsGrid = document.getElementById('dx-trends-grid');
    if (trendsGrid) {
        trendsGrid.innerHTML = `
                    <div class="dx-trend">
                        <div class="l">Vendas 7d</div>
                        <div class="v">${qtdV7d} <span style="font-size:11px;color:#7a7a96;font-weight:500;">vendas</span></div>
                        <div class="d ${qtdV7dAnt > 0 ? chipUp(deltaVendas) : 'neutral'}">${qtdV7dAnt > 0 ? chipArrow(deltaVendas) + ' ' + Math.abs(deltaVendas).toFixed(0) + '% vs anterior' : 'sem comparativo'}</div>
                        <div class="spark"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${sparkPath(vendasPorDia)}" stroke="#10b981" stroke-width="2" fill="none" style="filter:drop-shadow(0 0 4px rgba(16,185,129,0.5));"/></svg></div>
                    </div>
                    <div class="dx-trend">
                        <div class="l">Ticket médio</div>
                        <div class="v">${ticketAtual > 0 ? '<span class="cur">R$</span>' + ticketAtual.toLocaleString('pt-BR',{maximumFractionDigits:0}) : '—'}</div>
                        <div class="d ${ticketAnt > 0 ? chipUp(deltaTicket) : 'neutral'}">${ticketAnt > 0 ? chipArrow(deltaTicket) + ' ' + Math.abs(deltaTicket).toFixed(1) + '% vs 30d ant.' : 'sem comparativo'}</div>
                        <div class="spark"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${sparkPath(ticketPorDia)}" stroke="#3b82f6" stroke-width="2" fill="none" style="filter:drop-shadow(0 0 4px rgba(59,130,246,0.5));"/></svg></div>
                    </div>
                    <div class="dx-trend">
                        <div class="l">CPL médio</div>
                        <div class="v">${cplMedio > 0 ? '<span class="cur">R$</span>' + cplMedio.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}) : '—'}</div>
                        <div class="d ${cplMedioAnt > 0 ? (deltaCpl > 0 ? 'down' : 'up') : 'neutral'}">${cplMedioAnt > 0 ? chipArrow(deltaCpl) + ' ' + Math.abs(deltaCpl).toFixed(0) + '% 14d' : 'sem comparativo'}</div>
                        <div class="spark"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${sparkPath(cplPorDia)}" stroke="#f43f5e" stroke-width="2" fill="none" style="filter:drop-shadow(0 0 4px rgba(244,63,94,0.5));"/></svg></div>
                    </div>
                    <div class="dx-trend">
                        <div class="l">Margem bruta</div>
                        <div class="v">${margem30 > 0 ? margem30.toFixed(1) + '%' : '—'}</div>
                        <div class="d ${margemAnt30 > 0 ? (deltaMargem >= 0 ? 'up' : 'down') : 'neutral'}">${margemAnt30 > 0 ? (deltaMargem >= 0 ? '▲' : '▼') + ' ' + Math.abs(deltaMargem).toFixed(1) + 'pp vs ant.' : 'sem comparativo'}</div>
                        <div class="spark"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path d="${sparkPath(margemPorDia)}" stroke="#a855f7" stroke-width="2" fill="none" style="filter:drop-shadow(0 0 4px rgba(168,85,247,0.5));"/></svg></div>
                    </div>`;
    }
}
