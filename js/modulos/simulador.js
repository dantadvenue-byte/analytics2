// Simulador de meta, comparativo de lojas e evolução

function calcularSimulador() {
    const meta      = parseFloat(document.getElementById('simMeta')?.value)     || 0;
    const prodId    = document.getElementById('simProduto')?.value;
    const cpl       = parseFloat(document.getElementById('simCpl')?.value)      || 0;
    const conv      = parseFloat(document.getElementById('simConversao')?.value) || 0;
    const el        = document.getElementById('sim-resultado');
    if (!el || meta <= 0) { if(el) el.innerHTML=''; return; }

    const produtos  = _ler('produtos') || [];
    const prod      = produtos.find(p => p.id == prodId);

    const lucroUnit = prod ? (parseFloat(prod.precoVenda)||0) - (parseFloat(prod.precoCusto||prod.custoDireto)||0) : 0;
    const unidades  = lucroUnit > 0 ? Math.ceil(meta / lucroUnit) : 0;
    const leads     = conv > 0 && unidades > 0 ? Math.ceil(unidades / (conv/100)) : 0;
    const adsBudget = cpl > 0 && leads > 0 ? leads * cpl : 0;
    const receita   = prod ? unidades * (parseFloat(prod.precoVenda)||0) : 0;
    const proLabore = meta * 0.30;

    el.innerHTML = `
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-top:4px;">
                <div style="font-size:11px;color:var(--purple-light);text-transform:uppercase;font-weight:700;letter-spacing:0.5px;margin-bottom:12px;">Para lucrar R$ ${meta.toLocaleString('pt-BR')} você precisa:</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                    ${[
                { icon:'📦', label:'Unidades a vender', v: unidades > 0 ? `${unidades} un` : '—', c:'var(--blue)' },
                { icon:'💬', label:'Leads necessários',  v: leads > 0 ? `${leads.toLocaleString('pt-BR')} leads` : '—', c:'var(--purple-light)' },
                { icon:'📢', label:'Orçamento de ads',   v: adsBudget > 0 ? `R$ ${adsBudget.toLocaleString('pt-BR',{minimumFractionDigits:0})}` : '—', c:'var(--yellow)' },
                { icon:'💰', label:'Receita bruta',      v: receita > 0 ? `R$ ${receita.toLocaleString('pt-BR',{minimumFractionDigits:0})}` : '—', c:'var(--text-main)' },
                { icon:'💜', label:'Pró-labore (30%)',   v: `R$ ${proLabore.toLocaleString('pt-BR',{minimumFractionDigits:0})}`, c:'#ffc107' },
                { icon:'📈', label:'Taxa de conversão',  v: conv > 0 ? `${conv}%` : '—', c:'var(--green-light)' },
            ].map(k=>`
                    <div style="background:var(--bg-hover);border-radius:8px;padding:10px;display:flex;align-items:center;gap:8px;">
                        <span style="font-size:16px;">${k.icon}</span>
                        <div>
                            <div style="font-size:10px;color:var(--text-muted);">${k.label}</div>
                            <div style="font-size:15px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                        </div>
                    </div>`).join('')}
                </div>
                ${!prod ? `<div style="margin-top:10px;font-size:11px;color:var(--text-muted);">⚠️ Selecione um produto base para ver unidades e receita.</div>` : ''}
            </div>`;
}
// ═══════════════════════════════════════════════════
// COMPARATIVO DE LOJAS
// ═══════════════════════════════════════════════════
function renderComparativoLojas() {
    const el      = document.getElementById('comp-lojas-content');
    if (!el) return;
    const lojas   = (_ler('lojas') || []);
    const vendas  = (_ler('vendas') || []);
    const produtos= _ler('produtos') || [];
    const metricas= _ler('metricas') || [];
    if (!lojas.length) { el.innerHTML = '<div class="no-data">Cadastre lojas para ver o comparativo</div>'; return; }

    const mesAtual = new Date().toISOString().slice(0,7);
    const dados = lojas.map(loja => {
        const prodLoja = produtos.filter(p => String(p.loja) === String(loja.id));
        const nomesProd = prodLoja.map(p => p.nome);
        const vendasMes = vendas.filter(v => v.data?.startsWith(mesAtual) && nomesProd.includes(v.produtoNome));
        const metLoja  = metricas.filter(m => m.loja == loja.id || (m.loja == loja.nome));
        const traf     = metLoja.reduce((s,m)=>s+(m.trafego||0),0);
        const leads    = metLoja.reduce((s,m)=>s+(m.etapas?.[0]||0),0);
        const unid     = vendasMes.reduce((s,v)=>s+(v.quantidade||0),0);
        const lucro    = vendasMes.reduce((s,v)=>s+(v.lucroTotal||0),0);
        const receita  = vendasMes.reduce((s,v)=>s+((v.precoFinal||0)*(v.quantidade||0)),0);
        const cpl      = leads > 0 ? traf/leads : 0;
        return { loja, unid, lucro, receita, cpl, leads };
    }).sort((a,b) => b.lucro - a.lucro);

    const maxLucro = Math.max(...dados.map(d=>d.lucro), 1);

    el.innerHTML = dados.map((d, i) => {
        const medal = i===0?'🥇':i===1?'🥈':i===2?'🥉':'';
        const pct = (d.lucro/maxLucro)*100;
        return `
                <div style="margin-bottom:12px;padding:12px;background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <div style="font-size:13px;font-weight:700;color:var(--text-main);">${medal} ${d.loja.nome}</div>
                        <div style="font-size:14px;font-weight:700;color:var(--green-light);font-family:JetBrains Mono,monospace;">R$ ${d.lucro.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:4px;height:8px;margin-bottom:8px;">
                        <div style="width:${pct.toFixed(0)}%;background:${i===0?'var(--green-light)':'var(--purple-light)'};height:100%;border-radius:4px;"></div>
                    </div>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:11px;">
                        <div style="text-align:center;"><div style="color:var(--text-muted);">Receita</div><div style="font-weight:600;color:var(--blue);">R$ ${d.receita.toFixed(0)}</div></div>
                        <div style="text-align:center;"><div style="color:var(--text-muted);">Vendas</div><div style="font-weight:600;color:var(--text-main);">${d.unid} un</div></div>
                        <div style="text-align:center;"><div style="color:var(--text-muted);">CPL</div><div style="font-weight:600;color:${d.cpl>0&&d.cpl<=2?'var(--green-light)':d.cpl<=5?'var(--yellow)':'var(--red)'};">${d.cpl>0?'R$ '+d.cpl.toFixed(2):'—'}</div></div>
                    </div>
                </div>`;
    }).join('');
}
// ═══════════════════════════════════════════════════
// HISTÓRICO DE EVOLUÇÃO
// ═══════════════════════════════════════════════════
function renderEvolucao() {
    const meses  = parseInt(document.getElementById('evolPeriodo')?.value) || 12;
    const vendas = (_ler('vendas') || []);
    const metricas = _ler('metricas') || [];

    const labels = [], dadosFat = [], dadosLucro = [], dadosCpl = [];
    const hoje = new Date();

    for (let i = meses-1; i >= 0; i--) {
        const d = new Date(hoje.getFullYear(), hoje.getMonth()-i, 1);
        const mes = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
        labels.push(d.toLocaleString('pt-BR',{month:'short',year:'2-digit'}));

        const vendasMes  = vendas.filter(v => v.data?.startsWith(mes));
        const metMes     = metricas.filter(m => m.data?.startsWith(mes));
        const fat        = vendasMes.reduce((s,v)=>s+((v.precoFinal||0)*(v.quantidade||0)),0);
        const lucro      = vendasMes.reduce((s,v)=>s+(v.lucroTotal||0),0);
        const traf       = metMes.reduce((s,m)=>s+(m.trafego||0),0);
        const leads      = metMes.reduce((s,m)=>s+(m.etapas?.[0]||0),0);
        dadosFat.push(fat);
        dadosLucro.push(lucro);
        dadosCpl.push(leads > 0 ? parseFloat((traf/leads).toFixed(2)) : 0);
    }

    const ctx = document.getElementById('chart-evolucao');
    if (!ctx) return;
    if (ctx._chart) ctx._chart.destroy();
    ctx._chart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [
                { label: 'Faturamento', data: dadosFat, backgroundColor: 'rgba(59,130,246,0.4)', borderColor: '#3b82f6', borderWidth: 1.5, borderRadius: 4 },
                { label: 'Lucro', data: dadosLucro, backgroundColor: 'rgba(16,185,129,0.5)', borderColor: '#10b981', borderWidth: 1.5, borderRadius: 4 },
                { label: 'CPL (R$)', data: dadosCpl, type: 'line', yAxisID: 'y2', borderColor: '#f59e0b', backgroundColor: 'transparent', borderWidth: 2, pointRadius: 3, tension: 0.3 },
            ]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { labels: { color: '#64748b', font: { size: 11 } } } },
            scales: {
                x: { ticks: { color: '#64748b', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
                y: { ticks: { color: '#64748b', font: { size: 10 }, callback: v => 'R$'+v.toLocaleString('pt-BR') }, grid: { color: 'rgba(255,255,255,0.04)' } },
                y2: { position: 'right', ticks: { color: '#f59e0b', font: { size: 10 }, callback: v => 'R$'+v }, grid: { display: false } }
            }
        }
    });

    // KPIs resumo
    const totalFat   = dadosFat.reduce((s,v)=>s+v,0);
    const totalLucro = dadosLucro.reduce((s,v)=>s+v,0);
    const melhorMes  = Math.max(...dadosLucro);
    const cplMedio   = dadosCpl.filter(v=>v>0).reduce((s,v,_,a)=>s+v/a.length,0);
    const elKpis = document.getElementById('evol-kpis');
    if (elKpis) elKpis.innerHTML = [
        { l:`Faturamento ${meses}m`,  v:`R$ ${totalFat.toLocaleString('pt-BR',{minimumFractionDigits:0})}`,   c:'var(--blue)' },
        { l:`Lucro ${meses}m`,        v:`R$ ${totalLucro.toLocaleString('pt-BR',{minimumFractionDigits:0})}`, c:'var(--green-light)' },
        { l:'Melhor mês (lucro)',     v:`R$ ${melhorMes.toLocaleString('pt-BR',{minimumFractionDigits:0})}`,  c:'var(--purple-light)' },
        { l:'CPL médio histórico',   v: cplMedio>0?`R$ ${cplMedio.toFixed(2)}`:'—',                           c: cplMedio>0&&cplMedio<=2?'var(--green-light)':cplMedio<=5?'var(--yellow)':'var(--red)' },
    ].map(k=>`
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px;">${k.l}</div>
                    <div style="font-size:16px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                </div>`).join('');
}
