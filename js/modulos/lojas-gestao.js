// Gestão de cada loja

// ===== LOJAS GESTÃO =====
function mudarSubLoja(btn) {
    document.querySelectorAll('[data-loja-sub]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#lojas-gestao .sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(btn.dataset.lojaSub).style.display = 'block';
    const lojaId = document.getElementById('lojaGestaoSelect').value;
    if (!lojaId) return;
    if (btn.dataset.lojaSub === 'sub-loja-produtos') renderProdutosLoja(lojaId);
    if (btn.dataset.lojaSub === 'sub-loja-geral')    renderLojaGestao();
    if (btn.dataset.lojaSub === 'sub-loja-compras')  renderComprasLoja(lojaId);
}
function renderLojaGestao() {
    const lojaId = document.getElementById('lojaGestaoSelect').value;
    const content = document.getElementById('lojas-gestao-content');
    if (!lojaId) { content.innerHTML = '<div class="no-data" style="padding:60px 20px;">Selecione uma loja acima para ver o painel completo</div>'; return; }

    const lojas    = (_ler('lojas') || []);
    const produtos = _ler('produtos') || [];
    const vendas   = (_ler('vendas') || []);
    const metricas = _ler('metricas') || [];
    const estoque  = (_ler('estoque') || {});
    const metas    = _ler('metas-lojas') || {};
    const contas   = (_ler('contas-lojas') || {});
    const objetivos= (_ler('objetivos-lojas') || {});

    const loja = lojas.find(l => l.id == lojaId);
    if (!loja) return;

    const produtosLoja  = produtos.filter(p => p.loja == lojaId);
    const vendasLoja    = vendas.filter(v => produtosLoja.some(p => p.id == v.produtoId || p.nome === v.produtoNome));
    const metricasLoja  = metricas.filter(m => m.loja == lojaId);
    const contasLoja    = contas[lojaId] || [];
    const objetivosLoja = objetivos[lojaId] || [];
    const metaLoja      = metas[lojaId] || { unidades: 0, faturamento: 0, lucro: 0 };

    // Calcular estoque
    let totalEstoqueQtd = 0, totalEstoqueCusto = 0, totalEstoqueMargem = 0;
    produtosLoja.forEach(prod => {
        const chaveEst = Object.keys(estoque).find(k => String(k) === String(prod.id));
        const qtd = chaveEst !== undefined ? estoque[chaveEst].quantidade : (prod.quantidade ?? 0);
        const custo = parseFloat(prod.precoCusto || prod.custoDireto || 0);
        const custosAdd = Object.values(prod.custos || {}).reduce((s, v) => s + (parseFloat(v) || 0), 0);
        const custoTotal = custo + custosAdd + (parseFloat(prod.comissao) || 0);
        const lucroUnit = (parseFloat(prod.precoVenda) || 0) - custoTotal;
        totalEstoqueQtd   += qtd;
        // Meu valor no estoque (aplicando lógica de sociedade)
        const _soc2      = p.sociedade || 'solo';
        const _meuEst2   = (p.meuEstoquePct ?? 100) / 100;
        const _meuLuc2   = (p.meuLucroPct   ?? 100) / 100;
        let _meuValUnit  = 0;
        if (_soc2 === 'solo')        _meuValUnit = precoVenda;
        else if (_soc2 === 'socio_lucro') _meuValUnit = lucroUnit * _meuLuc2;
        else                         _meuValUnit = precoVenda * _meuEst2;
        totalEstoqueCusto += _meuValUnit * qtd;
        totalEstoqueMargem += lucroUnit * qtd;
    });

    // Calcular vendas do mês atual
    const hoje = new Date();
    const mesAtual = `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
    const vendasMes = vendasLoja.filter(v => v.data?.startsWith(mesAtual));
    const unidadesVendidas  = vendasMes.reduce((s, v) => s + (v.quantidade || 0), 0);
    const faturamentoVendas = vendasMes.reduce((s, v) => s + ((v.precoFinal || 0) * (v.quantidade || 0)), 0);
    const lucroVendas       = vendasMes.reduce((s, v) => s + (v.lucroTotal || 0), 0);
    const ticketMedio       = unidadesVendidas > 0 ? faturamentoVendas / unidadesVendidas : 0;
    const totalTrafego      = metricasLoja.reduce((s, m) => s + (m.trafego || 0), 0);

    // Pró-labore: 30% do lucro
    const PROLABORE_PCT     = 0.30;
    const proLaboreValor    = lucroVendas * PROLABORE_PCT;
    const lucroLiquido      = lucroVendas - proLaboreValor;
    const proLaboreMeta     = (metaLoja.lucro || 0) * PROLABORE_PCT;
    const lucroLiquidoMeta  = (metaLoja.lucro || 0) - proLaboreMeta;

    // Meta
    const diasNoMes   = new Date(hoje.getFullYear(), hoje.getMonth()+1, 0).getDate();
    const diasPassados = hoje.getDate();
    const diasRestantes = diasNoMes - diasPassados;
    const pctUnidades   = metaLoja.unidades > 0 ? Math.min((unidadesVendidas / metaLoja.unidades) * 100, 100) : 0;
    const pctFaturamento= metaLoja.faturamento > 0 ? Math.min((faturamentoVendas / metaLoja.faturamento) * 100, 100) : 0;
    const pctLucro      = metaLoja.lucro > 0 ? Math.min((lucroVendas / metaLoja.lucro) * 100, 100) : 0;
    const unidadesFaltam= Math.max((metaLoja.unidades || 0) - unidadesVendidas, 0);
    const mediaVendasDia= diasPassados > 0 ? unidadesVendidas / diasPassados : 0;
    const mediaNecessaria = diasRestantes > 0 ? unidadesFaltam / diasRestantes : 0;

    // Contas
    const hoje7 = new Date(); hoje7.setDate(hoje7.getDate() + 7);
    const contasVencidas   = contasLoja.filter(c => !c.paga && new Date(c.vencimento) < hoje);
    const contasProximas   = contasLoja.filter(c => !c.paga && new Date(c.vencimento) >= hoje && new Date(c.vencimento) <= hoje7);
    const totalAPagar      = contasLoja.filter(c => !c.paga).reduce((s, c) => s + (c.valor || 0), 0);

    // Status geral
    const problemaConta    = contasVencidas.length > 0;
    const problemasMeta    = metaLoja.unidades > 0 && pctUnidades < 50 && diasPassados > diasNoMes / 2;
    const statusCor        = problemaConta ? 'var(--red)' : problemasMeta ? '#ffc107' : 'var(--green)';
    const statusTxt        = problemaConta ? '🔴 Atenção — Conta(s) vencida(s)' : problemasMeta ? '🟡 Atenção — Meta abaixo do esperado' : '🟢 Loja saudável';

    document.getElementById('loja-status-badge').innerHTML =
        `<span style="background:${statusCor}20;border:1px solid ${statusCor}40;color:${statusCor};padding:4px 12px;border-radius:20px;font-size:12px;font-weight:600;">${statusTxt}</span>`;

    content.innerHTML = `
            <!-- KPIs rápidos -->
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:20px;">
                ${[
            { l:'Produtos em Estoque', v: totalEstoqueQtd+' un',              c:'var(--green)' },
            { l:'Meu Patrimônio',      v:'R$ '+totalEstoqueCusto.toFixed(0),   c:'#ffc107' },
            { l:'Margem em Estoque',   v:'R$ '+totalEstoqueMargem.toFixed(0),  c:'var(--green)' },
            { l:'Vendido este mês',    v: unidadesVendidas+' un',              c:'var(--blue)' },
            { l:'Faturamento mês',     v:'R$ '+faturamentoVendas.toFixed(0),   c:'var(--blue)' },
            { l:'Lucro Bruto mês',     v:'R$ '+lucroVendas.toFixed(0),         c:'var(--green)' },
            { l:'Pró-labore (30%)',    v:'R$ '+proLaboreValor.toFixed(0),      c:'#ffc107', sub: 'sua retirada' },
            { l:'Lucro Líquido mês',   v:'R$ '+lucroLiquido.toFixed(0),        c:'var(--green)', sub: 'após pró-labore' },
            { l:'Ticket Médio',        v:'R$ '+ticketMedio.toFixed(0),         c:'var(--text-main)' },
            { l:'Tráfego Investido',   v:'R$ '+totalTrafego.toFixed(0),        c:'#ffc107' },
        ].map(k => `
                    <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:14px;position:relative;overflow:hidden;">
                        <div style="position:absolute;top:0;left:0;right:0;height:2px;background:${k.c};opacity:0.5;"></div>
                        <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">${k.l}</div>
                        <div style="font-size:18px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                        ${k.sub ? `<div style="font-size:10px;color:var(--text-dim);margin-top:2px;">${k.sub}</div>` : ''}
                    </div>`).join('')}
            </div>

            <!-- Grid principal -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">

                <!-- META DO MÊS -->
                <div class="form-section">
                    <div class="form-title">🎯 Meta do Mês — ${hoje.toLocaleString('pt-BR',{month:'long'})} ${hoje.getFullYear()}</div>

                    <!-- Seletor de produto base -->
                    <div class="form-group" style="margin-bottom:16px;">
                        <label style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;">Produto base para cálculo</label>
                        <select id="metaProdutoBase" onchange="calcularMetasAutomatico('${lojaId}')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                            <option value="">-- Selecione um produto --</option>
                            ${produtosLoja.map(p => {
                        const custosAdd = Object.values(p.custos || {}).reduce((s,v) => s+(parseFloat(v)||0), 0);
                        const custoUnit = (parseFloat(p.precoCusto||p.custoDireto)||0) + custosAdd + (parseFloat(p.comissao)||0);
                        const lucroUnit = (parseFloat(p.precoVenda)||0) - custoUnit;
                        return `<option value="${p.id}" data-venda="${p.precoVenda||0}" data-lucro="${lucroUnit.toFixed(2)}">${p.nome} — R$ ${(p.precoVenda||0).toFixed(0)} venda | R$ ${lucroUnit.toFixed(0)} lucro/un</option>`;
                    }).join('')}
                        </select>
                        <small style="color:var(--text-dim);font-size:11px;margin-top:4px;">Ao selecionar, os outros campos calculam automaticamente</small>
                    </div>

                    <div class="form-grid" style="margin-bottom:16px;">
                        <div class="form-group"><label>Meta de Unidades</label>
                            <input type="number" id="metaUnidades" value="${metaLoja.unidades||''}" placeholder="Ex: 10" min="0" oninput="calcularMetasAutomatico('${lojaId}', 'unidades')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                        <div class="form-group"><label>Meta de Faturamento (R$)</label>
                            <input type="number" id="metaFaturamento" value="${metaLoja.faturamento||''}" placeholder="Ex: 50000" min="0" oninput="calcularMetasAutomatico('${lojaId}', 'faturamento')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                        <div class="form-group"><label>Meta de Lucro (R$)</label>
                            <input type="number" id="metaLucro" value="${metaLoja.lucro||''}" placeholder="Ex: 20000" min="0" oninput="calcularMetasAutomatico('${lojaId}', 'lucro')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                    </div>
                    <button class="btn-primary" onclick="salvarMetaLoja('${lojaId}')" style="margin-bottom:16px;">💾 Salvar Meta</button>
                    <div id="msg-meta" style="margin-bottom:12px;"></div>

                    ${metaLoja.unidades > 0 ? `
                    <div style="margin-top:8px;">
                        ${[
                    { l:'Unidades', atual: unidadesVendidas, meta: metaLoja.unidades, pct: pctUnidades, unit:'un' },
                    { l:'Faturamento', atual: faturamentoVendas, meta: metaLoja.faturamento, pct: pctFaturamento, unit:'R$', fmt: true },
                    { l:'Lucro', atual: lucroVendas, meta: metaLoja.lucro, pct: pctLucro, unit:'R$', fmt: true },
                ].map(m => {
                    const cor = m.pct >= 80 ? 'var(--green)' : m.pct >= 50 ? '#ffc107' : 'var(--red)';
                    const valAtual = m.fmt ? 'R$ '+m.atual.toFixed(0) : m.atual;
                    const valMeta  = m.fmt ? 'R$ '+m.meta.toFixed(0) : m.meta+' '+m.unit;
                    return `
                            <div style="margin-bottom:14px;">
                                <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
                                    <span style="color:var(--text-muted);font-weight:600;">${m.l}</span>
                                    <span style="font-family:JetBrains Mono,monospace;color:${cor};">${valAtual} / ${valMeta} — ${m.pct.toFixed(0)}%</span>
                                </div>
                                <div style="background:var(--bg-hover);border-radius:4px;height:8px;">
                                    <div style="width:${m.pct}%;background:${cor};height:100%;border-radius:4px;transition:width 0.5s;"></div>
                                </div>
                            </div>`;
                }).join('')}
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-top:12px;font-size:12px;">
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                                <div><span style="color:var(--text-muted);">Vendidos:</span> <strong style="color:var(--green);font-family:JetBrains Mono,monospace;">${unidadesVendidas} un</strong></div>
                                <div><span style="color:var(--text-muted);">Faltam:</span> <strong style="color:var(--red);font-family:JetBrains Mono,monospace;">${unidadesFaltam} un</strong></div>
                                <div><span style="color:var(--text-muted);">Média atual:</span> <strong style="font-family:JetBrains Mono,monospace;">${mediaVendasDia.toFixed(1)}/dia</strong></div>
                                <div><span style="color:var(--text-muted);">Precisa vender:</span> <strong style="color:#ffc107;font-family:JetBrains Mono,monospace;">${mediaNecessaria.toFixed(1)}/dia</strong></div>
                                <div><span style="color:var(--text-muted);">Dias restantes:</span> <strong style="font-family:JetBrains Mono,monospace;">${diasRestantes} dias</strong></div>
                                <div><span style="color:var(--text-muted);">Lucro esperado:</span> <strong style="color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${(metaLoja.lucro||0).toFixed(0)}</strong></div>
                            </div>
                            <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);">
                                <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">💰 Pró-labore (30%) ao bater a meta</div>
                                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                                    <div><span style="color:var(--text-muted);">Sua retirada:</span> <strong style="color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${proLaboreMeta.toFixed(0)}</strong></div>
                                    <div><span style="color:var(--text-muted);">Lucro líquido:</span> <strong style="color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${lucroLiquidoMeta.toFixed(0)}</strong></div>
                                    <div><span style="color:var(--text-muted);">Pró-labore atual:</span> <strong style="color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${proLaboreValor.toFixed(0)}</strong></div>
                                    <div><span style="color:var(--text-muted);">Líquido atual:</span> <strong style="color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${lucroLiquido.toFixed(0)}</strong></div>
                                </div>
                            </div>
                        </div>
                    </div>` : '<div style="color:var(--text-dim);font-size:13px;">Defina a meta acima para ver o acompanhamento</div>'}
                </div>

                <!-- CONTAS A PAGAR -->
                <div class="form-section">
                    <div class="form-title">💳 Contas a Pagar</div>
                    <div class="form-grid" style="margin-bottom:12px;">
                        <div class="form-group"><label>Descrição *</label>
                            <input type="text" id="contaDesc" placeholder="Ex: Aluguel, Energia..." style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                        <div class="form-group"><label>Valor (R$) *</label>
                            <input type="number" id="contaValor" placeholder="0" step="0.01" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                        <div class="form-group"><label>Vencimento *</label>
                            <input type="date" id="contaVenc" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                        </div>
                        <div class="form-group"><label>Categoria</label>
                            <select id="contaCategoria" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                                <option value="fixo">Fixo</option>
                                <option value="variavel">Variável</option>
                                <option value="imposto">Imposto</option>
                                <option value="fornecedor">Fornecedor</option>
                                <option value="outro">Outro</option>
                            </select>
                        </div>
                    </div>
                    <button class="btn-primary" onclick="adicionarConta('${lojaId}')" style="margin-bottom:16px;">➕ Adicionar Conta</button>
                    <div id="msg-conta" style="margin-bottom:8px;"></div>

                    ${contasVencidas.length > 0 ? `
                    <div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.25);border-radius:8px;padding:10px;margin-bottom:10px;">
                        <div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:6px;">⚠️ ${contasVencidas.length} conta(s) VENCIDA(S)</div>
                        ${contasVencidas.map(c => `<div style="font-size:11px;color:var(--red);">• ${c.descricao} — R$ ${(c.valor||0).toFixed(2)} (venceu ${c.vencimento})</div>`).join('')}
                    </div>` : ''}

                    ${contasProximas.length > 0 ? `
                    <div style="background:rgba(255,193,7,0.07);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:10px;margin-bottom:10px;">
                        <div style="font-size:12px;font-weight:700;color:#ffc107;margin-bottom:6px;">⏰ Vencendo em 7 dias</div>
                        ${contasProximas.map(c => `<div style="font-size:11px;color:#ffc107;">• ${c.descricao} — R$ ${(c.valor||0).toFixed(2)} (${c.vencimento})</div>`).join('')}
                    </div>` : ''}

                    <div style="max-height:220px;overflow-y:auto;">
                    ${contasLoja.filter(c => !c.paga).length === 0
                ? '<div class="no-data" style="padding:20px;">Nenhuma conta pendente</div>'
                : contasLoja.filter(c => !c.paga).map(c => {
                    const venc = new Date(c.vencimento);
                    const vencida = venc < hoje;
                    const proxima = venc >= hoje && venc <= hoje7;
                    const cor = vencida ? 'var(--red)' : proxima ? '#ffc107' : 'var(--text-muted)';
                    return `
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);font-size:12px;">
                                <div>
                                    <span style="color:var(--text-main);font-weight:500;">${c.descricao}</span>
                                    <span style="background:var(--bg-hover);color:var(--text-muted);padding:1px 6px;border-radius:8px;font-size:10px;margin-left:6px;">${c.categoria}</span><br>
                                    <span style="color:${cor};font-size:11px;">${vencida ? '⚠️ Venceu' : '📅'} ${c.vencimento}</span>
                                </div>
                                <div style="display:flex;align-items:center;gap:8px;">
                                    <span style="font-family:JetBrains Mono,monospace;font-weight:700;color:var(--red);">R$ ${(c.valor||0).toFixed(2)}</span>
                                    <button class="btn-success" onclick="pagarConta('${lojaId}',${c.id})" style="padding:3px 8px;font-size:10px;">✓ Pago</button>
                                    <button class="btn-danger" onclick="deletarConta('${lojaId}',${c.id})" style="padding:3px 8px;font-size:10px;">🗑️</button>
                                </div>
                            </div>`;
                }).join('')}
                    </div>
                    <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between;font-size:13px;font-weight:600;">
                        <span style="color:var(--text-muted);">Total a pagar:</span>
                        <span style="color:var(--red);font-family:JetBrains Mono,monospace;">R$ ${totalAPagar.toFixed(2)}</span>
                    </div>
                </div>

            </div>

            <!-- OBJETIVOS -->
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">🎯 Objetivos da Loja</div>
                <div class="form-grid" style="margin-bottom:12px;">
                    <div class="form-group"><label>Título do Objetivo *</label>
                        <input type="text" id="objTitulo" placeholder="Ex: Aumentar estoque, Contratar funcionário..." style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                    </div>
                    <div class="form-group"><label>Categoria</label>
                        <select id="objCategoria" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                            <option value="estoque">📦 Estoque</option>
                            <option value="equipe">👥 Equipe</option>
                            <option value="marketing">📢 Marketing</option>
                            <option value="financeiro">💰 Financeiro</option>
                            <option value="estrutura">🏪 Estrutura</option>
                            <option value="produto">📱 Produto</option>
                            <option value="outro">🔧 Outro</option>
                        </select>
                    </div>
                    <div class="form-group"><label>💰 Custo para implementar (R$)</label>
                        <input type="number" id="objCusto" placeholder="Ex: 2500" step="0.01" min="0" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                    </div>
                    <div class="form-group"><label>Prazo</label>
                        <input type="date" id="objPrazo" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;">
                    </div>
                    <div class="form-group"><label>Prioridade</label>
                        <select id="objPrioridade" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                            <option value="alta">🔴 Alta</option>
                            <option value="media">🟡 Média</option>
                            <option value="baixa">🟢 Baixa</option>
                        </select>
                    </div>
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                    <label>Descrição</label>
                    <textarea id="objDesc" placeholder="Detalhes do objetivo..." style="height:60px;resize:vertical;padding:10px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:13px;width:100%;background:var(--bg-surface);color:var(--text-main);"></textarea>
                </div>
                <div class="form-group" style="margin-bottom:12px;">
                    <label>Ações necessárias para alcançar esse objetivo</label>
                    <div id="objAcoesContainer">
                        <div style="display:flex;gap:8px;margin-bottom:6px;">
                            <input type="text" class="obj-acao-input" placeholder="Ex: Pesquisar fornecedores" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 10px;border-radius:8px;font-family:inherit;font-size:13px;">
                            <button onclick="adicionarLinhaAcao()" class="btn-secondary" style="padding:6px 12px;font-size:12px;flex-shrink:0;">+ Ação</button>
                        </div>
                    </div>
                </div>
                <button class="btn-primary" onclick="adicionarObjetivo('${lojaId}')">➕ Adicionar Objetivo</button>
                <div id="msg-obj" style="margin-top:8px;"></div>

                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-top:16px;">
                    ${objetivosLoja.length === 0
                ? '<div class="no-data" style="padding:20px;">Nenhum objetivo definido</div>'
                : objetivosLoja.map(obj => {
                    const priorCor   = obj.prioridade === 'alta' ? 'var(--red)' : obj.prioridade === 'media' ? '#ffc107' : 'var(--green)';
                    const priorEmoji = obj.prioridade === 'alta' ? '🔴' : obj.prioridade === 'media' ? '🟡' : '🟢';
                    const catEmoji   = { estoque:'📦', equipe:'👥', marketing:'📢', financeiro:'💰', estrutura:'🏪', produto:'📱', outro:'🔧' }[obj.categoria] || '🔧';
                    const statusCor  = { pendente: 'var(--text-muted)', andamento: 'var(--blue)', concluido: 'var(--green)' }[obj.status];
                    const progresso  = obj.progresso || 0;
                    const corProg    = progresso >= 80 ? 'var(--green)' : progresso >= 40 ? '#ffc107' : 'var(--blue)';

                    // Alerta de prazo
                    let alertaPrazo = '';
                    if (obj.prazo && obj.status !== 'concluido') {
                        const diffDias = Math.ceil((new Date(obj.prazo) - hoje) / (1000*60*60*24));
                        if (diffDias < 0)        alertaPrazo = `<span style="color:var(--red);font-size:10px;font-weight:700;">⚠️ Prazo vencido há ${Math.abs(diffDias)} dias</span>`;
                        else if (diffDias <= 7)  alertaPrazo = `<span style="color:#ffc107;font-size:10px;font-weight:700;">⏰ Vence em ${diffDias} dia(s)</span>`;
                        else                     alertaPrazo = `<span style="color:var(--text-dim);font-size:10px;">📅 ${obj.prazo}</span>`;
                    }

                    // Ações
                    const acoesHtml = (obj.acoes || []).length > 0 ? `
                                <div style="margin-top:10px;border-top:1px solid var(--border);padding-top:10px;">
                                    <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">Ações</div>
                                    ${obj.acoes.map((acao, idx) => `
                                        <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
                                            <input type="checkbox" ${acao.feita ? 'checked' : ''} onchange="toggleAcao('${lojaId}',${obj.id},${idx},this.checked)" style="accent-color:var(--green);cursor:pointer;">
                                            <span style="font-size:12px;color:var(--text-main);${acao.feita ? 'text-decoration:line-through;color:var(--text-dim);' : ''}">${acao.texto}</span>
                                        </div>`).join('')}
                                    <div style="font-size:10px;color:var(--text-dim);margin-top:4px;">${obj.acoes.filter(a=>a.feita).length}/${obj.acoes.length} concluídas</div>
                                </div>` : '';

                    return `
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid ${priorCor};border-radius:8px;padding:14px;${obj.status==='concluido'?'opacity:0.65;':''}">
                                <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:4px;">
                                    <div>
                                        <span style="font-size:10px;background:var(--bg-hover);color:var(--text-muted);padding:1px 6px;border-radius:6px;">${catEmoji} ${obj.categoria||'outro'}</span>
                                        ${obj.custo > 0 ? `<span style="font-size:10px;background:var(--yellow-bg);color:var(--yellow);padding:1px 8px;border-radius:6px;border:1px solid rgba(245,158,11,0.2);margin-left:4px;">💰 R$ ${parseFloat(obj.custo).toLocaleString('pt-BR',{minimumFractionDigits:0})}</span>` : ''}
                                        <div style="font-weight:600;color:var(--text-main);font-size:13px;margin-top:5px;">${priorEmoji} ${obj.titulo}</div>
                                    </div>
                                    <button class="btn-danger" onclick="deletarObjetivo('${lojaId}',${obj.id})" style="padding:2px 6px;font-size:10px;flex-shrink:0;">🗑️</button>
                                </div>
                                ${obj.descricao ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">${obj.descricao}</div>` : ''}

                                <!-- Progresso -->
                                <div style="margin-bottom:10px;">
                                    <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-bottom:4px;">
                                        <span>Progresso</span>
                                        <span style="color:${corProg};font-weight:700;">${progresso}%</span>
                                    </div>
                                    <div style="background:var(--bg-hover);border-radius:4px;height:6px;">
                                        <div style="width:${progresso}%;background:${corProg};height:100%;border-radius:4px;transition:width 0.3s;"></div>
                                    </div>
                                    <input type="range" min="0" max="100" value="${progresso}" oninput="atualizarProgressoObjetivo('${lojaId}',${obj.id},this.value)" style="width:100%;margin-top:5px;accent-color:var(--green);">
                                </div>

                                <div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;margin-bottom:6px;">
                                    ${alertaPrazo}
                                    <select onchange="atualizarStatusObjetivo('${lojaId}',${obj.id},this.value)" style="background:var(--bg-hover);border:1px solid var(--border);color:${statusCor};padding:2px 8px;border-radius:6px;font-size:11px;font-family:inherit;">
                                        <option value="pendente" ${obj.status==='pendente'?'selected':''}>Pendente</option>
                                        <option value="andamento" ${obj.status==='andamento'?'selected':''}>Em andamento</option>
                                        <option value="concluido" ${obj.status==='concluido'?'selected':''}>Concluído ✅</option>
                                    </select>
                                </div>
                                ${acoesHtml}
                            </div>`;
                }).join('')}
                </div>
            </div>

            <!-- CONTAS PAGAS -->
            ${contasLoja.filter(c => c.paga).length > 0 ? `
            <div class="form-section">
                <div class="form-title" style="cursor:pointer;" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'">✅ Contas Pagas (clique para expandir)</div>
                <div style="display:none;">
                ${contasLoja.filter(c => c.paga).map(c => `
                    <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:12px;opacity:0.6;">
                        <span style="color:var(--text-muted);">✅ ${c.descricao} — ${c.vencimento}</span>
                        <span style="font-family:JetBrains Mono,monospace;">R$ ${(c.valor||0).toFixed(2)}</span>
                    </div>`).join('')}
                </div>
            </div>` : ''}
            `;
}
function calcularMetasAutomatico(lojaId, origem) {
    const select = document.getElementById('metaProdutoBase');
    if (!select || !select.value) return;

    const opt = select.options[select.selectedIndex];
    const precoVenda = parseFloat(opt.dataset.venda) || 0;
    const lucroUnit  = parseFloat(opt.dataset.lucro) || 0;

    if (precoVenda <= 0 || lucroUnit <= 0) return;

    const elUnidades    = document.getElementById('metaUnidades');
    const elFaturamento = document.getElementById('metaFaturamento');
    const elLucro       = document.getElementById('metaLucro');

    if (!elUnidades || !elFaturamento || !elLucro) return;

    if (origem === 'unidades' || !origem) {
        const un = parseFloat(elUnidades.value) || 0;
        if (un > 0) {
            elFaturamento.value = (un * precoVenda).toFixed(0);
            elLucro.value       = (un * lucroUnit).toFixed(0);
        }
    } else if (origem === 'faturamento') {
        const fat = parseFloat(elFaturamento.value) || 0;
        if (fat > 0) {
            const un = Math.ceil(fat / precoVenda);
            elUnidades.value = un;
            elLucro.value    = (un * lucroUnit).toFixed(0);
        }
    } else if (origem === 'lucro') {
        const lucro = parseFloat(elLucro.value) || 0;
        if (lucro > 0) {
            const un = Math.ceil(lucro / lucroUnit);
            elUnidades.value    = un;
            elFaturamento.value = (un * precoVenda).toFixed(0);
        }
    }
}
async function salvarMetaLoja(lojaId) {
    const metas = { ...(_ler('metas-lojas') || {}) };
    metas[lojaId] = {
        unidades:    parseFloat(document.getElementById('metaUnidades').value)    || 0,
        faturamento: parseFloat(document.getElementById('metaFaturamento').value) || 0,
        lucro:       parseFloat(document.getElementById('metaLucro').value)       || 0
    };
    await _salvar('metas-lojas', metas);
    mostrarMensagem('msg-meta', '✓ Meta salva!', 'success');
    setTimeout(() => renderLojaGestao(), 500);
}
async function adicionarConta(lojaId) {
    const desc  = document.getElementById('contaDesc').value.trim();
    const valor = parseFloat(document.getElementById('contaValor').value) || 0;
    const venc  = document.getElementById('contaVenc').value;
    if (!desc || valor <= 0 || !venc) { mostrarMensagem('msg-conta', 'Preencha descrição, valor e vencimento', 'error'); return; }

    const contas = { ...(_ler('contas-lojas') || {}) };
    if (!contas[lojaId]) contas[lojaId] = [];
    contas[lojaId].push({ id: Date.now(), descricao: desc, valor, vencimento: venc, categoria: document.getElementById('contaCategoria').value, paga: false });
    await _salvar('contas-lojas', contas);

    document.getElementById('contaDesc').value  = '';
    document.getElementById('contaValor').value = '';
    document.getElementById('contaVenc').value  = '';
    mostrarMensagem('msg-conta', '✓ Conta adicionada!', 'success');
    setTimeout(() => renderLojaGestao(), 300);
}
async function pagarConta(lojaId, contaId) {
    const contas = { ...(_ler('contas-lojas') || {}) };
    const idx = (contas[lojaId] || []).findIndex(c => c.id === contaId);
    if (idx !== -1) contas[lojaId][idx].paga = true;
    await _salvar('contas-lojas', contas);
    renderLojaGestao();
}
async function deletarConta(lojaId, contaId) {
    if (!confirm('Deletar esta conta?')) return;
    const contas = { ...(_ler('contas-lojas') || {}) };
    contas[lojaId] = (contas[lojaId] || []).filter(c => c.id !== contaId);
    await _salvar('contas-lojas', contas);
    renderLojaGestao();
}
function adicionarLinhaAcao() {
    const container = document.getElementById('objAcoesContainer');
    const div = document.createElement('div');
    div.style.cssText = 'display:flex;gap:8px;margin-bottom:6px;';
    div.innerHTML = `
                <input type="text" class="obj-acao-input" placeholder="Ex: Ligar para fornecedor" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 10px;border-radius:8px;font-family:inherit;font-size:13px;">
                <button onclick="this.parentElement.remove()" class="btn-danger" style="padding:6px 10px;font-size:12px;flex-shrink:0;">✕</button>
            `;
    container.appendChild(div);
}
async function adicionarObjetivo(lojaId) {
    const titulo = document.getElementById('objTitulo').value.trim();
    if (!titulo) { mostrarMensagem('msg-obj', 'Digite o título do objetivo', 'error'); return; }

    const acoes = [...document.querySelectorAll('.obj-acao-input')]
        .map(el => el.value.trim())
        .filter(t => t.length > 0)
        .map(texto => ({ texto, feita: false }));

    const objetivos = { ...(_ler('objetivos-lojas') || {}) };
    if (!objetivos[lojaId]) objetivos[lojaId] = [];
    objetivos[lojaId].push({
        id:         Date.now(),
        titulo,
        categoria:  document.getElementById('objCategoria').value,
        descricao:  document.getElementById('objDesc').value,
        custo:      parseFloat(document.getElementById('objCusto')?.value) || 0,
        prazo:      document.getElementById('objPrazo').value,
        prioridade: document.getElementById('objPrioridade').value,
        status:     'pendente',
        progresso:  0,
        acoes
    });
    await _salvar('objetivos-lojas', objetivos);

    document.getElementById('objTitulo').value = '';
    document.getElementById('objDesc').value   = '';
    document.getElementById('objPrazo').value  = '';
    if (document.getElementById('objCusto')) document.getElementById('objCusto').value = '';
    // Limpar ações - manter só a primeira linha
    const container = document.getElementById('objAcoesContainer');
    container.innerHTML = `
                <div style="display:flex;gap:8px;margin-bottom:6px;">
                    <input type="text" class="obj-acao-input" placeholder="Ex: Pesquisar fornecedores" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 10px;border-radius:8px;font-family:inherit;font-size:13px;">
                    <button onclick="adicionarLinhaAcao()" class="btn-secondary" style="padding:6px 12px;font-size:12px;flex-shrink:0;">+ Ação</button>
                </div>`;
    mostrarMensagem('msg-obj', '✓ Objetivo adicionado!', 'success');
    setTimeout(() => renderLojaGestao(), 300);
}
async function atualizarProgressoObjetivo(lojaId, objId, valor) {
    const objetivos = { ...(_ler('objetivos-lojas') || {}) };
    const idx = (objetivos[lojaId] || []).findIndex(o => o.id === objId);
    if (idx !== -1) {
        objetivos[lojaId][idx].progresso = parseInt(valor);
        if (parseInt(valor) === 100) objetivos[lojaId][idx].status = 'concluido';
    }
    await _salvar('objetivos-lojas', objetivos);
    const barras = document.querySelectorAll(`[data-prog="${objId}"]`);
    barras.forEach(b => b.style.width = valor + '%');
}
async function toggleAcao(lojaId, objId, acoesIdx, feita) {
    const objetivos = { ...(_ler('objetivos-lojas') || {}) };
    const obj = (objetivos[lojaId] || []).find(o => o.id === objId);
    if (obj && obj.acoes?.[acoesIdx] !== undefined) {
        obj.acoes[acoesIdx].feita = feita;
        const todasFeitas = obj.acoes.every(a => a.feita);
        if (todasFeitas) obj.status = 'concluido';
    }
    await _salvar('objetivos-lojas', objetivos);
    setTimeout(() => renderLojaGestao(), 200);
}
async function atualizarStatusObjetivo(lojaId, objId, novoStatus) {
    const objetivos = { ...(_ler('objetivos-lojas') || {}) };
    const idx = (objetivos[lojaId] || []).findIndex(o => o.id === objId);
    if (idx !== -1) objetivos[lojaId][idx].status = novoStatus;
    await _salvar('objetivos-lojas', objetivos);
    renderLojaGestao();
}
async function deletarObjetivo(lojaId, objId) {
    if (!confirm('Deletar este objetivo?')) return;
    const objetivos = { ...(_ler('objetivos-lojas') || {}) };
    objetivos[lojaId] = (objetivos[lojaId] || []).filter(o => o.id !== objId);
    await _salvar('objetivos-lojas', objetivos);
    renderLojaGestao();
}
function abrirNovaCompraLoja() {
    const lojaId = document.getElementById('lojaGestaoSelect')?.value;
    if (!lojaId) { alert('Selecione uma loja primeiro'); return; }

    // Encontrar caixa vinculado a esta loja
    const caixas = _ler('fin-caixas') || [];
    const caixaLoja = caixas.find(c => c.lojaId == lojaId && c.tipo !== '_pessoal' && c.tipo !== '_reserva');

    // Navegar para aba Financeiro > Próximas Compras
    const btnFin = document.querySelector('[data-tab="financeiro"]');
    if (btnFin) btnFin.click();

    setTimeout(() => {
        const btnCompras = document.querySelector('[data-fin-sub="sub-fin-compras"]');
        if (btnCompras) btnCompras.click();

        // Pré-selecionar o caixa da loja
        if (caixaLoja) {
            setTimeout(() => {
                const sel = document.getElementById('finCompraCaixa');
                if (sel) {
                    sel.value = caixaLoja.id;
                    // Mostrar aviso de contexto
                    const msg = document.getElementById('msg-fin-compra');
                    if (msg) {
                        msg.innerHTML = `<div style="background:rgba(124,58,237,0.1);border:1px solid rgba(124,58,237,0.3);border-radius:8px;padding:8px 12px;font-size:12px;color:var(--purple-light);">📍 Criando compra para <strong>${(_ler('lojas')||[]).find(l=>l.id==lojaId)?.nome||'loja'}</strong> — caixa pré-selecionado</div>`;
                        setTimeout(() => { if(msg) msg.innerHTML=''; }, 4000);
                    }
                }
            }, 300);
        } else {
            setTimeout(() => {
                alert('Nenhum caixa vinculado a esta loja. Crie um caixa em Financeiro → Contas e Caixas e vincule-o à loja.');
            }, 300);
        }
    }, 200);
}
// ═══════════════════════════════════════════════════
// COMPRA PROGRAMADA NA ABA LOJA
// ═══════════════════════════════════════════════════
function renderComprasLoja(lojaId) {
    const el = document.getElementById('loja-compras-content');
    if (!el) return;
    if (!lojaId) { el.innerHTML = '<div class="no-data" style="padding:60px 20px;">Selecione uma loja acima</div>'; return; }

    const lojas    = _ler('lojas')      || [];
    const produtos = _ler('produtos')   || [];
    const vendas   = _ler('vendas')     || [];
    const compras  = _ler('fin-compras')|| [];
    const caixas   = _ler('fin-caixas') || [];
    const obrigacoes = _ler('fin-obrigacoes') || [];
    const contas_mes = _ler('contas-mes') || [];

    const loja       = lojas.find(l => l.id == lojaId);
    if (!loja) return;

    // Produtos e vendas da loja
    const produtosLoja = produtos.filter(p => p.loja == lojaId || p.lojaId == lojaId);
    const vendasLoja   = vendas.filter(v => produtosLoja.some(p => p.id == v.produtoId || p.nome === v.produtoNome));

    // Compras vinculadas à loja (pelo caixa ou pelo produto)
    const caixasLoja   = caixas.filter(c => c.lojaId == lojaId && c.tipo !== '_pessoal' && c.tipo !== '_reserva');
    const caixaIds     = new Set(caixasLoja.map(c => String(c.id)));
    const comprasLoja  = compras.filter(c =>
        caixaIds.has(String(c.caixaId)) ||
        (c.itens||[]).some(item => produtosLoja.some(p => String(p.id) === String(item.produtoId)))
    );

    // Saldo total dos caixas da loja
    const saldoTotal   = caixasLoja.reduce((s, c) => s + calcularSaldoCaixa(c.id).saldo, 0);
    const saldoDisp    = caixasLoja.reduce((s, c) => s + calcularSaldoCaixa(c.id).saldoDisponivel, 0);

    // Cálculo do mês atual
    const hoje    = new Date();
    const mesAtual= `${hoje.getFullYear()}-${String(hoje.getMonth()+1).padStart(2,'0')}`;
    const vendasMes = vendasLoja.filter(v => v.data?.startsWith(mesAtual));
    const lucroMes  = vendasMes.reduce((s, v) => s + (v.lucroTotal || 0), 0);
    const fatMes    = vendasMes.reduce((s, v) => s + ((v.precoFinal||0) * (v.quantidade||0)), 0);

    // Pró-labore (30% do lucro)
    const PROLABORE_PCT = 0.30;
    const proLabore = lucroMes * PROLABORE_PCT;

    // Despesas empresariais do mês (obrigações + contas_mes vinculadas à loja)
    const despesasMes = [
        ...obrigacoes.filter(o => {
            if (!o.vencimento || o.vencimento.slice(0,7) !== mesAtual) return false;
            return caixaIds.has(String(o.caixaId));
        }),
        ...contas_mes.filter(c => c.tipo === 'empresarial' && c.lojaId == lojaId && c.mes === mesAtual)
    ].reduce((s, o) => s + (parseFloat(o.valor) || 0), 0);

    const caixoLivreAposDespesas = saldoDisp - proLabore - despesasMes;

    // Patrimônio: estoque em custo + saldo caixas
    const estoqueData = _ler('estoque') || {};
    const valorEstoque = produtosLoja.reduce((s, p) => {
        const est = estoqueData[String(p.id)];
        const qtd = est?.quantidade || 0;
        return s + qtd * (parseFloat(p.precoCusto || p.custoDireto) || 0);
    }, 0);
    const patrimônioAtual = saldoTotal + valorEstoque;

    // ── Render ──
    if (!comprasLoja.length) {
        el.innerHTML = `
                <!-- Painel financeiro mesmo sem compras -->
                ${_renderPainelFinLoja(loja, saldoTotal, saldoDisp, fatMes, lucroMes, proLabore, despesasMes, caixoLivreAposDespesas, patrimônioAtual, valorEstoque)}
                <div class="no-data" style="margin-top:16px;">
                    Nenhuma compra programada para esta loja ainda.<br>
                    <span style="font-size:12px;color:var(--text-dim);">Cadastre em <strong>Financeiro → Próximas Compras</strong> vinculando o caixa desta loja.</span>
                </div>`;
        return;
    }

    el.innerHTML = `
            <!-- Painel financeiro -->
            ${_renderPainelFinLoja(loja, saldoTotal, saldoDisp, fatMes, lucroMes, proLabore, despesasMes, caixoLivreAposDespesas, patrimônioAtual, valorEstoque)}

            <!-- Compras programadas -->
            <div style="font-size:14px;font-weight:800;color:var(--text-main);margin:20px 0 12px;">🛒 Compras Programadas</div>
            ${comprasLoja.map(c => {
        const caixa    = caixas.find(cx => cx.id == c.caixaId);
        const saldoCx  = calcularSaldoCaixa(c.caixaId).saldoDisponivel;
        const pct      = c.valorTotal > 0 ? Math.min((saldoCx / c.valorTotal) * 100, 100) : 0;
        const temCap   = saldoCx >= c.valorTotal;
        const falta    = Math.max(c.valorTotal - saldoCx, 0);
        const itens    = c.itens || [];

        // Simular patrimônio após compra
        const patrimonioPosCOmpra = patrimônioAtual + c.valorTotal * 1.5; // estoque + valor comprado
        const caixoAposCompra     = caixoLivreAposDespesas - c.valorTotal;

        // Estimar meses para acumular
        const lucroLivreMes = Math.max(lucroMes - proLabore - despesasMes, 0);
        const mesesParaCompra = lucroLivreMes > 0 ? Math.ceil(falta / lucroLivreMes) : null;

        return `
                <div class="form-section" style="margin-bottom:16px;border-left:3px solid ${temCap?'var(--green)':'var(--purple)'};padding-left:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
                        <div>
                            <div style="font-size:15px;font-weight:700;color:var(--text-main);">${itens.length > 1 ? `${itens.length} produtos` : (itens[0]?.nome || 'Compra')}</div>
                            <div style="font-size:12px;color:var(--text-muted);">Caixa: ${caixa?.nome||'?'} ${c.prazo?'· Prazo: '+c.prazo:''}</div>
                        </div>
                        ${temCap ? `<div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.3);border-radius:8px;padding:6px 12px;font-size:12px;font-weight:700;color:var(--green);">🔔 Capital disponível!</div>` : ''}
                    </div>

                    <!-- Barra de progresso principal -->
                    <div style="margin-bottom:14px;">
                        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;">
                            <span style="color:var(--text-muted);">Acúmulo no caixa</span>
                            <span style="font-weight:800;font-size:16px;color:${temCap?'var(--green)':'var(--purple-light)'};">${pct.toFixed(1)}%</span>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:8px;height:14px;overflow:hidden;margin-bottom:6px;">
                            <div style="width:${pct}%;background:${temCap?'var(--green)':'linear-gradient(90deg,var(--purple),var(--blue))'};height:100%;border-radius:8px;transition:width 0.5s;"></div>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-dim);">
                            <span>Tem: <strong style="color:var(--blue);">R$ ${saldoCx.toFixed(0)}</strong></span>
                            <span>Precisa: <strong style="color:var(--text-main);">R$ ${c.valorTotal.toFixed(0)}</strong></span>
                            ${!temCap?`<span>Falta: <strong style="color:var(--red);">R$ ${falta.toFixed(0)}</strong></span>`:''}
                        </div>
                    </div>

                    <!-- KPIs da simulação -->
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-bottom:14px;">
                        ${mesesParaCompra ? `
                        <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Previsão de acúmulo</div>
                            <div style="font-size:20px;font-weight:800;color:${mesesParaCompra<=2?'var(--green)':mesesParaCompra<=4?'#ffc107':'var(--text-main)'};">${mesesParaCompra} ${mesesParaCompra===1?'mês':'meses'}</div>
                            <div style="font-size:10px;color:var(--text-dim);">na velocidade atual</div>
                        </div>` : ''}
                        <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Caixa após compra</div>
                            <div style="font-size:20px;font-weight:800;color:${caixoAposCompra>=0?'var(--green)':'var(--red)'};">R$ ${caixoAposCompra.toFixed(0)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">livre após despesas</div>
                        </div>
                        <div style="background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:10px;padding:12px;text-align:center;">
                            <div style="font-size:9px;color:var(--purple-light);text-transform:uppercase;margin-bottom:4px;">Patrimônio após compra</div>
                            <div style="font-size:20px;font-weight:800;color:var(--purple-light);">R$ ${(patrimônioAtual + c.valorTotal).toFixed(0)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">estoque + caixa estimado</div>
                        </div>
                        ${itens.length ? `
                        <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:10px;padding:12px;text-align:center;">
                            <div style="font-size:9px;color:var(--green);text-transform:uppercase;margin-bottom:4px;">Lucro potencial</div>
                            <div style="font-size:20px;font-weight:800;color:var(--green);">R$ ${itens.reduce((s,i)=>{
                        const p=produtos.find(x=>String(x.id)===String(i.produtoId));
                        return s + (p ? ((parseFloat(p.precoVenda)||0)-(i.custoUnit||0))*i.qtd : 0);
                    },0).toFixed(0)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">se vender tudo</div>
                        </div>` : ''}
                    </div>

                    <!-- Lista de itens -->
                    ${itens.length ? `
                    <div style="background:var(--bg-surface);border-radius:8px;overflow:hidden;">
                        ${itens.map(item => `
                        <div style="display:flex;justify-content:space-between;padding:8px 12px;border-bottom:1px solid var(--border);font-size:12px;">
                            <span style="color:var(--text-main);">${item.nome} × ${item.qtd}</span>
                            <span style="font-weight:600;color:#ffc107;">R$ ${item.custoTotal.toFixed(0)}</span>
                        </div>`).join('')}
                        <div style="display:flex;justify-content:space-between;padding:8px 12px;font-size:13px;font-weight:700;background:var(--bg-hover);">
                            <span style="color:var(--text-muted);">Total</span>
                            <span style="color:var(--text-main);">R$ ${c.valorTotal.toFixed(2)}</span>
                        </div>
                    </div>` : ''}

                    ${c.obs?`<div style="font-size:12px;color:var(--text-dim);margin-top:8px;font-style:italic;">${c.obs}</div>`:''}
                </div>`;
    }).join('')}`;
}
function _renderPainelFinLoja(loja, saldoTotal, saldoDisp, fatMes, lucroMes, proLabore, despesasMes, caixoLivre, patrimônio, valorEstoque) {
    return `
            <div class="form-section" style="margin-bottom:16px;background:linear-gradient(135deg,rgba(124,58,237,0.05),transparent);">
                <div style="font-size:14px;font-weight:800;color:var(--text-main);margin-bottom:14px;">💰 Situação Financeira — ${loja.nome}</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(155px,1fr));gap:10px;margin-bottom:14px;">
                    <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Faturamento mês</div>
                        <div style="font-size:18px;font-weight:800;color:var(--blue);">R$ ${fatMes.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:var(--green);text-transform:uppercase;margin-bottom:4px;">Lucro bruto mês</div>
                        <div style="font-size:18px;font-weight:800;color:var(--green);">R$ ${lucroMes.toFixed(0)}</div>
                    </div>
                    <div style="background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:#ffc107;text-transform:uppercase;margin-bottom:4px;">Pró-labore (30%)</div>
                        <div style="font-size:18px;font-weight:800;color:#ffc107;">R$ ${proLabore.toFixed(0)}</div>
                    </div>
                    <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:var(--red);text-transform:uppercase;margin-bottom:4px;">Despesas mês</div>
                        <div style="font-size:18px;font-weight:800;color:var(--red);">R$ ${despesasMes.toFixed(0)}</div>
                    </div>
                    <div style="background:${caixoLivre>=0?'var(--green-bg)':'rgba(255,77,77,0.06)'};border:1px solid ${caixoLivre>=0?'rgba(16,185,129,0.2)':'rgba(255,77,77,0.2)'};border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:${caixoLivre>=0?'var(--green)':'var(--red)'};text-transform:uppercase;margin-bottom:4px;">Caixa livre</div>
                        <div style="font-size:18px;font-weight:800;color:${caixoLivre>=0?'var(--green)':'var(--red)'};">R$ ${caixoLivre.toFixed(0)}</div>
                        <div style="font-size:9px;color:var(--text-dim);">após pró-labore+despesas</div>
                    </div>
                    <div style="background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:10px;padding:12px;text-align:center;">
                        <div style="font-size:9px;color:var(--purple-light);text-transform:uppercase;margin-bottom:4px;">Patrimônio total</div>
                        <div style="font-size:18px;font-weight:800;color:var(--purple-light);">R$ ${patrimônio.toFixed(0)}</div>
                        <div style="font-size:9px;color:var(--text-dim);">caixa R$ ${saldoTotal.toFixed(0)} + estoque R$ ${valorEstoque.toFixed(0)}</div>
                    </div>
                </div>
            </div>`;
}
