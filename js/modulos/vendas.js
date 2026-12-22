// Registro, edição e exclusão de vendas


// ===== VENDAS =====
function atualizarSelectVendas() {
    const produtos = _ler('produtos') || [];
    const lojas    = (_ler('lojas') || []);
    const caixas   = _ler('fin-caixas') || [];

    // Popular select de lojas
    const selLoja = document.getElementById('vendaLoja');
    if (selLoja) {
        const val = selLoja.value;
        selLoja.innerHTML = '<option value="">-- Selecione a loja --</option>' +
            lojas.map(l => `<option value="${l.id}">${l.nome}</option>`).join('');
        if (val) selLoja.value = val;
    }

    // Popular select de caixa
    const selCaixa = document.getElementById('vendaCaixa');
    if (selCaixa) {
        const val = selCaixa.value;
        selCaixa.innerHTML = '<option value="">-- Detectar automaticamente --</option>' +
            caixas.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
        if (val) selCaixa.value = val;
    }
    try { vendaVendedoresCarregar(); } catch (_) {}

    // Se já tem loja selecionada, filtrar produtos
    const lojaId = selLoja?.value;
    const selProd = document.getElementById('vendaProduto');
    if (selProd) {
        const val = selProd.value;
        const filtrados = lojaId ? produtos.filter(p => String(p.loja) === String(lojaId)) : produtos;
        selProd.innerHTML = '<option value="">-- Selecione o produto --</option>' +
            filtrados.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
        if (val) selProd.value = val;
    }
}
// ---- v185: cliente do CRM e vendedor na venda do caixa ----
let _vendaVendCache = null, _vendaCliTimer = null;
async function vendaVendedoresCarregar() {
    const sel = document.getElementById('vendaVendedor');
    if (!sel || !window._sb) return;
    if (!_vendaVendCache) {
        try {
            const r = await window._sb.from('crm_usuarios').select('id,nome,email,ativo').order('nome');
            _vendaVendCache = (r.data || []).filter(u => u.ativo !== false);
        } catch (_) { _vendaVendCache = []; }
    }
    const atual = sel.value;
    sel.innerHTML = '<option value="">— Nenhum —</option>' + _vendaVendCache.map(u =>
        `<option value="${u.id}">${String(u.nome || u.email || '').replace(/[<>&"]/g, '')}</option>`).join('');
    if (atual) sel.value = atual;
}
function vendaClienteBuscar() {
    clearTimeout(_vendaCliTimer);
    _vendaCliTimer = setTimeout(async () => {
        const sel = document.getElementById('vendaCliente');
        const q = (document.getElementById('vendaClienteBusca')?.value || '').trim().replace(/[%,()*\\]/g, '');
        if (!sel || !window._sb) return;
        if (q.length < 2) { sel.innerHTML = '<option value="">— Nenhum —</option>'; return; }
        try {
            const r = await window._sb.from('crm_contatos').select('id,nome,telefone,negocio')
                .or(`nome.ilike.%${q}%,telefone.ilike.%${q}%`).limit(15);
            const l = r.data || [];
            sel.innerHTML = '<option value="">— Nenhum —</option>' + l.map(c =>
                `<option value="${c.id}" data-nome="${String(c.nome || '').replace(/[<>&"]/g, '')}">${String(c.nome || c.telefone || '').replace(/[<>&"]/g, '')}${c.telefone ? ' · ' + c.telefone : ''}${c.negocio ? ' · ' + String(c.negocio).replace(/[<>&"]/g, '') : ''}</option>`).join('');
            if (l.length === 1) sel.value = String(l[0].id);
        } catch (_) {}
    }, 300);
}
function vendaCrmExtras(prod, qtd) {
    const o = {};
    const selC = document.getElementById('vendaCliente');
    if (selC && selC.value) {
        o._crmContatoId = Number(selC.value);
        o._crmContatoNome = selC.options[selC.selectedIndex]?.dataset?.nome || selC.options[selC.selectedIndex]?.text || '';
    }
    const selV = document.getElementById('vendaVendedor');
    if (selV && selV.value) {
        o.vendedorId = selV.value;
        o.vendedorNome = selV.options[selV.selectedIndex]?.text || '';
        o.comissaoVendedor = (parseFloat(prod.comissao) || 0) * qtd;
    }
    return o;
}
async function vendaCrmClienteLivre(contatoId) {
    try {
        const r = await window._sb.from('vendas').select('id').filter('dados->>_crmContatoId', 'eq', String(contatoId)).limit(1);
        return !(r.data && r.data.length);
    } catch (_) { return true; }
}
async function vendaCrmVincular(venda, prod, qtd) {
    if (!venda.vendedorId && !venda._crmContatoId) return;
    try {
        const r = await window._sb.rpc('crm_venda_vincular_caixa', {
            p_id: Number(venda.id), p_contato: venda._crmContatoId || null,
            p_vendedor: venda.vendedorId || null, p_comissao_unit: venda.vendedorId ? (parseFloat(prod.comissao) || 0) : null
        });
        if (r.error) throw r.error;
    } catch (e) {
        console.warn('vincular venda ao CRM', e);
        alert('A venda foi registrada, mas não consegui ligar ao CRM/comissão: ' + (e.message || e) + '\nLigue depois na aba Vendas do CRM.');
    }
}
function filtrarProdutosPorLoja() {
    const lojaId   = document.getElementById('vendaLoja')?.value;
    const produtos = _ler('produtos') || [];
    const caixas   = _ler('fin-caixas') || [];
    const selProd  = document.getElementById('vendaProduto');
    const selCaixa = document.getElementById('vendaCaixa');

    // Filtrar produtos pela loja
    if (selProd) {
        const filtrados = lojaId ? produtos.filter(p => String(p.loja) === String(lojaId)) : produtos;
        selProd.innerHTML = '<option value="">-- Selecione o produto --</option>' +
            filtrados.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    }

    // Auto-selecionar caixa da loja
    if (selCaixa && lojaId) {
        const caixaLoja = caixas.find(c => String(c.lojaId) === String(lojaId));
        if (caixaLoja) selCaixa.value = caixaLoja.id;
        else selCaixa.value = '';
    }

    previewVenda();
}
function previewVenda() {
    const prodId  = document.getElementById('vendaProduto')?.value;
    const qtd     = parseInt(document.getElementById('vendaQuantidade')?.value) || 0;
    const preco   = parseFloat(document.getElementById('vendaPreco')?.value) || 0;
    const desconto= parseFloat(document.getElementById('vendaDesconto')?.value) || 0;
    const el      = document.getElementById('venda-preview');
    if (!el || !prodId || preco <= 0 || qtd <= 0) { if(el) el.style.display='none'; return; }

    const produtos = _ler('produtos') || [];
    const caixas   = _ler('fin-caixas') || [];
    const estoque  = _ler('estoque') || {};
    const obrigacoes = _ler('fin-obrigacoes') || [];
    const prod     = produtos.find(p => p.id == prodId);
    if (!prod) return;

    const custosAdicionais = Object.values(prod.custos || {}).reduce((s,v) => s+(parseFloat(v)||0), 0);
    const custoUnit  = (parseFloat(prod.precoCusto || prod.custoDireto) || 0) + custosAdicionais + (parseFloat(prod.comissao) || 0);
    const precoFinal = preco - desconto;
    const receita    = precoFinal * qtd;
    const custoReposicao = custoUnit * qtd;

    // Lucro bruto (após repor estoque)
    const lucroBruto = receita - custoReposicao;

    // CPL proporcional: pegar média das últimas métricas do produto
    const metricas = _ler('metricas') || [];
    const metricasProd = metricas.filter(m => m.produto === prod.nome || m.produto == prod.id);
    const totalTrafego = metricasProd.reduce((s,m) => s+(parseFloat(m.trafego)||0), 0);
    const totalLeads   = metricasProd.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const cplMedio     = totalLeads > 0 ? totalTrafego / totalLeads : 0;
    const custoAds     = cplMedio * qtd; // estimativa proporcional

    // Lucro líquido (após ads)
    const lucroLiq = Math.max(lucroBruto - custoAds, 0);

    // Distribuição
    const proLabore   = lucroLiq * 0.30;
    const setenta     = lucroLiq * 0.70;

    // Contas a pagar pendentes da loja
    const lojaId = document.getElementById('vendaLoja')?.value;
    const contasPendentes = obrigacoes.filter(o =>
        o.tipo === 'pagar' &&
        (o.pago || 0) < o.valor
    );
    const totalContasPendentes = contasPendentes.reduce((s,o) => s + Math.max(o.valor-(o.pago||0), 0), 0);
    const pagarContas = Math.min(setenta, totalContasPendentes);
    const lucroLivre  = Math.max(setenta - pagarContas, 0);

    // Divisão do lucro livre
    const paraEstoque    = lucroLivre * 0.70;
    const paraMelhorias  = lucroLivre * 0.20;
    const paraEmergencia = lucroLivre * 0.10;

    // Caixa detectado
    const caixaSelId = document.getElementById('vendaCaixa')?.value;
    const caixaAuto  = lojaId ? caixas.find(c => String(c.lojaId) === String(lojaId)) : null;
    const caixaFinal = caixaSelId ? caixas.find(c => c.id == caixaSelId) : caixaAuto;

    const chave      = Object.keys(estoque).find(k => String(k) === String(prod.id));
    const qtdAtual   = chave ? estoque[chave].quantidade : (prod.quantidade || 0);
    const qtdApos    = qtdAtual - qtd;

    document.getElementById('venda-preview-kpis').innerHTML = [
        { l:'Receita bruta',   v:`R$ ${receita.toFixed(2)}`,    c:'var(--blue)' },
        { l:'Lucro líquido',   v:`R$ ${lucroLiq.toFixed(2)}`,   c: lucroLiq>=0?'var(--green-light)':'var(--red)' },
        { l:'Pró-labore 30%',  v:`R$ ${proLabore.toFixed(2)}`,  c:'var(--yellow)' },
    ].map(k=>`
                <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;">${k.l}</div>
                    <div style="font-size:17px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                </div>`).join('');

    document.getElementById('venda-preview-acoes').innerHTML = `
                <!-- Linha 1: Caixa e estoque -->
                <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--bg-hover);border-radius:6px;">
                    <span style="color:${caixaFinal?'var(--green-light)':'var(--yellow)'};">${caixaFinal?'✅':'⚠️'}</span>
                    <span style="font-size:12px;color:var(--text-main);">${caixaFinal ? `Entrada de <strong>R$ ${receita.toFixed(2)}</strong> no caixa <strong>${caixaFinal.nome}</strong>` : 'Nenhum caixa detectado — selecione um acima'}</span>
                </div>
                <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;background:var(--bg-hover);border-radius:6px;">
                    <span style="color:${qtdApos>=0?'var(--green-light)':'var(--red)'};">${qtdApos>=0?'✅':'⚠️'}</span>
                    <span style="font-size:12px;color:var(--text-main);">Estoque: <strong>${qtdAtual}</strong> → <strong style="color:${qtdApos>=0?'var(--green-light)':'var(--red)'};">${qtdApos}</strong> un</span>
                </div>

                <!-- Distribuição do dinheiro -->
                <div style="margin-top:8px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                    <div style="font-size:10px;font-weight:700;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">💸 Como o dinheiro será distribuído</div>

                    <div style="display:flex;flex-direction:column;gap:5px;font-size:12px;">
                        <!-- Receita -->
                        <div style="display:flex;justify-content:space-between;padding:5px 8px;background:var(--bg-hover);border-radius:5px;">
                            <span style="color:var(--text-main);font-weight:600;">💰 Receita da venda</span>
                            <span style="color:var(--blue);font-family:JetBrains Mono,monospace;font-weight:700;">R$ ${receita.toFixed(2)}</span>
                        </div>
                        <!-- Repor estoque -->
                        <div style="display:flex;justify-content:space-between;padding:5px 8px 5px 20px;border-radius:5px;">
                            <span style="color:var(--text-muted);">(-) Custo total (produto + frete + comissão)</span>
                            <span style="color:var(--red);font-family:JetBrains Mono,monospace;">- R$ ${custoReposicao.toFixed(2)}</span>
                        </div>
                        <!-- Ads -->
                        <div style="display:flex;justify-content:space-between;padding:5px 8px 5px 20px;border-radius:5px;">
                            <span style="color:var(--text-muted);">(-) Tráfego pago (est. ${cplMedio>0?'CPL R$'+cplMedio.toFixed(2):'sem histórico'})</span>
                            <span style="color:var(--red);font-family:JetBrains Mono,monospace;">- R$ ${custoAds.toFixed(2)}</span>
                        </div>
                        <!-- Lucro líquido -->
                        <div style="display:flex;justify-content:space-between;padding:6px 8px;background:rgba(124,58,237,0.08);border:1px solid rgba(124,58,237,0.15);border-radius:5px;margin-top:2px;">
                            <span style="color:var(--purple-light);font-weight:700;">= Lucro líquido</span>
                            <span style="color:var(--purple-light);font-family:JetBrains Mono,monospace;font-weight:700;">R$ ${lucroLiq.toFixed(2)}</span>
                        </div>
                        <!-- Pró-labore -->
                        <div style="display:flex;justify-content:space-between;padding:5px 8px 5px 20px;border-radius:5px;">
                            <span style="color:var(--yellow);">(-) Pró-labore (30%)</span>
                            <span style="color:var(--yellow);font-family:JetBrains Mono,monospace;">R$ ${proLabore.toFixed(2)}</span>
                        </div>
                        <!-- 70% -->
                        <div style="display:flex;justify-content:space-between;padding:5px 8px;background:var(--bg-hover);border-radius:5px;">
                            <span style="color:var(--text-main);font-weight:600;">70% restante</span>
                            <span style="color:var(--text-main);font-family:JetBrains Mono,monospace;">R$ ${setenta.toFixed(2)}</span>
                        </div>
                        <!-- Contas a pagar -->
                        ${totalContasPendentes > 0 ? `
                        <div style="display:flex;justify-content:space-between;padding:5px 8px 5px 20px;border-radius:5px;">
                            <span style="color:var(--text-muted);">(-) Contas a pagar (${contasPendentes.length} pendente${contasPendentes.length>1?'s':''})</span>
                            <span style="color:var(--red);font-family:JetBrains Mono,monospace;">- R$ ${pagarContas.toFixed(2)}</span>
                        </div>` : ''}
                        <!-- Lucro livre -->
                        <div style="display:flex;justify-content:space-between;padding:6px 8px;background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:5px;margin-top:2px;">
                            <span style="color:var(--green-light);font-weight:700;">= Lucro livre</span>
                            <span style="color:var(--green-light);font-family:JetBrains Mono,monospace;font-weight:700;">R$ ${lucroLivre.toFixed(2)}</span>
                        </div>
                        <!-- Divisão do lucro livre -->
                        <div style="display:flex;gap:6px;margin-top:4px;">
                            <div style="flex:7;background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:var(--blue);font-weight:700;text-transform:uppercase;">📦 Estoque (70%)</div>
                                <div style="font-size:14px;font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">R$ ${paraEstoque.toFixed(0)}</div>
                            </div>
                            <div style="flex:2;background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:var(--purple-light);font-weight:700;text-transform:uppercase;">⚙️ Melhoria (20%)</div>
                                <div style="font-size:14px;font-weight:700;color:var(--purple-light);font-family:JetBrains Mono,monospace;">R$ ${paraMelhorias.toFixed(0)}</div>
                            </div>
                            <div style="flex:1;background:var(--yellow-bg);border:1px solid rgba(245,158,11,0.2);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:var(--yellow);font-weight:700;text-transform:uppercase;">🛡️ Emerg. (10%)</div>
                                <div style="font-size:14px;font-weight:700;color:var(--yellow);font-family:JetBrains Mono,monospace;">R$ ${paraEmergencia.toFixed(0)}</div>
                            </div>
                        </div>
                    </div>
                </div>`;

    el.style.display = 'block';
}
function atualizarCoresVenda() {
    const prodId = document.getElementById('vendaProduto').value;
    const estoque = _ler('estoque') || {};
    const cores = estoque[prodId]?.cores || {};
    const select = document.getElementById('vendaCor');
    // 2026.12.06.01: com cores em estoque, é preciso escolher a cor (o "sem cor" não tem unidades)
    const _comCor = Object.entries(cores).filter(([n, d]) => (parseInt(d && d.quantidade) || 0) > 0 && n.trim().toLowerCase() !== 'sem cor');
    select.innerHTML = _comCor.length ? '<option value="">— Escolha a cor —</option>' : '<option value="">Sem variação de cor</option>';
    (_comCor.length ? _comCor : Object.entries(cores)).forEach(([nome, dados]) => {
        const opt = document.createElement('option');
        opt.value = nome;
        opt.textContent = `${nome} (${dados.quantidade} em estoque)`;
        select.appendChild(opt);
    });
    _estPreencherCidades('vendaCidade', 'vendaCidadeBox', prodId, '', 'saida');
}
// ═══════════════════════════════════════════════════════════════
// VENDA LIVRE — venda simplificada sem vínculo com produto do estoque
// ═══════════════════════════════════════════════════════════════

