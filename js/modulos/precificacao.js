// Calculadora de preço

// ═══════════════════════════════════════════════════
// CALCULADORA DE PRECIFICAÇÃO
// ═══════════════════════════════════════════════════
function togglePrecSocio()  { document.getElementById('prec-socio-pct-group').style.display  = document.getElementById('precSociedade')?.value  === 'solo' ? 'none' : 'block'; }
function togglePrecSocio2() { document.getElementById('prec-socio-pct-group2').style.display = document.getElementById('precSociedade2')?.value === 'solo' ? 'none' : 'block'; }
function preencherPrecificacao() { _preencherPrec('precProduto','precCusto','precCpl'); }
function preencherPrecificacao2() { _preencherPrec('precProduto2','precCusto2','precCpl2'); calcularPrecificacao2(); }
function _preencherPrec(selId, custoId, cplId) {
    const sel = document.getElementById(selId);
    if (!sel?.value) return;
    const produtos = _ler('produtos') || [];
    const metricas = _ler('metricas') || [];
    const prod = produtos.find(p => p.id == sel.value);
    if (!prod) return;
    const elCusto = document.getElementById(custoId);
    if (elCusto) elCusto.value = parseFloat(prod.precoCusto || prod.custoDireto || 0).toFixed(2);
    // CPL médio do produto
    const metProd = metricas.filter(m => m.produto === prod.nome);
    const traf = metProd.reduce((s,m) => s+(m.trafego||0), 0);
    const leads = metProd.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const elCpl = document.getElementById(cplId);
    if (elCpl && leads > 0) elCpl.value = (traf/leads).toFixed(2);
}
function calcularPrecificacao()  { _calcularPrec('precCusto','precCustosAdic','precCpl','precSociedade','precSocioPct','prec-resultado'); }
function calcularPrecificacao2() { _calcularPrec('precCusto2','precCustosAdic2','precCpl2','precSociedade2','precSocioPct2','prec-resultado2'); }
function _calcularPrec(custoId, adicId, cplId, socId, pctId, resultId) {
    const custo    = parseFloat(document.getElementById(custoId)?.value)   || 0;
    const adic     = parseFloat(document.getElementById(adicId)?.value)    || 0;
    const cpl      = parseFloat(document.getElementById(cplId)?.value)     || 0;
    const soc      = document.getElementById(socId)?.value || 'solo';
    const socPct   = parseFloat(document.getElementById(pctId)?.value)     || 50;
    const el       = document.getElementById(resultId);
    if (!el || custo <= 0) { if(el) el.innerHTML=''; return; }

    const custoBase = custo + adic + cpl;

    // Função que calcula o lucro líquido considerando sociedade
    const calcLucro = (preco, tipo, pct) => {
        const lucroB = preco - custoBase;
        if (tipo === 'solo') return lucroB;
        if (tipo === 'negocio') { // sócio divide tudo: receita e custo
            const minhaReceita = preco * (1 - pct/100);
            const meuCusto     = custoBase * (1 - pct/100);
            return minhaReceita - meuCusto;
        }
        // sócio só no lucro
        return lucroB * (1 - pct/100);
    };

    // Preços sugeridos: mínimo (30%), ideal (50%), premium (70% margem)
    const calcPreco = (margemAlvo) => {
        if (soc === 'negocio') return custoBase / (1 - margemAlvo) / (1 - socPct/100) * (1 - socPct/100) + custoBase * socPct/100;
        if (soc === 'lucro')   return custoBase + (custoBase * margemAlvo / (1 - margemAlvo)) / (1 - socPct/100);
        return custoBase / (1 - margemAlvo);
    };

    const precoMin   = calcPreco(0.30);
    const precoIdeal = calcPreco(0.50);
    const precoPrem  = calcPreco(0.65);

    // Preços psicológicos
    const psi = p => Math.ceil(p/10)*10 - 1; // ex: 1499, 2499

    const lucroMin   = calcLucro(precoMin, soc, socPct);
    const lucroIdeal = calcLucro(precoIdeal, soc, socPct);
    const lucroPrem  = calcLucro(precoPrem, soc, socPct);
    const proMin     = lucroMin * 0.30;
    const proIdeal   = lucroIdeal * 0.30;
    const proPrem    = lucroPrem * 0.30;

    const socLabel = soc === 'solo' ? '👤 Solo' : soc === 'negocio' ? `🏢 Sócio ${socPct}% negócio` : `💰 Sócio ${socPct}% lucro`;

    el.innerHTML = `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px;">
                    <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📊 Base de cálculo · ${socLabel}</div>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;font-size:11px;">
                        <div><span style="color:var(--text-muted);">Custo produto</span><br><strong style="color:var(--text-main);">R$ ${custo.toFixed(2)}</strong></div>
                        <div><span style="color:var(--text-muted);">Custos adicionais</span><br><strong style="color:var(--text-main);">R$ ${adic.toFixed(2)}</strong></div>
                        <div><span style="color:var(--text-muted);">CPL estimado</span><br><strong style="color:var(--text-main);">R$ ${cpl.toFixed(2)}</strong></div>
                    </div>
                    <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border);font-size:12px;font-weight:700;color:var(--text-main);">
                        Custo total base: <span style="color:var(--red);font-family:JetBrains Mono,monospace;">R$ ${custoBase.toFixed(2)}</span>
                    </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
                    ${[
                { label:'🟡 Mínimo', preco:precoMin, psi:psi(precoMin), lucro:lucroMin, pro:proMin, cor:'var(--yellow)', margem:30 },
                { label:'🟢 Ideal', preco:precoIdeal, psi:psi(precoIdeal), lucro:lucroIdeal, pro:proIdeal, cor:'var(--green-light)', margem:50 },
                { label:'💎 Premium', preco:precoPrem, psi:psi(precoPrem), lucro:lucroPrem, pro:proPrem, cor:'var(--purple-light)', margem:65 },
            ].map(p => `
                    <div style="background:${p.cor}10;border:1px solid ${p.cor}30;border-radius:10px;padding:14px;text-align:center;">
                        <div style="font-size:12px;font-weight:700;color:${p.cor};margin-bottom:8px;">${p.label}</div>
                        <div style="font-size:22px;font-weight:800;color:var(--text-main);font-family:JetBrains Mono,monospace;">R$ ${Math.ceil(p.preco)}</div>
                        <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;">Psicológico: R$ ${p.psi.toLocaleString('pt-BR')}</div>
                        <div style="font-size:10px;background:var(--bg-hover);border-radius:6px;padding:6px;margin-top:4px;">
                            <div style="color:var(--green-light);">Lucro meu: R$ ${p.lucro.toFixed(0)}</div>
                            <div style="color:var(--yellow);">Pró-labore: R$ ${p.pro.toFixed(0)}</div>
                            <div style="color:var(--text-muted);">Margem: ${p.margem}%</div>
                        </div>
                    </div>`).join('')}
                </div>`;
}
