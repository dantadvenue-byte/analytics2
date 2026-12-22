// Desempenho de produtos por loja

// ===== PRODUTOS DA LOJA =====
function aplicarFiltrosProdutos() {
    const periodo  = document.getElementById('filtro-periodo')?.value;
    const selMes   = document.getElementById('filtro-mes');
    const selAno   = document.getElementById('filtro-ano');
    const divCustom= document.getElementById('filtro-datas-custom');

    // Mostrar mês/ano para filtro personalizado por mês
    const showMesAno  = periodo === 'personalizado';
    const showDataRange = periodo === 'personalizado';
    if (selMes)    selMes.style.display    = showMesAno ? '' : 'none';
    if (selAno)    selAno.style.display    = showMesAno ? '' : 'none';
    if (divCustom) divCustom.style.display = showDataRange ? 'flex' : 'none';

    const lojaId = document.getElementById('lojaGestaoSelect')?.value;
    if (lojaId) renderProdutosLoja(lojaId);
}
function getFiltroDatas() {
    const periodo = document.getElementById('filtro-periodo')?.value || 'mes_atual';
    const hoje = new Date();
    let dataIni, dataFim = new Date(hoje);
    dataFim.setHours(23,59,59,999);

    if (periodo === 'mes_atual') {
        dataIni = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        dataFim = new Date(hoje.getFullYear(), hoje.getMonth()+1, 0, 23,59,59);
    } else if (periodo === 'mes_anterior') {
        dataIni = new Date(hoje.getFullYear(), hoje.getMonth()-1, 1);
        dataFim = new Date(hoje.getFullYear(), hoje.getMonth(), 0, 23,59,59);
    } else if (periodo === 'ano_atual') {
        dataIni = new Date(hoje.getFullYear(), 0, 1);
        dataFim = new Date(hoje.getFullYear(), 11, 31, 23,59,59);
    } else if (periodo === 'tudo') {
        dataIni = new Date('2020-01-01');
        dataFim = new Date('2099-12-31');
    } else if (periodo === 'personalizado') {
        const mes = parseInt(document.getElementById('filtro-mes')?.value || hoje.getMonth()+1);
        const ano = parseInt(document.getElementById('filtro-ano')?.value || hoje.getFullYear());
        const iniStr = document.getElementById('filtro-data-ini')?.value;
        const fimStr = document.getElementById('filtro-data-fim')?.value;
        if (iniStr && fimStr) {
            dataIni = new Date(iniStr);
            dataFim = new Date(fimStr); dataFim.setHours(23,59,59);
        } else {
            dataIni = new Date(ano, mes-1, 1);
            dataFim = new Date(ano, mes, 0, 23,59,59);
        }
    } else {
        const dias = parseInt(periodo);
        dataIni = new Date(); dataIni.setDate(dataIni.getDate() - dias);
    }

    // Label do período
    const label = document.getElementById('filtro-periodo-label');
    if (label) {
        const fmt = d => d.toLocaleDateString('pt-BR', {day:'2-digit',month:'short',year:'numeric'});
        label.textContent = `${fmt(dataIni)} → ${fmt(dataFim)}`;
    }

    return { dataIni, dataFim };
}
function renderProdutosLoja(lojaId) {
    const el = document.getElementById('lojas-produtos-content');
    if (!el) return;

    const { dataIni, dataFim } = getFiltroDatas();
    const ordenar = document.getElementById('filtro-ordenar')?.value || 'lucro';

    const dentro = d => {
        if (!d) return false;
        const dt = new Date(d);
        return dt >= dataIni && dt <= dataFim;
    };

    const produtos  = (_ler('produtos') || []);
    const vendas    = (_ler('vendas') || []);
    const metricas  = (_ler('metricas') || []);
    const estoque   = (_ler('estoque') || {});
    const playbooks = _ler('playbooks') || [];
    const lojas     = (_ler('lojas') || []);
    const metas     = _ler('metas-lojas') || {};

    const loja      = lojas.find(l => l.id == lojaId);
    const metaLoja  = metas[lojaId] || {};
    const prodLoja  = produtos.filter(p => String(p.loja) === String(lojaId));

    if (!prodLoja.length) {
        el.innerHTML = '<div class="no-data" style="padding:60px;">Nenhum produto cadastrado nesta loja</div>';
        return;
    }

    const hoje = new Date();
    const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;

    // Totais para contribuição de meta
    const vendasMesLoja = vendas.filter(v => {
        const prod = prodLoja.find(p => String(p.id) === String(v.produtoId) || p.nome === v.produtoNome);
        return prod && dentro(v.data);
    });
    const totalVendasLojaPeriodo = vendasMesLoja.reduce((s,v) => s+(v.quantidade||0), 0);

    let html = '';

    const prodComMetricas = prodLoja.map(prod => {
        const vendasProd    = vendas.filter(v => String(v.produtoId) === String(prod.id) || v.produtoNome === prod.nome);
        const vendasFiltro  = vendasProd.filter(v => dentro(v.data));
        const metricasProd  = metricas.filter(m => m.produto === prod.nome || m.produto == prod.id);
        const metricasFiltro= metricasProd.filter(m => dentro(m.data));

        const totalVendido  = vendasFiltro.reduce((s,v) => s+(v.quantidade||0), 0);
        const lucroTotal    = vendasFiltro.reduce((s,v) => s+(v.lucroTotal||0), 0);
        const receitaTotal  = vendasFiltro.reduce((s,v) => s+((v.precoFinal||0)*(v.quantidade||0)), 0);
        const trafegoTotal  = metricasFiltro.reduce((s,m) => s+(m.trafego||0), 0);
        const totalLeads    = metricasFiltro.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
        const totalVendidos = metricasFiltro.reduce((s,m) => s+(m.etapas?.[6]||0), 0);

        const cplMedio      = totalLeads > 0 ? trafegoTotal/totalLeads : null;
        const taxaConv      = totalLeads > 0 ? totalVendidos/totalLeads*100 : null;
        const lucroLiqTotal = lucroTotal - trafegoTotal;

        // Estoque atual
        const chaveEst      = Object.keys(estoque).find(k => String(k) === String(prod.id));
        const qtdEstoque    = chaveEst !== undefined ? estoque[chaveEst].quantidade : (prod.quantidade||0);

        // Velocidade de giro — usa todas as vendas históricas
        const vendasTodas   = vendas.filter(v => String(v.produtoId) === String(prod.id) || v.produtoNome === prod.nome);
        const diasAtivo     = prod.data ? Math.floor((hoje - new Date(prod.data)) / 86400000) : 1;
        const totalVendHist = vendasTodas.reduce((s,v)=>s+(v.quantidade||0),0);
        const vendsPorDia   = diasAtivo > 0 ? totalVendHist/diasAtivo : 0;
        const diasParaZerar = vendsPorDia > 0 ? Math.floor(qtdEstoque/vendsPorDia) : null;

        // Tendência (últimos 7 vs 7 anteriores) — usa todas as vendas
        const data7   = new Date(); data7.setDate(data7.getDate()-7);
        const data14  = new Date(); data14.setDate(data14.getDate()-14);
        const vend7   = vendasTodas.filter(v=>new Date(v.data)>=data7).reduce((s,v)=>s+(v.quantidade||0),0);
        const vend14  = vendasTodas.filter(v=>new Date(v.data)>=data14&&new Date(v.data)<data7).reduce((s,v)=>s+(v.quantidade||0),0);
        const tendencia = vend14 === 0 ? (vend7>0?100:0) : ((vend7-vend14)/vend14*100);

        // ROI real no período
        const custoEstoque  = (parseFloat(prod.precoCusto||prod.custoDireto)||0) * (prod.quantidade||0);
        const roi           = custoEstoque+trafegoTotal > 0 ? ((receitaTotal-(custoEstoque+trafegoTotal))/(custoEstoque+trafegoTotal)*100) : 0;

        // Contribuição para meta
        const contribMeta   = metaLoja.unidades > 0 ? (totalVendido/metaLoja.unidades*100) : 0;

        // Anúncios e playbooks usados no período
        const anunciosUsados = [...new Set(metricasFiltro.map(m=>m.anuncio).filter(Boolean))];
        const pbIds = [...new Set(metricasFiltro.map(m=>m.playbook).filter(Boolean))];
        const pbNomes = pbIds.map(id => playbooks.find(p=>p.id==id)?.nome).filter(Boolean);

        return { prod, totalVendido, lucroTotal, receitaTotal,
            trafegoTotal, lucroLiqTotal, cplMedio, taxaConv,
            qtdEstoque, diasParaZerar, diasAtivo, tendencia, vend7, vend14, roi,
            contribMeta, anunciosUsados, pbNomes, totalLeads };
    });

    // Ordenação
    prodComMetricas.sort((a,b) => {
        if (ordenar === 'lucro')          return b.lucroTotal - a.lucroTotal;
        if (ordenar === 'vendas')         return b.totalVendido - a.totalVendido;
        if (ordenar === 'trafego')        return b.trafegoTotal - a.trafegoTotal;
        if (ordenar === 'roi')            return b.roi - a.roi;
        if (ordenar === 'cpl')            return (a.cplMedio||9999) - (b.cplMedio||9999);
        if (ordenar === 'estoque_critico')return (a.diasParaZerar||9999) - (b.diasParaZerar||9999);
        if (ordenar === 'tendencia')      return b.tendencia - a.tendencia;
        return 0;
    });

    // KPIs gerais
    const totLucro  = prodComMetricas.reduce((s,p)=>s+p.lucroTotal,0);
    const totTraf   = prodComMetricas.reduce((s,p)=>s+p.trafegoTotal,0);
    const totVend   = prodComMetricas.reduce((s,p)=>s+p.totalVendido,0);
    const totLiq    = totLucro - totTraf;

    html += `
            <!-- KPIs da loja -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:20px;">
                ${[
            { l:'Produtos ativos',    v: prodLoja.length,           c:'var(--green)' },
            { l:'Total vendido',      v: totVend+' un',             c:'var(--blue)' },
            { l:'Lucro bruto total',  v:'R$ '+totLucro.toFixed(0),  c:'var(--green)' },
            { l:'Tráfego investido',  v:'R$ '+totTraf.toFixed(0),   c:'#ffc107' },
            { l:'Lucro líquido',      v:'R$ '+totLiq.toFixed(0),    c: totLiq>0?'var(--green)':'var(--red)' },
        ].map(k=>`
                    <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:14px;position:relative;overflow:hidden;">
                        <div style="position:absolute;top:0;left:0;right:0;height:2px;background:${k.c};opacity:0.6;"></div>
                        <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">${k.l}</div>
                        <div style="font-size:18px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                    </div>`).join('')}
            </div>

            <!-- Cards de produto -->
            ${prodComMetricas.map((p, idx) => {
        const { prod, totalVendido, vendidoMes, lucroTotal, lucroMes, receitaTotal,
            trafegoTotal, trafegoMes, lucroLiqTotal, lucroLiqMes, cplMedio, taxaConv,
            qtdEstoque, diasParaZerar, diasAtivo, tendencia, vend7, vend14, roi,
            contribMeta, anunciosUsados, pbNomes, totalLeads } = p;

        const corTendencia = tendencia > 10 ? 'var(--green)' : tendencia < -10 ? 'var(--red)' : '#ffc107';
        const emojiTend    = tendencia > 10 ? '↑' : tendencia < -10 ? '↓' : '→';
        const corEstoque   = diasParaZerar === null ? 'var(--text-dim)' : diasParaZerar <= 7 ? 'var(--red)' : diasParaZerar <= 15 ? '#ffc107' : 'var(--green)';
        const precoVenda   = parseFloat(prod.precoVenda) || 0;
        const custoUnit    = parseFloat(prod.precoCusto||prod.custoDireto||0) + Object.values(prod.custos||{}).reduce((s,v)=>s+(parseFloat(v)||0),0) + (parseFloat(prod.comissao)||0);
        const margemPct    = precoVenda > 0 ? ((precoVenda-custoUnit)/precoVenda*100) : 0;

        return `
                <div class="form-section" style="margin-bottom:16px;${idx===0?'border-color:rgba(0,230,118,0.3);':''}" >

                    <!-- Header do produto -->
                    <div style="display:grid;grid-template-columns:${prod.foto?'80px ':''} 1fr auto;gap:16px;align-items:start;margin-bottom:16px;padding-bottom:14px;border-bottom:1px solid var(--border);">
                        ${prod.foto?`<img src="${prod.foto}" style="width:80px;height:80px;border-radius:8px;object-fit:cover;">`:'' }
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                                <div style="font-size:16px;font-weight:700;color:var(--text-main);">${idx===0?'🏆 ':''}${prod.nome}</div>
                                <span style="font-size:11px;background:var(--green-bg);color:var(--green);padding:2px 8px;border-radius:10px;border:1px solid rgba(0,230,118,0.2);">${margemPct.toFixed(1)}% margem</span>
                                <span style="font-size:11px;color:${corTendencia};font-weight:700;">${emojiTend} ${Math.abs(tendencia).toFixed(0)}% vs semana anterior</span>
                            </div>
                            <div style="font-size:12px;color:var(--text-muted);">
                                R$ ${custoUnit.toFixed(0)} custo · R$ ${precoVenda.toFixed(0)} venda · ${diasAtivo} dias em operação
                            </div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:22px;font-weight:700;color:${lucroLiqTotal>=0?'var(--green)':'var(--red)'};font-family:JetBrains Mono,monospace;">R$ ${lucroLiqTotal.toFixed(0)}</div>
                            <div style="font-size:11px;color:var(--text-dim);">lucro líquido total</div>
                        </div>
                    </div>

                    <!-- Grid de KPIs do produto -->
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:14px;">
                        ${[
                    { l:'Vendas total',     v: totalVendido+' un',         c:'var(--blue)' },
                    { l:'Vendas este mês',  v: vendidoMes+' un',           c:'var(--blue)' },
                    { l:'Receita total',    v:'R$ '+receitaTotal.toFixed(0),c:'var(--text-main)' },
                    { l:'Lucro bruto',      v:'R$ '+lucroTotal.toFixed(0),  c:'var(--green)' },
                    { l:'Lucro mês',        v:'R$ '+lucroMes.toFixed(0),    c:'var(--green)' },
                    { l:'Tráfego total',    v:'R$ '+trafegoTotal.toFixed(0),c:'#ffc107' },
                    { l:'Tráfego mês',      v:'R$ '+trafegoMes.toFixed(0),  c:'#ffc107' },
                    { l:'Lucro líq. total', v:'R$ '+lucroLiqTotal.toFixed(0),c:lucroLiqTotal>=0?'var(--green)':'var(--red)' },
                    { l:'CPL médio',        v: cplMedio?'R$ '+cplMedio.toFixed(2):'—', c: cplMedio?cplMedio<=2?'var(--green)':cplMedio<=5?'#ffc107':'var(--red)':'var(--text-dim)' },
                    { l:'Taxa conversão',   v: taxaConv?taxaConv.toFixed(1)+'%':'—', c: taxaConv?taxaConv>=5?'var(--green)':'var(--red)':'var(--text-dim)' },
                    { l:'ROI real',         v: roi.toFixed(0)+'%',          c: roi>=30?'var(--green)':roi>=0?'#ffc107':'var(--red)' },
                    { l:'Total leads',      v: totalLeads,                  c:'var(--blue)' },
                ].map(k=>`
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                                <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px;">${k.l}</div>
                                <div style="font-size:15px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                            </div>`).join('')}
                    </div>

                    <!-- Estoque + Velocidade + Meta + Tendência -->
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">Estoque atual</div>
                            <div style="font-size:22px;font-weight:700;color:${qtdEstoque<=3?'var(--red)':qtdEstoque<=10?'#ffc107':'var(--green)'};font-family:JetBrains Mono,monospace;">${qtdEstoque}</div>
                            <div style="font-size:10px;color:var(--text-dim);">unidades</div>
                        </div>
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">Zera em</div>
                            <div style="font-size:22px;font-weight:700;color:${corEstoque};font-family:JetBrains Mono,monospace;">${diasParaZerar !== null ? diasParaZerar+'d' : '—'}</div>
                            <div style="font-size:10px;color:var(--text-dim);">${diasParaZerar!==null?(diasParaZerar<=7?'⚠️ Repor urgente':diasParaZerar<=15?'Atenção':'OK'):'Sem vendas'}</div>
                        </div>
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">Tendência 7d</div>
                            <div style="font-size:22px;font-weight:700;color:${corTendencia};font-family:JetBrains Mono,monospace;">${emojiTend} ${Math.abs(tendencia).toFixed(0)}%</div>
                            <div style="font-size:10px;color:var(--text-dim);">${vend7} vs ${vend14} un</div>
                        </div>
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">Contrib. meta</div>
                            <div style="font-size:22px;font-weight:700;color:${contribMeta>=100?'var(--green)':contribMeta>=50?'#ffc107':'var(--red)'};font-family:JetBrains Mono,monospace;">${contribMeta.toFixed(0)}%</div>
                            <div style="background:var(--bg-hover);border-radius:3px;height:4px;margin-top:4px;">
                                <div style="width:${Math.min(contribMeta,100)}%;background:${contribMeta>=100?'var(--green)':contribMeta>=50?'#ffc107':'var(--red)'};height:100%;border-radius:3px;"></div>
                            </div>
                        </div>
                    </div>

                    <!-- Anúncios + Playbooks -->
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                        <div>
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📢 Anúncios utilizados</div>
                            ${anunciosUsados.length > 0
                        ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">${anunciosUsados.map(a=>`<span style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:4px 10px;border-radius:20px;font-size:11px;">${a}</span>`).join('')}</div>`
                        : `<span style="font-size:12px;color:var(--text-dim);">Nenhum anúncio vinculado ainda</span>`}
                        </div>
                        <div>
                            <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📋 Playbooks utilizados</div>
                            ${pbNomes.length > 0
                        ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">${pbNomes.map(n=>`<span style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);color:var(--green);padding:4px 10px;border-radius:20px;font-size:11px;">${n}</span>`).join('')}</div>`
                        : `<span style="font-size:12px;color:var(--text-dim);">Nenhum playbook vinculado ainda</span>`}
                        </div>
                    </div>
                </div>`;
    }).join('')}`;

    el.innerHTML = html;
}