function abrirModalVendaLivre() {
    var caixas = (_ler('fin-caixas') || []).filter(function(c){ return c.tipo !== '_pessoal' && c.tipo !== '_reserva'; });
    if (!caixas.length) {
        alert('⚠️ Cadastre pelo menos um caixa antes.\n\nVá em Financeiro → Contas e Caixas.');
        return;
    }
    var hoje = _hojeLocal();

    // Remover modal existente
    var prev = document.getElementById('venda-livre-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'venda-livre-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';

    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(16,185,129,0.25);border-radius:18px;padding:24px;width:100%;max-width:520px;margin:auto;box-shadow:0 0 60px rgba(16,185,129,0.15);">' +
            // Header
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;gap:14px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#7a7a96;text-transform:uppercase;letter-spacing:0.1em;font-weight:600;margin-bottom:4px;">⚡ VENDA LIVRE</div>' +
                    '<div style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.02em;">Registrar venda avulsa</div>' +
                    '<div style="font-size:12px;color:#b4b4cc;margin-top:2px;">Sem vínculo com estoque (consultorias, serviços, produtos externos)</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'venda-livre-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            // Nome/descrição
            '<div class="form-group" style="margin-bottom:12px;"><label>Descrição *</label>' +
                '<input type="text" id="vl-nome" placeholder="Ex: Consultoria, venda avulsa..." style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            // Preço, custo, data
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:12px;">' +
                '<div class="form-group"><label>💰 Preço (R$) *</label>' +
                    '<input type="number" id="vl-preco" min="0.01" step="0.01" oninput="_vlAtualizarLucro()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;font-weight:700;">' +
                '</div>' +
                '<div class="form-group"><label>📦 Custo (R$)</label>' +
                    '<input type="number" id="vl-custo" min="0" step="0.01" placeholder="0" oninput="_vlAtualizarLucro()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                '</div>' +
                '<div class="form-group"><label>📅 Data</label>' +
                    '<input type="date" id="vl-data" value="' + hoje + '" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                '</div>' +
            '</div>' +

            // Caixa
            '<div class="form-group" style="margin-bottom:12px;"><label>🏦 Caixa *</label>' +
                '<select id="vl-caixa" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                    caixas.map(function(c){ return '<option value="' + c.id + '">' + c.nome + '</option>'; }).join('') +
                '</select>' +
            '</div>' +

            // Preview do lucro
            '<div id="vl-preview" style="background:rgba(16,185,129,0.05);border:1px solid rgba(16,185,129,0.15);border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:12px;color:#b4b4cc;display:none;">' +
                '<div id="vl-preview-txt"></div>' +
            '</div>' +

            // Botões
            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'venda-livre-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="salvarVendaLivre()" style="flex:2;background:linear-gradient(135deg,#10b981,#14b8a6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">⚡ Registrar venda</button>' +
            '</div>' +
        '</div>';

    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('vl-nome')?.focus(); }, 100);
}
function _vlAtualizarLucro() {
    var preco = parseFloat(document.getElementById('vl-preco')?.value) || 0;
    var custo = parseFloat(document.getElementById('vl-custo')?.value) || 0;
    var preview = document.getElementById('vl-preview');
    var previewTxt = document.getElementById('vl-preview-txt');
    if (!preview || !previewTxt) return;
    if (preco > 0) {
        var lucro = preco - custo;
        var margem = preco > 0 ? (lucro / preco * 100) : 0;
        var corLucro = lucro >= 0 ? 'var(--green)' : 'var(--red)';
        previewTxt.innerHTML = '💎 <b style="color:#fff;">Lucro:</b> <b style="color:' + corLucro + ';font-family:JetBrains Mono,monospace;">R$ ' + lucro.toFixed(2) + '</b> · margem ' + margem.toFixed(1) + '%';
        preview.style.display = 'block';
    } else {
        preview.style.display = 'none';
    }
}
async function salvarVendaLivre() {
    var nome    = document.getElementById('vl-nome')?.value.trim();
    var preco   = parseFloat(document.getElementById('vl-preco')?.value) || 0;
    var custo   = parseFloat(document.getElementById('vl-custo')?.value) || 0;
    var data    = document.getElementById('vl-data')?.value;
    var caixaId = document.getElementById('vl-caixa')?.value;

    if (!nome) { alert('Informe uma descrição'); return; }
    if (preco <= 0) { alert('Preço deve ser maior que zero'); return; }
    if (!data) { alert('Informe a data'); return; }
    if (!caixaId) { alert('Selecione o caixa'); return; }

    var lucro = preco - custo;

    // 1. Criar venda
    var vendas = _ler('vendas') || [];
    var vendaId = Date.now() + Math.floor(Math.random() * 1000);
    vendas.push({
        id: vendaId,
        data: data,
        produto: nome,
        produtoNome: nome,
        produtoId: null,        // sem produto vinculado
        quantidade: 1,
        precoFinal: preco,
        precoOriginal: preco,
        desconto: 0,
        comissao: 0,
        custoUnitario: custo,
        lucroUnitario: lucro,
        lucroTotal: lucro,
        caixaId: caixaId,
        origem: 'livre',        // 🔑 marca como venda livre
        criadoEm: new Date().toISOString()
    });

    // 2. Criar entrada no caixa (movimentação)
    var movs = _ler('fin-movs') || [];
    movs.push({
        id: Date.now() + 1 + Math.floor(Math.random() * 1000),
        tipo: 'entrada',
        caixaId: caixaId,
        valor: preco,
        categoria: 'venda',
        data: data,
        descricao: '⚡ Venda livre: ' + nome,
        autoGerado: true,
        origem: 'venda_livre',   // pra identificar
        vendaId: vendaId,
        criadoEm: new Date().toISOString()
    });

    try {
        await Promise.all([
            _salvar('vendas', vendas),
            _salvar('fin-movs', movs)
        ]);
        document.getElementById('venda-livre-modal')?.remove();
        // Refresh onde estiver
        if (typeof renderHistoricoMovimentacoes === 'function') renderHistoricoMovimentacoes();
        if (typeof renderContasList === 'function') renderContasList();
        if (typeof renderDashboard === 'function') renderDashboard();
        if (typeof renderROCE === 'function' && document.getElementById('analise-roce')?.style.display !== 'none') renderROCE();
        // Feedback
        var toast = document.createElement('div');
        toast.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:10000;background:linear-gradient(135deg,#10b981,#14b8a6);color:#fff;padding:14px 22px;border-radius:10px;font-family:inherit;font-weight:700;box-shadow:0 4px 20px rgba(16,185,129,0.3);';
        toast.textContent = '⚡ Venda livre registrada! Lucro: R$ ' + lucro.toFixed(2);
        document.body.appendChild(toast);
        setTimeout(function(){ toast.remove(); }, 3500);
    } catch(e) {
        alert('❌ Erro ao salvar: ' + e.message);
        console.error(e);
    }
}
async function registrarVenda() {
    const data    = document.getElementById('vendaData').value;
    const prodId  = document.getElementById('vendaProduto').value;
    const cor     = document.getElementById('vendaCor').value;
    const qtd     = parseInt(document.getElementById('vendaQuantidade').value) || 0;
    const preco   = parseFloat(document.getElementById('vendaPreco').value) || 0;
    const desconto= parseFloat(document.getElementById('vendaDesconto').value) || 0;

    if (!data || !prodId || qtd <= 0 || preco <= 0) {
        mostrarMensagem('msg-venda', 'Preencha Data, Produto, Quantidade e Preço', 'error');
        return;
    }

    const produtos = _ler('produtos') || [];
    const prod = produtos.find(p => p.id == prodId);
    if (!prod) { mostrarMensagem('msg-venda', 'Produto não encontrado', 'error'); return; }
    if (!cor && typeof _vrcCoresComEstoque === 'function' && _vrcCoresComEstoque(prod.id).length) { mostrarMensagem('msg-venda', 'Escolha a cor que foi vendida', 'error'); return; }

    // ── BAIXA NO ESTOQUE ──────────────────────────────────
    let estoque = { ...(_ler('estoque') || {}) };

    // Encontrar ou criar a entrada do produto no estoque
    // O id do produto pode estar salvo como número ou string
    let chave = null;
    for (const k of Object.keys(estoque)) {
        if (String(k) === String(prod.id)) { chave = k; break; }
    }

    // Se não encontrou, criar agora com a quantidade atual
    if (!chave) {
        chave = String(prod.id);
        estoque[chave] = { quantidade: prod.quantidade || 0, historico: [] };
    }

    if (!estoque[chave].historico) estoque[chave].historico = [];

    if (cor && estoque[chave].cores?.[cor] !== undefined) {
        // Baixa por cor
        const qtdCor = estoque[chave].cores[cor].quantidade || 0;
        if (qtd > qtdCor) {
            mostrarMensagem('msg-venda', `Estoque insuficiente para ${cor}. Disponível: ${qtdCor}`, 'error');
            return;
        }
        estoque[chave].cores[cor].quantidade -= qtd;
        estoque[chave].quantidade = Object.values(estoque[chave].cores).reduce((s, c) => s + (c.quantidade || 0), 0);
    } else {
        // Baixa geral
        const qtdAtual = estoque[chave].quantidade || 0;
        if (qtd > qtdAtual) {
            mostrarMensagem('msg-venda', `Estoque insuficiente. Disponível: ${qtdAtual}`, 'error');
            return;
        }
        estoque[chave].quantidade = qtdAtual - qtd;
    }

    estoque[chave].historico.push({
        data: new Date().toLocaleDateString('pt-BR'),
        tipo: 'saida', qtd, obs: 'Venda registrada'
    });

    // Salvar estoque antes de continuar (crítico)
    const _boxVen = document.getElementById('vendaCidadeBox');
    const _vendaCidadeSel = (_boxVen && _boxVen.style.display !== 'none') ? (document.getElementById('vendaCidade').value || null) : null;
    window._estHint = { cidade_id: _vendaCidadeSel, cor: cor || null, motivo: 'venda_analytics', obs: 'Venda registrada' };
    await _salvar('estoque', estoque);
    // ─────────────────────────────────────────────────────

    const precoFinal = preco - desconto;
    const custosAdicionais = Object.values(prod.custos || {}).reduce((s, v) => s + (parseFloat(v) || 0), 0);
    const custoUnit    = (parseFloat(prod.precoCusto || prod.custoDireto) || 0) + custosAdicionais + (parseFloat(prod.comissao) || 0);
    const lucroUnitBruto = precoFinal - custoUnit;
    // Aplicar % de lucro da sociedade (meu percentual do lucro)
    const meuLucroPct  = parseFloat(prod.meuLucroPct ?? 100) / 100;
    const lucroUnit    = lucroUnitBruto * meuLucroPct;
    const lucroTotal   = lucroUnit * qtd;

    const venda = {
        id: Date.now(), data,
        produtoId: String(prod.id), produtoNome: prod.nome,
        cor: cor || null, cidadeId: _vendaCidadeSel ? Number(_vendaCidadeSel) : null, quantidade: qtd, precoUnitario: preco,
        desconto, precoFinal, custoUnitario: custoUnit,
        meuLucroPct: prod.meuLucroPct ?? 100,
        lucroUnitario: lucroUnit, lucroTotal,
        pagamento: document.getElementById('vendaPagamento').value,
        obs: document.getElementById('vendaObs').value,
        ...vendaCrmExtras(prod, qtd)
    };
    if (venda._crmContatoId && !(await vendaCrmClienteLivre(venda._crmContatoId))) {
        alert('Este cliente do CRM já tem uma venda ligada. Escolha outro cliente ou deixe em branco.');
        return;
    }

    const vendas = [...(_ler('vendas') || []), venda];
    await _salvar('vendas', vendas);

    const estoqueAtual = _ler('estoque') || {};
    const qtdRestante = estoqueAtual[chave]?.quantidade ?? '?';

    // Registrar entrada no financeiro automaticamente
    const caixaManual = document.getElementById('vendaCaixa')?.value || null;
    await registrarEntradaFinanceira(venda, caixaManual);
    await vendaCrmVincular(venda, prod, qtd);

    // Mensagem com botão de desfazer
    const elMsgVenda = document.getElementById('msg-venda');
    if (elMsgVenda) {
        elMsgVenda.className = 'success-message';
        elMsgVenda.style.display = 'block';
        const divMsg = document.createElement('div');
        divMsg.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;';
        const spanTxt = document.createElement('span');
        spanTxt.textContent = '✅ Venda registrada! Lucro: R$ ' + lucroTotal.toFixed(2) + ' | Estoque restante: ' + qtdRestante + ' un';
        const btnDesfazer = document.createElement('button');
        btnDesfazer.textContent = '↩ Desfazer';
        btnDesfazer.style.cssText = 'background:rgba(244,63,94,0.15);border:1px solid rgba(244,63,94,0.4);color:#f43f5e;padding:4px 12px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:600;font-family:inherit;white-space:nowrap;flex-shrink:0;';
        const vendaIdDesfazer = venda.id;
        btnDesfazer.onclick = function() { desfazerVenda(vendaIdDesfazer); };
        divMsg.appendChild(spanTxt);
        divMsg.appendChild(btnDesfazer);
        elMsgVenda.innerHTML = '';
        elMsgVenda.appendChild(divMsg);
        if (window._timerMsgVenda) clearTimeout(window._timerMsgVenda);
        window._timerMsgVenda = setTimeout(function() { elMsgVenda.style.display = 'none'; }, 8000);
    }

    document.getElementById('vendaData').valueAsDate = new Date();
    document.getElementById('vendaQuantidade').value = '1';
    document.getElementById('vendaPreco').value = '';
    document.getElementById('vendaDesconto').value = '0';
    document.getElementById('vendaObs').value = '';
    try {
        document.getElementById('vendaClienteBusca').value = '';
        document.getElementById('vendaCliente').innerHTML = '<option value="">— Nenhum —</option>';
        document.getElementById('vendaVendedor').value = '';
    } catch (_) {}

    atualizarListaVendas();
    atualizarListaProdutos();
    atualizarEstoque();
}
function atualizarListaVendas() {
    const el = document.getElementById('lista-vendas');
    if (!el) return;
    let vendas = _ler('vendas') || [];
    if (!vendas.length) { el.innerHTML = '<div class="no-data">Nenhuma venda registrada</div>'; return; }

    // Aplicar filtros
    const busca     = document.getElementById('filtro-venda-busca')?.value.toLowerCase()    || '';
    const periodo   = document.getElementById('filtro-venda-periodo')?.value                || 'tudo';
    const pagamento = document.getElementById('filtro-venda-pagamento')?.value              || '';
    const ordem     = document.getElementById('filtro-venda-ordem')?.value                  || 'recente';
    const hoje      = new Date(); hoje.setHours(23,59,59,999);

    let filtradas = vendas.filter(v => {
        const matchBusca = !busca || (v.produtoNome||'').toLowerCase().includes(busca);
        const matchPag   = !pagamento || v.pagamento === pagamento;
        let matchData    = true;
        if (periodo !== 'tudo' && v.data) {
            const d = new Date(v.data);
            if (periodo === 'hoje') {
                matchData = v.data === _hojeLocal();
            } else if (periodo === 'mes_atual') {
                const ms = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
                matchData = v.data.startsWith(ms);
            } else {
                const corte = new Date(); corte.setDate(corte.getDate() - parseInt(periodo));
                matchData = d >= corte;
            }
        }
        return matchBusca && matchPag && matchData;
    });

    filtradas.sort((a,b) => {
        if (ordem === 'lucro') return (b.lucroTotal||0) - (a.lucroTotal||0);
        if (ordem === 'valor') return ((b.precoFinal||0)*(b.quantidade||0)) - ((a.precoFinal||0)*(a.quantidade||0));
        return b.id - a.id;
    });

    const count = document.getElementById('filtro-venda-count');
    if (count) count.textContent = `${filtradas.length} de ${vendas.length} venda(s)`;

    const totalLucro   = filtradas.reduce((s,v) => s+(v.lucroTotal||0), 0);
    const totalReceita = filtradas.reduce((s,v) => s+((v.precoFinal||0)*(v.quantidade||0)), 0);
    const totalVendas  = filtradas.reduce((s,v) => s+(v.quantidade||0), 0);
    const pagLabels = { pix:'PIX', dinheiro:'Dinheiro', cartao_credito:'Crédito', cartao_debito:'Débito', financiamento:'Financiamento', outro:'Outro' };

    let html = `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:20px;">
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:11px;color:var(--text-muted);">Total Vendido</div>
                    <div style="font-size:20px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">${totalVendas} un</div>
                </div>
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:11px;color:var(--text-muted);">Receita Total</div>
                    <div style="font-size:18px;font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">R$ ${totalReceita.toFixed(2)}</div>
                </div>
                <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:8px;padding:12px;text-align:center;">
                    <div style="font-size:11px;color:var(--green);">Lucro Total</div>
                    <div style="font-size:18px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${totalLucro.toFixed(2)}</div>
                </div>
            </div>`;

    if (!filtradas.length) { html += '<div class="no-data">Nenhuma venda encontrada com esses filtros</div>'; el.innerHTML = html; return; }

    filtradas.forEach(v => {
        const corBadge = v.cor ? `<span style="background:rgba(0,230,118,0.1);color:var(--green);padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;margin-left:6px;">${v.cor}</span>` : '';
        html += `
                <div style="background:var(--bg-surface);padding:12px 16px;border-radius:8px;margin-bottom:8px;border:1px solid var(--border);border-left:3px solid var(--green);font-size:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div style="flex:1;">
                            <span style="font-family:JetBrains Mono,monospace;color:var(--text-muted);font-size:11px;">${v.data}</span>
                            <strong style="color:var(--text-main);margin-left:8px;">${v.produtoNome}</strong>${corBadge}<br>
                            <span style="color:var(--text-muted);">${v.quantidade} un × R$ ${(v.precoUnitario||0).toFixed(2)}${v.desconto > 0 ? ` (desc: R$ ${v.desconto.toFixed(2)})` : ''} | ${pagLabels[v.pagamento]||v.pagamento}${v.obs ? ` | ${v.obs}` : ''}</span>
                        </div>
                        <div style="display:flex;align-items:center;gap:12px;flex-shrink:0;">
                            <div style="text-align:right;">
                                <div style="font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">+R$ ${(v.lucroTotal||0).toFixed(2)}</div>
                                <div style="font-size:11px;color:var(--text-dim);">lucro</div>
                            </div>
                            <div style="display:flex;gap:6px;">
                                <button class="btn-info" onclick="abrirEditarVenda(${v.id})" style="padding:5px 10px;font-size:11px;">✏️ Editar</button>
                                <button class="btn-danger" onclick="deletarVenda(${v.id})" style="padding:5px 10px;font-size:11px;">🗑️</button>
                            </div>
                        </div>
                    </div>
                </div>`;
    });
    el.innerHTML = html;
}
async function deletarVenda(id) {
    if (!confirm('Deletar esta venda?')) return;
    const vendas = (_ler('vendas') || []).filter(v => v.id !== id);
    await _salvar('vendas', vendas);
    atualizarListaVendas();
}
async function desfazerVenda(id) {
    const vendas = (_ler('vendas') || []);
    const venda = vendas.find(v => v.id === id);
    if (!venda) { alert('Venda não encontrada.'); return; }

    // Remover venda
    await _salvar('vendas', vendas.filter(v => v.id !== id));

    // Remover movimentações financeiras geradas automaticamente para esta venda
    const movs = (_ler('fin-movs') || []).filter(function(m) {
        // movs autogeradas da venda têm produtoNome e data coincidentes
        const mesmaData = m.data === venda.data;
        const mesmoProd = m.produtoNome === (venda.produtoNome || venda.produto);
        return !(m.autoGerado && mesmaData && mesmoProd);
    });
    await _salvar('fin-movs', movs);

    // Devolver ao estoque
    const estoque = Object.assign({}, _ler('estoque') || {});
    const chaveEst = Object.keys(estoque).find(function(k) {
        return String(k) === String(venda.produtoId);
    });
    if (chaveEst) {
        estoque[chaveEst].quantidade = (estoque[chaveEst].quantidade || 0) + (venda.quantidade || 1);
        window._estHint = { cidade_id: venda.cidadeId || null, cor: venda.cor || null, motivo: 'estorno', obs: 'Venda desfeita' };
        await _salvar('estoque', estoque);
    }

    // Ocultar mensagem
    const elMsg = document.getElementById('msg-venda');
    if (elMsg) elMsg.style.display = 'none';
    if (window._timerMsgVenda) clearTimeout(window._timerMsgVenda);

    atualizarListaVendas();
    atualizarListaProdutos();
    atualizarEstoque();
    mostrarMensagem('msg-venda', '↩ Venda desfeita com sucesso.', 'success');
}
function abrirEditarVenda(id) {
    let vendas = _ler('vendas') || [];
    const v = vendas.find(v => v.id === id);
    if (!v) return;

    const pagLabels = { pix:'PIX', dinheiro:'Dinheiro', cartao_credito:'Crédito', cartao_debito:'Débito', financiamento:'Financiamento', outro:'Outro' };

    const html = `
                <div class="form-grid">
                    <div class="form-group">
                        <label>Data *</label>
                        <input type="date" id="editVendaData" value="${v.data}">
                    </div>
                    <div class="form-group">
                        <label>Quantidade *</label>
                        <input type="number" id="editVendaQtd" value="${v.quantidade}" min="1">
                    </div>
                    <div class="form-group">
                        <label>Preço Praticado (R$) *</label>
                        <input type="number" id="editVendaPreco" value="${v.precoUnitario}" step="0.01">
                    </div>
                    <div class="form-group">
                        <label>Desconto (R$)</label>
                        <input type="number" id="editVendaDesconto" value="${v.desconto||0}" step="0.01">
                    </div>
                    <div class="form-group">
                        <label>Forma de Pagamento</label>
                        <select id="editVendaPagamento">
                            ${Object.entries(pagLabels).map(([val, label]) =>
                        `<option value="${val}" ${v.pagamento === val ? 'selected' : ''}>${label}</option>`
                    ).join('')}
                        </select>
                    </div>
                    <div class="form-group">
                        <label>Observação</label>
                        <input type="text" id="editVendaObs" value="${v.obs||''}">
                    </div>
                </div>
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin:12px 0;font-size:12px;color:var(--text-muted);">
                    📦 <strong style="color:var(--text-main);">${v.produtoNome}</strong>${v.cor ? ` · ${v.cor}` : ''}
                    &nbsp;|&nbsp; Custo unitário: R$ ${(v.custoUnitario||0).toFixed(2)}
                </div>
                <div class="button-group">
                    <button class="btn-primary" onclick="salvarEdicaoVenda(${id})">💾 Salvar Alterações</button>
                    <button class="btn-secondary" onclick="fecharModalVenda()">Cancelar</button>
                </div>
                <div id="msg-edit-venda" style="margin-top:10px;"></div>
            `;

    document.getElementById('editVendaFormContent').innerHTML = html;
    document.getElementById('modalEditVenda').classList.add('show');
}
async function salvarEdicaoVenda(id) {
    const vendas = [...(_ler('vendas') || [])];
    const idx = vendas.findIndex(v => v.id === id);
    if (idx === -1) return;

    const v = vendas[idx];
    const novaQtd    = parseInt(document.getElementById('editVendaQtd').value) || 0;
    const novoPreco  = parseFloat(document.getElementById('editVendaPreco').value) || 0;
    const novoDesc   = parseFloat(document.getElementById('editVendaDesconto').value) || 0;

    if (novaQtd <= 0 || novoPreco <= 0) {
        document.getElementById('msg-edit-venda').innerHTML = '<div class="error-message">Quantidade e preço obrigatórios</div>';
        return;
    }

    const novoPrecoFinal = novoPreco - novoDesc;
    const novoLucroUnit  = novoPrecoFinal - (v.custoUnitario || 0);
    const novoLucroTotal = novoLucroUnit * novaQtd;

    vendas[idx] = {
        ...v,
        data:          document.getElementById('editVendaData').value,
        quantidade:    novaQtd,
        precoUnitario: novoPreco,
        desconto:      novoDesc,
        precoFinal:    novoPrecoFinal,
        lucroUnitario: novoLucroUnit,
        lucroTotal:    novoLucroTotal,
        pagamento:     document.getElementById('editVendaPagamento').value,
        obs:           document.getElementById('editVendaObs').value,
    };

    await _salvar('vendas', vendas);
    fecharModalVenda();
    atualizarListaVendas();
}
function fecharModalVenda() {
    document.getElementById('modalEditVenda').classList.remove('show');
}
