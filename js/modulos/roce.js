// Retorno sobre o capital (ROCE)

// ═══════════════════════════════════════════════════
// ROCE — Return on Capital Employed por Negócio
// ROCE = EBIT / Capital Empregado × 100
// EBIT  = Receita − Custos de mercadoria − Despesas operacionais
// Capital Empregado = Estoque (custo) + Capital injetado cadastrado
// ═══════════════════════════════════════════════════

function calcularROCENegocios(diasFiltro, mesKey) {
    const hoje      = new Date(); hoje.setHours(23,59,59,999);
    let corte;
    // Se veio mesKey (YYYY-MM), usa limites do m\u00eas
    if (mesKey && /^\d{4}-\d{2}$/.test(mesKey)) {
        const [ano, mes] = mesKey.split('-').map(Number);
        corte = new Date(ano, mes - 1, 1, 0, 0, 0, 0);
        hoje.setTime(new Date(ano, mes, 0, 23, 59, 59, 999).getTime());
    } else {
        corte = new Date(); corte.setDate(corte.getDate() - diasFiltro);
    }
    const lojas     = _ler('lojas')      || [];
    const produtos  = _ler('produtos')   || [];
    const vendas    = _ler('vendas')      || [];
    const estoque   = _ler('estoque')     || {};
    const movs      = _ler('fin-movs')    || [];
    const caixas    = _ler('fin-caixas')  || [];
    const obrig     = _ler('fin-obrigacoes') || [];

    // Agrupar produtos por loja
    const prodPorLoja = {};
    produtos.forEach(p => {
        const lid = String(p.loja || p.lojaId || '');
        if (!prodPorLoja[lid]) prodPorLoja[lid] = [];
        prodPorLoja[lid].push(p);
    });

    // Caixas por loja
    const caixaPorLoja = {};
    caixas.filter(c => c.lojaId).forEach(c => {
        const lid = String(c.lojaId);
        if (!caixaPorLoja[lid]) caixaPorLoja[lid] = [];
        caixaPorLoja[lid].push(c);
    });

    // Movimentações por caixa
    const movPorCaixa = {};
    movs.forEach(m => {
        const cid = String(m.caixaId || '');
        if (!movPorCaixa[cid]) movPorCaixa[cid] = [];
        movPorCaixa[cid].push(m);
    });

    const resultado = [];

    // Para cada loja
    lojas.forEach(loja => {
        const lid = String(loja.id);
        const prods = prodPorLoja[lid] || [];

        // ── RECEITA BRUTA (vendas no período) ──
        // Vincula venda a loja usando EXATAMENTE a mesma lógica da aba Vendas:
        //  - Se v.produtoId tem loja no map → conta pela loja do produto
        //  - Senão, se v.caixaId tem loja no map → conta pela loja do caixa
        // Ver _finAgruparVendasPorLoja pra referência.
        const caixasDaLojaSet = new Set((caixaPorLoja[lid] || []).map(c => String(c.id)));
        // Pré-indexar produto→loja e caixa→loja (uma vez por loja, ok)
        const _prodLoja = {};
        produtos.forEach(p => {
            const pl = p.loja || p.lojaId;
            if (pl) _prodLoja[String(p.id)] = String(pl);
        });
        const _caixaLoja = {};
        caixas.forEach(c => { if (c.lojaId) _caixaLoja[String(c.id)] = String(c.lojaId); });

        const vendasLoja = vendas.filter(v => {
            const dv = new Date(v.data);
            if (dv < corte || dv > hoje) return false;
            // Descobre em qual loja essa venda entra
            let vLoja = null;
            if (v.produtoId && _prodLoja[String(v.produtoId)]) {
                vLoja = _prodLoja[String(v.produtoId)];
            } else if (v.caixaId && _caixaLoja[String(v.caixaId)]) {
                vLoja = _caixaLoja[String(v.caixaId)];
            }
            return vLoja === lid;
        });
        const receitaBruta    = vendasLoja.reduce((s, v) => s + ((parseFloat(v.precoFinal)||0) * (parseInt(v.quantidade)||1)), 0);
        const custoProdutos   = vendasLoja.reduce((s, v) => s + ((parseFloat(v.custoUnitario)||0) * (parseInt(v.quantidade)||1)), 0);
        const lucroVendas     = vendasLoja.reduce((s, v) => {
            var lt = parseFloat(v.lucroTotal);
            if (isNaN(lt)) lt = ((parseFloat(v.precoFinal)||0) - (parseFloat(v.custoUnitario)||0)) * (parseInt(v.quantidade)||1);
            return s + lt;
        }, 0);

        // ── DESPESAS OPERACIONAIS ──
        // Regra: só sa\u00edda categorizada como 'custo' (n\u00e3o investimento em mercadoria)
        // + vinculada a esta loja (via m.lojaId OU via caixa exclusivo da loja)
        const caixasLoja = caixaPorLoja[lid] || [];
        const caixaIds   = new Set(caixasLoja.map(c => String(c.id)));
        let despesasOp   = 0;
        const despesasPorCategoria = {};
        movs.forEach(m => {
            if (m.tipo !== 'saida') return;
            const dm = new Date(m.data || m.criadoEm);
            if (dm < corte || dm > hoje) return;
            // NUNCA contar investimento em mercadoria como despesa
            if ((m.tipoSaida || 'custo') === 'investimento') return;
            // Categorias que N\u00c3O s\u00e3o despesa operacional (incluindo estoque/investimento/empr\u00e9stimo)
            const catNaoDespesa = ['venda','transferencia','retirada','retirada_lucro','prolabore','lucro','centralizador','estoque','investimento','emprestimo_saida','emprestimo_entrada'];
            if (catNaoDespesa.includes(m.categoria)) return;
            // Descri\u00e7\u00f5es que indicam retirada, saque, empr\u00e9stimo interno, transfer\u00eancia
            const descLower = (m.descricao || '').toLowerCase();
            if (descLower.includes('centralizador') || descLower.includes('lucro ') || descLower.startsWith('lucro') || descLower.includes('retirada')) return;
            const reNaoDespesa = /(saque|saquei|saque lucro|lucro transferido|empr[ée]stimo (para|pra)|troca por esp[ée]cie|ajuste de valor|acerto|transfer[eê]ncia|transferi|abater cart[ãa]o|adiantei do cart[ãa]o)/i;
            if (reNaoDespesa.test(descLower)) return;

            // Vincular \u00e0 loja: m.lojaId explicito OU caixa da loja
            const temLojaVinculada = m.lojaId != null && m.lojaId !== '';
            if (temLojaVinculada) {
                if (String(m.lojaId) !== lid) return; // \u00e9 de outra loja
            } else {
                // Sem lojaId: s\u00f3 conta se o caixa for exclusivo desta loja
                if (!caixaIds.has(String(m.caixaId))) return;
            }

            despesasOp += m.valor || 0;
            const cat = m.categoria || m.descricao?.split(' ')[0] || 'Outros';
            despesasPorCategoria[cat] = (despesasPorCategoria[cat] || 0) + (m.valor || 0);
        });
        // Receitas extras: modelo canonico n\u00e3o soma nada al\u00e9m de vendas
        const receitasExtra = 0;

        // ── EBIT / Lucro l\u00edquido operacional ──
        // Modelo canonico: s\u00f3 vendas menos custo dos vendidos menos despesas
        const ebit = lucroVendas - despesasOp;

        // ── CAPITAL EMPREGADO ──
        // 1. Estoque atual (quantidade × custo)
        let capitalEstoque = 0;
        prods.forEach(p => {
            const est = estoque[String(p.id)];
            const qtd = est?.quantidade || 0;
            const custo = parseFloat(p.precoCusto || p.custoDireto) || 0;
            capitalEstoque += qtd * custo;
        });

        // 2. Capital injetado = saldo inicial dos caixas da loja
        const capitalInjetado = caixasLoja.reduce((s, c) => s + (parseFloat(c.saldoInicial) || 0), 0);

        // 3. Obrigações da loja (dívidas reduzem capital disponível)
        const dividasLoja = obrig
            .filter(o => caixaIds.has(String(o.caixaId || '')) && !o.quitada)
            .reduce((s, o) => s + Math.max((o.valor || 0) - (o.pago || 0), 0), 0);

        const capitalEmpregado = capitalEstoque + capitalInjetado;

        // ── ROCE ──
        const roce = capitalEmpregado > 0
            ? (ebit / capitalEmpregado) * 100
            : null;

        // ── MARGEM ──
        const margem = receitaBruta > 0 ? (lucroVendas / receitaBruta) * 100 : 0;
        const giro   = capitalEmpregado > 0 ? receitaBruta / capitalEmpregado : 0;

        // ── HISTÓRICO MENSAL para tendência ──
        // Usa a mesma lógica (produto→loja OU caixa→loja), sem restrição de período
        const vendasLojaTodas = vendas.filter(v => {
            let vLoja = null;
            if (v.produtoId && _prodLoja[String(v.produtoId)]) {
                vLoja = _prodLoja[String(v.produtoId)];
            } else if (v.caixaId && _caixaLoja[String(v.caixaId)]) {
                vLoja = _caixaLoja[String(v.caixaId)];
            }
            return vLoja === lid;
        });
        const meses = {};
        vendasLojaTodas.forEach(v => {
            const mes = (v.data || '').slice(0, 7);
            if (!mes) return;
            if (!meses[mes]) meses[mes] = { receita: 0, lucro: 0, custo: 0 };
            var qtd = parseInt(v.quantidade) || 1;
            var fat = (parseFloat(v.precoFinal) || 0) * qtd;
            var custo = (parseFloat(v.custoUnitario) || 0) * qtd;
            var lucro = parseFloat(v.lucroTotal);
            if (isNaN(lucro)) lucro = fat - custo;
            meses[mes].receita += fat;
            meses[mes].lucro   += lucro;
            meses[mes].custo   += custo;
        });
        const historico = Object.entries(meses)
            .sort(([a],[b]) => a.localeCompare(b))
            .slice(-6)
            .map(([mes, d]) => ({ mes, ...d,
                roce: capitalEmpregado > 0 ? (d.lucro / capitalEmpregado) * 100 : 0
            }));

        resultado.push({
            loja, lid,
            receitaBruta, custoProdutos, lucroVendas,
            despesasOp, receitasExtra, ebit,
            capitalEstoque, capitalInjetado, dividasLoja, capitalEmpregado,
            roce, margem, giro,
            qtdVendas: vendasLoja.length,
            despesasPorCategoria,
            historico,
            prods,
            caixasLoja,
        });
    });

    // ── EMPRÉSTIMOS COMO NEGÓCIO VIRTUAL ──
    const emps = _ler('fin-emprestimos') || [];
    if (emps.length > 0) {
        // Nome configurável (padrão: "Empréstimos")
        const configEmp = _ler('emp-config') || {};
        const nomeEmp = configEmp.nomeNegocio || 'Empréstimos';

        // Faturamento = juros recebidos no período
        //  - Pagamentos normais: proporção juros/(principal+juros) × valor pago
        //  - Rolagem: juros integrais foram "recebidos" pra virar novo empréstimo
        let empFaturamento = 0;
        let empCMV = 0;             // juros que você pagou pra quem te emprestou (proporcional)
        let empDespesasOp = 0;      // despesas com lojaId=_emprestimos
        let empResultadoPerdas = 0; // lucros/prejuízos de perdas de penhora
        let empQtdOperacoes = 0;    // vendas equivalentes (recebimentos + perdas)
        let empPrincipalAberto = 0; // capital = principal em aberto (vigentes + próx + vencidos)

        emps.forEach(function(e){
            var totalDevido = (parseFloat(e.valor)||0) + (parseFloat(e.jurosTotal)||0);
            var pctJuros    = totalDevido > 0 ? (parseFloat(e.jurosTotal)||0) / totalDevido : 0;

            // Juros que VOCÊ paga se pegou dinheiro emprestado (spread)
            var jurosCustoAno = ((parseFloat(e.taxaPegou)||0) / 100);
            var diasPeriodo = _empDiasEntre(e.dataEmprestimo, e.dataVencimento);
            var mesesPeriodo = diasPeriodo / 30;
            var jurosCustoTotal = (parseFloat(e.valor)||0) * jurosCustoAno * mesesPeriodo;

            // Pagamentos no período
            (e.pagamentos || []).forEach(function(p){
                if (!p.data) return;
                var dp = new Date(p.data + (String(p.data).length === 10 ? 'T12:00:00' : ''));
                if (dp < corte || dp > hoje) return;
                var valorPago = parseFloat(p.valor)||0;
                var jurosDoPag = valorPago * pctJuros;
                empFaturamento += jurosDoPag;
                empQtdOperacoes++;
            });

            // CMV (juros pagos a quem emprestou) — proporção do que já foi recebido
            var recebido = _empTotalRecebido(e);
            if (recebido > 0 && jurosCustoTotal > 0) {
                var pctRec = recebido / totalDevido;
                empCMV += jurosCustoTotal * pctRec;
            }

            // Perda de penhora
            if (e.status === 'perdido' && e.dataPerda) {
                var dPerda = new Date(e.dataPerda + 'T12:00:00');
                if (dPerda >= corte && dPerda <= hoje) {
                    empResultadoPerdas += parseFloat(e.perdaResultado)||0;
                    empQtdOperacoes++;
                }
            }

            // Capital em aberto: só empréstimos ativos (não pago, não perdido)
            var st = _empCalcStatus(e);
            if (st !== 'pago' && st !== 'perdido') {
                empPrincipalAberto += parseFloat(e.valor)||0;
            }
        });

        // Despesas operacionais com lojaId = '_emprestimos'
        movs.forEach(function(m){
            if (m.tipo !== 'saida') return;
            if ((m.tipoSaida || 'custo') === 'investimento') return;
            var dm = new Date(m.data || m.criadoEm);
            if (dm < corte || dm > hoje) return;
            if (String(m.lojaId) !== '_emprestimos') return;
            empDespesasOp += parseFloat(m.valor)||0;
        });

        var empLucroBruto = empFaturamento - empCMV;
        var empEbit = empLucroBruto - empDespesasOp + empResultadoPerdas;
        var empMargem = empFaturamento > 0 ? (empEbit / empFaturamento * 100) : 0;
        var empRoce = empPrincipalAberto > 0 ? (empEbit / empPrincipalAberto * 100) : null;

        var lojaVirtual = { id: '_emprestimos', nome: nomeEmp, cidade: 'operação financeira' };

        resultado.push({
            lid: '_emprestimos',
            loja: lojaVirtual,
            receitaBruta: empFaturamento,
            custoProdutos: empCMV,
            lucroVendas: empLucroBruto,
            despesasOp: empDespesasOp,
            ebit: empEbit,
            margem: empMargem,
            capitalEmpregado: empPrincipalAberto,
            roce: empRoce,
            giro: empPrincipalAberto > 0 ? empFaturamento / empPrincipalAberto : 0,
            qtdVendas: empQtdOperacoes,
            historico: [],
            prods: [],
            caixasLoja: [],
            isEmprestimos: true,     // flag pro card diferenciar
        });
    }

    // Ordenar por ROCE (nulls ao fim)
    return resultado.sort((a, b) => {
        if (a.roce === null && b.roce === null) return 0;
        if (a.roce === null) return 1;
        if (b.roce === null) return -1;
        return b.roce - a.roce;
    });
}
function renderROCE() {
    // Popular seletor de m\u00eas (\u00faltimos 12 meses) uma vez
    const selMes = document.getElementById('roceMesFiltro');
    if (selMes && selMes.options.length <= 1) {
        const nomes = ['Janeiro','Fevereiro','Mar\u00e7o','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
        const hj = new Date();
        let opts = '<option value="">— por per\u00edodo —</option>';
        for (let i = 0; i < 12; i++) {
            const d = new Date(hj.getFullYear(), hj.getMonth() - i, 1);
            const key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
            const lbl = nomes[d.getMonth()] + ' ' + d.getFullYear() + (i===0 ? ' (m\u00eas atual)' : '');
            opts += '<option value="' + key + '">' + lbl + '</option>';
        }
        selMes.innerHTML = opts;
    }

    const mesKey = document.getElementById('roceMesFiltro')?.value || '';
    const dias   = parseInt(document.getElementById('rocePeriodo')?.value || 90);
    const dados  = calcularROCENegocios(dias, mesKey);

    if (!dados.length) {
        ['roce-ranking','roce-tabela','roce-recomendacao'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = '<div class="no-data">Nenhuma loja cadastrada ainda.</div>';
        });
        return;
    }

    _renderROCERanking(dados);
    _renderROCETabela(dados);
    _renderROCERecomendacao(dados);
}
function _corROCE(roce) {
    if (roce === null) return 'var(--text-dim)';
    if (roce >= 30)  return 'var(--green)';
    if (roce >= 10)  return 'var(--yellow)';
    if (roce >= 0)   return '#f97316'; // laranja
    return 'var(--red)';
}
function _labelROCE(roce) {
    if (roce === null) return { txt: 'Sem dados', cor: 'var(--text-dim)' };
    if (roce >= 30)  return { txt: '🟢 Excelente', cor: 'var(--green)' };
    if (roce >= 15)  return { txt: '🔵 Bom',       cor: 'var(--blue)'  };
    if (roce >= 5)   return { txt: '🟡 Regular',   cor: 'var(--yellow)' };
    if (roce >= 0)   return { txt: '🟠 Fraco',     cor: '#f97316' };
    return { txt: '🔴 Negativo', cor: 'var(--red)' };
}
function _renderROCERanking(dados) {
    const el = document.getElementById('roce-ranking');
    if (!el) return;
    const melhor = dados[0]?.roce;

    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:14px;">' +
    dados.map((d, i) => {
        const roceStr  = d.roce !== null ? d.roce.toFixed(1) + '%' : '—';
        const label    = _labelROCE(d.roce);
        const cor      = _corROCE(d.roce);
        const barW     = melhor > 0 && d.roce !== null ? Math.max(0, Math.min(100, (d.roce / melhor) * 100)) : 0;
        const tendencia = d.historico.length >= 2
            ? (d.historico.at(-1).roce > d.historico.at(-2).roce ? '↑' : d.historico.at(-1).roce < d.historico.at(-2).roce ? '↓' : '→')
            : '';
        const tendCor  = tendencia === '↑' ? 'var(--green)' : tendencia === '↓' ? 'var(--red)' : 'var(--text-dim)';

        // Ranking com medalhas + posição
        const rankIcon = i === 0 ? '🏆' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
        const rankNum  = '#' + (i+1);
        const rankStr  = rankIcon ? rankIcon + ' ' + rankNum + ' ' : rankNum + ' ';

        // Cor do lucro líq
        const lucroCor = d.ebit >= 0 ? 'var(--green)' : 'var(--red)';
        const lucroSinal = d.ebit >= 0 ? '+' : '';

        return `<div class="form-section" style="padding:16px;cursor:pointer;transition:border-color 0.2s;${d.isEmprestimos ? 'border-color:rgba(245,158,11,0.30);' : ''}" onclick="verDetalheROCE('${d.lid}')" onmouseover="this.style.borderColor='var(--purple)'" onmouseout="this.style.borderColor='${d.isEmprestimos ? 'rgba(245,158,11,0.30)' : 'var(--border)'}'">
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:12px;">
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:13px;font-weight:700;color:var(--text-main);display:flex;align-items:center;gap:6px;">${rankStr}${d.isEmprestimos ? '🤝 ' : ''}${d.loja.nome}${d.isEmprestimos ? '<span onclick="event.stopPropagation();empEditarNomeROCE()" title="Editar nome" style="font-size:10px;color:#7a7a96;cursor:pointer;padding:2px 6px;background:rgba(255,255,255,0.03);border-radius:4px;">✏️</span>' : ''}</div>
                            <div style="font-size:11px;color:var(--text-dim);margin-top:2px;">
                                ${d.loja.cidade ? d.loja.cidade + ' · ' : ''}${d.qtdVendas} ${d.isEmprestimos ? (d.qtdVendas === 1 ? 'operação' : 'operações') : (d.qtdVendas === 1 ? 'venda' : 'vendas')}
                            </div>
                        </div>
                        <div style="text-align:right;flex-shrink:0;">
                            <div style="font-size:26px;font-weight:900;color:${cor};line-height:1;">${roceStr}</div>
                            <div style="font-size:11px;font-weight:700;color:${label.cor};">${label.txt} ${tendencia ? `<span style="color:${tendCor};font-size:14px;">${tendencia}</span>` : ''}</div>
                        </div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:4px;height:6px;margin-bottom:12px;">
                        <div style="width:${barW}%;background:${cor};height:100%;border-radius:4px;transition:width 0.5s;"></div>
                    </div>
                    <!-- Linha 1: 3 KPIs (Faturamento / CMV / Lucro bruto) -->
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;text-align:center;margin-bottom:6px;">
                        <div style="background:var(--bg-surface);border-radius:8px;padding:7px 5px;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.05em;">💰 Faturamento</div>
                            <div style="font-size:12px;font-weight:700;color:var(--text-main);margin-top:2px;">R$ ${_fmt(d.receitaBruta)}</div>
                        </div>
                        <div style="background:var(--bg-surface);border-radius:8px;padding:7px 5px;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.05em;">📦 CMV</div>
                            <div style="font-size:12px;font-weight:700;color:#ffc107;margin-top:2px;">R$ ${_fmt(d.custoProdutos)}</div>
                        </div>
                        <div style="background:var(--bg-surface);border-radius:8px;padding:7px 5px;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.05em;">📈 L. bruto</div>
                            <div style="font-size:12px;font-weight:700;color:${d.lucroVendas >= 0 ? 'var(--green)' : 'var(--red)'};margin-top:2px;">R$ ${_fmt(d.lucroVendas)}</div>
                        </div>
                    </div>
                    <!-- Linha 2: 2 KPIs (Despesas + Lucro líq destacado) -->
                    <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:6px;text-align:center;">
                        <div style="background:var(--bg-surface);border-radius:8px;padding:7px 5px;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.05em;">💸 Despesas</div>
                            <div style="font-size:12px;font-weight:700;color:var(--red);margin-top:2px;">R$ ${_fmt(d.despesasOp)}</div>
                        </div>
                        <div style="background:${d.ebit >= 0 ? 'rgba(0,230,118,0.06)' : 'rgba(255,77,77,0.06)'};border:1px solid ${d.ebit >= 0 ? 'rgba(0,230,118,0.25)' : 'rgba(255,77,77,0.25)'};border-radius:8px;padding:7px 8px;">
                            <div style="font-size:9px;color:${lucroCor};text-transform:uppercase;letter-spacing:0.05em;font-weight:700;">💎 Lucro líquido</div>
                            <div style="font-size:14px;font-weight:900;color:${lucroCor};margin-top:2px;">${lucroSinal}R$ ${_fmt(d.ebit)}</div>
                        </div>
                    </div>
                    ${_renderMetasAcoesNoCard(d.lid)}
                    <div style="text-align:center;margin-top:10px;font-size:11px;color:var(--purple-light);">👆 Clique para ver detalhes</div>
                </div>`;
    }).join('') + '</div>';
}
// ─── Renderiza bloco de Meta+Ações dentro do card do ROCE ───
function _renderMetasAcoesNoCard(lojaId) {
    var metas = _ler('metas-lojas') || {};
    var acoes = _ler('acoes-lojas') || {};
    var metaObj = metas[String(lojaId)] || {};
    var metaQtd   = parseInt(metaObj.unidades || metaObj.meta) || 0;
    var metaFat   = parseFloat(metaObj.faturamento) || 0;
    var metaLucro = parseFloat(metaObj.lucro) || 0;
    var acoesLoja = acoes[String(lojaId)] || [];
    var contAc = _metasContarAcoes(lojaId);

    var temAlgumaMeta = metaQtd > 0 || metaFat > 0 || metaLucro > 0;
    if (!temAlgumaMeta && acoesLoja.length === 0) return '';

    var html = '<div style="margin-top:10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:10px;padding:10px 12px;">';

    if (temAlgumaMeta) {
        var prog = _metasCalcularProgresso(lojaId);
        var ritmoQtd   = _metasRitmo(prog.qtd, metaQtd);
        var ritmoFat   = _metasRitmo(prog.faturamento, metaFat);
        var ritmoLucro = _metasRitmo(prog.lucroBruto, metaLucro);

        // Escolher a meta PRINCIPAL para exibir com barra grande
        // Prioridade: lucro > faturamento > qtd
        var metaP, valP, ritmoP, iconeP, labelP, isMoedaP;
        if (metaLucro > 0) {
            metaP = metaLucro; valP = prog.lucroBruto; ritmoP = ritmoLucro;
            iconeP = '💎'; labelP = 'Lucro bruto'; isMoedaP = true;
        } else if (metaFat > 0) {
            metaP = metaFat; valP = prog.faturamento; ritmoP = ritmoFat;
            iconeP = '💰'; labelP = 'Faturamento'; isMoedaP = true;
        } else {
            metaP = metaQtd; valP = prog.qtd; ritmoP = ritmoQtd;
            iconeP = '🔢'; labelP = 'Vendas'; isMoedaP = false;
        }
        var pctP = Math.min(100, (valP / metaP) * 100);
        var corP = ritmoP ? ritmoP.cor : '#7a7a96';
        var fmtValP = isMoedaP ? 'R$ ' + Math.round(valP).toLocaleString('pt-BR') : String(valP);
        var fmtMetaP = isMoedaP ? 'R$ ' + Math.round(metaP).toLocaleString('pt-BR') : String(metaP);

        // Barra principal
        html +=
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;margin-bottom:4px;">' +
                '<span style="color:#b4b4cc;">' + iconeP + ' ' + labelP + ': <b style="color:#fff;font-family:JetBrains Mono,monospace;">' + fmtValP + '/' + fmtMetaP + '</b></span>' +
                (ritmoP ? '<span style="color:' + corP + ';font-weight:700;font-size:9px;text-transform:uppercase;letter-spacing:0.04em;">' + ritmoP.icone + ' ' + ritmoP.status + '</span>' : '') +
            '</div>' +
            '<div style="height:5px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                '<div style="height:100%;background:' + corP + ';border-radius:99px;width:' + pctP + '%;box-shadow:0 0 5px ' + corP + ';"></div>' +
            '</div>';

        // Chips secundários (as outras 2 metas se existirem)
        var chips = [];
        if (metaQtd > 0 && labelP !== 'Vendas') {
            var corC = ritmoQtd ? ritmoQtd.cor : '#7a7a96';
            chips.push('<span style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);padding:2px 7px;border-radius:5px;font-size:9px;color:' + corC + ';font-family:JetBrains Mono,monospace;font-weight:700;">🔢 ' + prog.qtd + '/' + metaQtd + '</span>');
        }
        if (metaFat > 0 && labelP !== 'Faturamento') {
            var corC = ritmoFat ? ritmoFat.cor : '#7a7a96';
            var fmtFatReal = 'R$ ' + Math.round(prog.faturamento).toLocaleString('pt-BR');
            var fmtFatMeta = 'R$ ' + Math.round(metaFat).toLocaleString('pt-BR');
            chips.push('<span style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);padding:2px 7px;border-radius:5px;font-size:9px;color:' + corC + ';font-family:JetBrains Mono,monospace;font-weight:700;">💰 ' + fmtFatReal + '/' + fmtFatMeta + '</span>');
        }
        if (metaLucro > 0 && labelP !== 'Lucro bruto') {
            var corC = ritmoLucro ? ritmoLucro.cor : '#7a7a96';
            var fmtLuReal = 'R$ ' + Math.round(prog.lucroBruto).toLocaleString('pt-BR');
            var fmtLuMeta = 'R$ ' + Math.round(metaLucro).toLocaleString('pt-BR');
            chips.push('<span style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);padding:2px 7px;border-radius:5px;font-size:9px;color:' + corC + ';font-family:JetBrains Mono,monospace;font-weight:700;">💎 ' + fmtLuReal + '/' + fmtLuMeta + '</span>');
        }
        if (chips.length > 0) {
            html += '<div style="display:flex;gap:5px;margin-top:6px;flex-wrap:wrap;">' + chips.join('') + '</div>';
        }
    }

    // Ações (chip)
    if (acoesLoja.length > 0) {
        var corAcoes = _metasCorAcoes(contAc.pct);
        html += '<div style="margin-top:' + (temAlgumaMeta ? '8' : '0') + 'px;display:flex;justify-content:space-between;align-items:center;font-size:10px;">' +
            '<span style="color:#b4b4cc;">✅ Ações: <b style="color:' + corAcoes + ';font-family:JetBrains Mono,monospace;">' + contAc.feitas + '/' + contAc.total + '</b></span>' +
            '<span onclick="event.stopPropagation();_metasToggleDrilldownCard(event, \'' + lojaId + '\')" style="color:' + corAcoes + ';font-weight:700;font-size:9px;cursor:pointer;text-transform:uppercase;letter-spacing:0.04em;">Ver ações ▾</span>' +
        '</div>' +
        '<div id="metas-drill-' + lojaId + '" style="display:none;margin-top:8px;padding-top:8px;border-top:1px dotted rgba(255,255,255,0.06);">' +
            acoesLoja.map(function(a){
                var chave = _metasMesChave(lojaId);
                var checkAll = _ler('acoes-check') || {};
                var feita = !!(checkAll[chave] && checkAll[chave][a.id]);
                return '<div style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:11px;" onclick="event.stopPropagation();">' +
                    '<input type="checkbox" ' + (feita ? 'checked' : '') + ' onchange="event.stopPropagation();metasToggleAcao(\'' + lojaId + '\', \'' + a.id + '\')" style="cursor:pointer;accent-color:#34d399;flex-shrink:0;">' +
                    '<span style="color:' + (feita ? '#7a7a96' : '#e4e4ea') + ';' + (feita ? 'text-decoration:line-through;' : '') + '">' + a.texto + '</span>' +
                '</div>';
            }).join('') +
        '</div>';
    }

    html += '</div>';
    return html;
}
function _metasToggleDrilldownCard(event, lojaId) {
    event.stopPropagation();
    var d = document.getElementById('metas-drill-' + lojaId);
    if (!d) return;
    d.style.display = d.style.display === 'none' ? 'block' : 'none';
}
function verDetalheROCE(lid) {
    const dias  = parseInt(document.getElementById('rocePeriodo')?.value || 90);
    const mesKey = document.getElementById('roceMesFiltro')?.value || '';
    const dados = calcularROCENegocios(dias, mesKey);
    const d     = dados.find(x => x.lid === lid);
    if (!d) return;

    const el = document.getElementById('roce-detalhe');
    if (!el) return;
    el.style.display = 'block';
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const cor  = _corROCE(d.roce);
    const roceStr = d.roce !== null ? d.roce.toFixed(2) + '%' : '—';

    // Decomposição: ROCE = Margem × Giro (DuPont simplificado)
    const margemStr = d.margem.toFixed(1) + '%';
    const giroStr   = d.giro.toFixed(2) + 'x';

    // Principais despesas
    const topDespesas = Object.entries(d.despesasPorCategoria)
        .sort(([,a],[,b]) => b - a).slice(0, 5);

    // Tendência mensal
    const trendHTML = d.historico.length >= 2
        ? d.historico.map((h, i) => {
            const prev = i > 0 ? d.historico[i-1].roce : h.roce;
            const delta = h.roce - prev;
            const deltaCor = delta > 0 ? 'var(--green)' : delta < 0 ? 'var(--red)' : 'var(--text-dim)';
            const barH = Math.max(4, Math.min(60, Math.abs(h.roce) * 1.5));
            return `<div style="flex:1;text-align:center;">
                        <div style="font-size:10px;color:${deltaCor};font-weight:700;margin-bottom:2px;">${delta > 0 ? '↑' : delta < 0 ? '↓' : '→'}${Math.abs(delta).toFixed(1)}%</div>
                        <div style="background:${_corROCE(h.roce)};height:${barH}px;border-radius:3px;margin:0 2px;"></div>
                        <div style="font-size:9px;color:var(--text-dim);margin-top:3px;">${h.mes.slice(5)}</div>
                        <div style="font-size:10px;font-weight:700;color:${_corROCE(h.roce)};">${h.roce.toFixed(1)}%</div>
                    </div>`;
        }).join('')
        : '<div style="font-size:12px;color:var(--text-dim);">Histórico insuficiente (mínimo 2 meses)</div>';

    // Diagnóstico automático
    const diagnosticos = [];
    if (d.roce !== null && d.roce < 10)  diagnosticos.push({ ico: '⚠️', txt: 'ROCE abaixo de 10% — retorno baixo. Considere reduzir capital parado ou aumentar margem.', cor: 'var(--yellow)' });
    if (d.roce !== null && d.roce < 0)   diagnosticos.push({ ico: '🚨', txt: 'ROCE negativo — o negócio está destruindo capital. Ação imediata necessária.', cor: 'var(--red)' });
    if (d.margem < 15)  diagnosticos.push({ ico: '📉', txt: `Margem de ${d.margem.toFixed(1)}% está baixa. Revise preços de venda ou custos dos produtos.`, cor: 'var(--yellow)' });
    if (d.giro < 0.5 && d.capitalEmpregado > 0) diagnosticos.push({ ico: '📦', txt: `Giro de capital de ${d.giro.toFixed(2)}x está lento. Muito capital parado em estoque.`, cor: 'var(--yellow)' });
    if (d.despesasOp > d.lucroVendas * 0.5) diagnosticos.push({ ico: '💸', txt: `Despesas operacionais (R$ ${_fmt(d.despesasOp)}) consomem mais de 50% do lucro bruto.`, cor: 'var(--red)' });
    if (d.capitalEstoque > d.capitalInjetado * 2 && d.capitalInjetado > 0) diagnosticos.push({ ico: '⚖️', txt: 'Estoque representa mais de 2x o capital injetado — risco de capital imobilizado.', cor: 'var(--yellow)' });
    if (diagnosticos.length === 0 && d.roce !== null && d.roce >= 20) diagnosticos.push({ ico: '✅', txt: `ROCE de ${roceStr} está excelente! Negócio eficiente — bom candidato para receber mais capital.`, cor: 'var(--green)' });

    el.innerHTML = `
            <div class="form-section" style="margin-bottom:16px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:8px;">
                    <div>
                        <div style="font-size:16px;font-weight:800;color:var(--text-main);">🔍 ${d.loja.nome} — Análise ROCE</div>
                        <div style="font-size:12px;color:var(--text-dim);">Últimos ${dias === 999 ? 'todo período' : dias + ' dias'}</div>
                    </div>
                    <button onclick="document.getElementById('roce-detalhe').style.display='none'" class="btn-secondary" style="font-size:11px;padding:6px 12px;">✕ Fechar</button>
                </div>

                <!-- KPIs principais -->
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px;margin-bottom:20px;">
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">ROCE</div>
                        <div style="font-size:28px;font-weight:900;color:${cor};">${roceStr}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Margem</div>
                        <div style="font-size:22px;font-weight:800;color:${d.margem >= 20 ? 'var(--green)' : d.margem >= 10 ? 'var(--yellow)' : 'var(--red)'};">${margemStr}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Giro Capital</div>
                        <div style="font-size:22px;font-weight:800;color:${d.giro >= 1 ? 'var(--green)' : 'var(--yellow)'};">${giroStr}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Receita Bruta</div>
                        <div style="font-size:18px;font-weight:800;color:var(--text-main);">R$ ${_fmt(d.receitaBruta)}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">EBIT</div>
                        <div style="font-size:18px;font-weight:800;color:${d.ebit >= 0 ? 'var(--green)' : 'var(--red)'};">R$ ${_fmt(d.ebit)}</div>
                    </div>
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Capital Empregado</div>
                        <div style="font-size:18px;font-weight:800;color:var(--blue);">R$ ${_fmt(d.capitalEmpregado)}</div>
                    </div>
                </div>

                <!-- Decomposição DuPont -->
                <div style="background:var(--bg-hover);border:1px solid rgba(124,58,237,0.2);border-radius:10px;padding:14px;margin-bottom:16px;">
                    <div style="font-size:11px;font-weight:700;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">🔬 Decomposição DuPont — Por que o ROCE é ${roceStr}?</div>
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;font-weight:700;">
                        <div style="background:var(--bg-surface);border-radius:8px;padding:10px 14px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-dim);margin-bottom:2px;">ROCE</div>
                            <div style="color:${cor};font-size:18px;">${roceStr}</div>
                        </div>
                        <div style="color:var(--text-dim);font-size:18px;">=</div>
                        <div style="background:var(--bg-surface);border-radius:8px;padding:10px 14px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-dim);margin-bottom:2px;">Margem EBIT</div>
                            <div style="color:var(--blue);font-size:18px;">${(d.receitaBruta > 0 ? (d.ebit/d.receitaBruta*100) : 0).toFixed(1)}%</div>
                        </div>
                        <div style="color:var(--text-dim);font-size:18px;">×</div>
                        <div style="background:var(--bg-surface);border-radius:8px;padding:10px 14px;text-align:center;">
                            <div style="font-size:10px;color:var(--text-dim);margin-bottom:2px;">Giro do Capital</div>
                            <div style="color:var(--purple-light);font-size:18px;">${giroStr}</div>
                        </div>
                    </div>
                    <div style="margin-top:10px;font-size:12px;color:var(--text-muted);">
                        Para aumentar o ROCE você pode: <strong style="color:var(--text-main);">aumentar a margem</strong> (subir preços ou reduzir custos) ou <strong style="color:var(--text-main);">acelerar o giro</strong> (vender mais com o mesmo capital).
                    </div>
                </div>

                <!-- Composição do capital -->
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">💼 Composição do Capital</div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">Estoque (custo)</span><span style="font-weight:700;">R$ ${_fmt(d.capitalEstoque)}</span></div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">Capital injetado</span><span style="font-weight:700;">R$ ${_fmt(d.capitalInjetado)}</span></div>
                        ${d.dividasLoja > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--red);">Dívidas pendentes</span><span style="font-weight:700;color:var(--red);">−R$ ${_fmt(d.dividasLoja)}</span></div>` : ''}
                        <div style="border-top:1px solid var(--border);margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;"><span>Total</span><span style="color:var(--blue);">R$ ${_fmt(d.capitalEmpregado)}</span></div>
                    </div>
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">📊 DRE Simplificada</div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">Receita bruta</span><span style="font-weight:700;">R$ ${_fmt(d.receitaBruta)}</span></div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">(-) Custo mercadoria</span><span style="font-weight:700;color:var(--red);">−R$ ${_fmt(d.custoProdutos)}</span></div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">= Lucro bruto</span><span style="font-weight:700;">R$ ${_fmt(d.lucroVendas)}</span></div>
                        <div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:12px;"><span style="color:var(--text-muted);">(-) Despesas op.</span><span style="font-weight:700;color:var(--red);">−R$ ${_fmt(d.despesasOp)}</span></div>
                        <div style="border-top:1px solid var(--border);margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;font-size:13px;font-weight:700;"><span>EBIT</span><span style="color:${d.ebit >= 0 ? 'var(--green)' : 'var(--red)'};">R$ ${_fmt(d.ebit)}</span></div>
                    </div>
                </div>

                <!-- Tendência mensal -->
                ${d.historico.length >= 2 ? `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:16px;">
                    <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:12px;">📈 Tendência do ROCE (últimos ${d.historico.length} meses)</div>
                    <div style="display:flex;align-items:flex-end;gap:4px;height:80px;">${trendHTML}</div>
                </div>` : ''}

                <!-- Top despesas -->
                ${topDespesas.length ? `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:16px;">
                    <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:10px;">💸 Maiores Despesas Operacionais</div>
                    ${topDespesas.map(([cat, val]) => `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                        <span style="font-size:12px;color:var(--text-muted);">${cat}</span>
                        <div style="display:flex;align-items:center;gap:8px;">
                            <div style="width:80px;background:var(--bg-hover);border-radius:3px;height:6px;"><div style="width:${topDespesas[0][1] > 0 ? (val/topDespesas[0][1]*100) : 0}%;background:var(--red);height:100%;border-radius:3px;"></div></div>
                            <span style="font-size:12px;font-weight:700;color:var(--red);min-width:60px;text-align:right;">R$ ${_fmt(val)}</span>
                        </div>
                    </div>`).join('')}
                </div>` : ''}

                <!-- Diagnósticos -->
                ${diagnosticos.length ? `
                <div style="margin-bottom:4px;">
                    <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">🩺 Diagnóstico Automático</div>
                    ${diagnosticos.map(d => `<div style="background:${d.cor}10;border:1px solid ${d.cor}30;border-radius:8px;padding:10px 12px;margin-bottom:6px;font-size:12px;color:var(--text-main);">${d.ico} ${d.txt}</div>`).join('')}
                </div>` : ''}
            </div>`;
}
function _renderROCETabela(dados) {
    const el = document.getElementById('roce-tabela');
    if (!el) return;
    el.innerHTML = `
            <div class="form-section" style="padding:0;overflow:hidden;">
                <div style="padding:14px 16px;border-bottom:1px solid var(--border);font-size:13px;font-weight:700;color:var(--text-main);">📋 Comparativo entre Negócios</div>
                <div style="overflow-x:auto;">
                <table style="width:100%;border-collapse:collapse;font-size:12px;">
                    <thead>
                        <tr style="background:var(--bg-hover);">
                            <th style="padding:10px 14px;text-align:left;color:var(--text-muted);font-weight:600;">Negócio</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">Receita</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">EBIT</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">Margem</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">Capital</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">Giro</th>
                            <th style="padding:10px 14px;text-align:right;color:var(--text-muted);font-weight:600;">ROCE</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${dados.map((d, i) => {
                    const cor = _corROCE(d.roce);
                    return `<tr style="border-top:1px solid var(--border);cursor:pointer;" onclick="verDetalheROCE('${d.lid}')" onmouseover="this.style.background='var(--bg-hover)'" onmouseout="this.style.background=''">
                                <td style="padding:10px 14px;font-weight:600;color:var(--text-main);">${i===0?'🥇 ':i===1?'🥈 ':i===2?'🥉 ':''}${d.loja.nome}</td>
                                <td style="padding:10px 14px;text-align:right;">R$ ${_fmt(d.receitaBruta)}</td>
                                <td style="padding:10px 14px;text-align:right;color:${d.ebit>=0?'var(--green)':'var(--red)'};">R$ ${_fmt(d.ebit)}</td>
                                <td style="padding:10px 14px;text-align:right;color:${d.margem>=20?'var(--green)':d.margem>=10?'var(--yellow)':'var(--red)'};">${d.margem.toFixed(1)}%</td>
                                <td style="padding:10px 14px;text-align:right;color:var(--blue);">R$ ${_fmt(d.capitalEmpregado)}</td>
                                <td style="padding:10px 14px;text-align:right;">${d.giro.toFixed(2)}x</td>
                                <td style="padding:10px 14px;text-align:right;font-weight:800;color:${cor};">${d.roce !== null ? d.roce.toFixed(1)+'%' : '—'}</td>
                            </tr>`;
                }).join('')}
                    </tbody>
                </table>
                </div>
            </div>`;
}
function _renderROCERecomendacao(dados) {
    const el = document.getElementById('roce-recomendacao');
    if (!el) return;

    const comDados   = dados.filter(d => d.roce !== null && d.capitalEmpregado > 0);
    if (!comDados.length) { el.innerHTML = ''; return; }

    const melhor    = comDados[0];
    const pior      = comDados.at(-1);
    const mediaROCE = comDados.reduce((s,d) => s + d.roce, 0) / comDados.length;

    // Calcular quanto capital redistribuir aumentaria retorno total
    const totalCapital = comDados.reduce((s,d) => s + d.capitalEmpregado, 0);

    const rec = [];
    comDados.forEach(d => {
        if (d.roce >= 25)         rec.push({ tipo: 'investir', nome: d.loja.nome, msg: `ROCE de ${d.roce.toFixed(1)}% — ótimo retorno. Priorize investir mais capital aqui.` });
        else if (d.roce < 5 && d.capitalEmpregado > totalCapital * 0.1) rec.push({ tipo: 'reduzir', nome: d.loja.nome, msg: `ROCE de ${d.roce !== null ? d.roce.toFixed(1) : 0}% com capital significativo parado. Considere reduzir estoque e realocar.` });
        else if (d.giro < 0.3)    rec.push({ tipo: 'atencao', nome: d.loja.nome, msg: `Giro de ${d.giro.toFixed(2)}x — capital muito parado. Promova vendas ou liquide estoque antigo.` });
    });

    el.innerHTML = `
            <div class="form-section" style="margin-bottom:0;">
                <div style="font-size:13px;font-weight:700;color:var(--text-main);margin-bottom:14px;">🎯 Onde Investir Mais — Recomendação Automática</div>

                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:16px;">
                    <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--green);text-transform:uppercase;margin-bottom:4px;">🏆 Melhor ROCE</div>
                        <div style="font-size:14px;font-weight:800;color:var(--text-main);">${melhor.loja.nome}</div>
                        <div style="font-size:18px;font-weight:900;color:var(--green);">${melhor.roce.toFixed(1)}%</div>
                    </div>
                    <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--red);text-transform:uppercase;margin-bottom:4px;">⚠️ Menor ROCE</div>
                        <div style="font-size:14px;font-weight:800;color:var(--text-main);">${pior.loja.nome}</div>
                        <div style="font-size:18px;font-weight:900;color:${_corROCE(pior.roce)};">${pior.roce.toFixed(1)}%</div>
                    </div>
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">📊 Média Geral</div>
                        <div style="font-size:18px;font-weight:900;color:${_corROCE(mediaROCE)};">${mediaROCE.toFixed(1)}%</div>
                    </div>
                    <div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:10px;color:var(--blue);text-transform:uppercase;margin-bottom:4px;">💼 Capital Total</div>
                        <div style="font-size:18px;font-weight:900;color:var(--blue);">R$ ${_fmt(totalCapital)}</div>
                    </div>
                </div>

                ${rec.length ? `<div style="margin-bottom:4px;">
                    ${rec.map(r => {
                const cor = r.tipo === 'investir' ? 'var(--green)' : r.tipo === 'reduzir' ? 'var(--red)' : 'var(--yellow)';
                const ico = r.tipo === 'investir' ? '📈' : r.tipo === 'reduzir' ? '📉' : '⚠️';
                return `<div style="background:${cor}0D;border:1px solid ${cor}30;border-radius:8px;padding:10px 14px;margin-bottom:8px;">
                            <span style="font-weight:700;color:${cor};">${ico} ${r.nome}</span>
                            <span style="font-size:12px;color:var(--text-muted);"> — ${r.msg}</span>
                        </div>`;
            }).join('')}
                </div>` : `<div style="font-size:13px;color:var(--green);padding:8px;">✅ Todos os negócios estão com ROCE razoável. Continue monitorando mensalmente.</div>`}
            </div>`;
}
