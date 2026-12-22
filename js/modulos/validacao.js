// Validação de produtos

function mudarSubVal(btn) {
    document.querySelectorAll('#validacao .sub-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#validacao .sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(btn.dataset.sub).style.display = 'block';
    if (btn.dataset.sub === 'sub-val-lista')      renderListaValidacoes();
    if (btn.dataset.sub === 'sub-val-novo')       carregarPlaybooksValidacao();
    if (btn.dataset.sub === 'sub-val-prospeccoes') renderProspeccoes();
    if (btn.dataset.sub === 'sub-val-kanban')     renderKanban();
    if (btn.dataset.sub === 'sub-val-criativos')  renderComparativoCriativos();
    if (btn.dataset.sub === 'sub-val-comparativo')renderComparativoPlaybooksAnuncios();
}
function abrirProdutoDetalhe(id) {
    // Esconder todas as sub-abas e mostrar a de produto
    document.querySelectorAll('#validacao .sub-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#validacao .sub-content').forEach(s => s.style.display = 'none');
    document.getElementById('sub-val-produto').style.display = 'block';
    renderProdutoDetalhe(id);
}
function carregarPlaybooksValidacao() {
    const playbooks = _ler('playbooks') || [];
    const container = document.getElementById('val-playbooks-check');
    if (!container) return;
    if (!playbooks.length) {
        container.innerHTML = '<span style="color:var(--text-dim);font-size:13px;">Nenhum playbook cadastrado ainda</span>';
        return;
    }
    container.innerHTML = playbooks.map(pb => `
                <label style="display:flex;align-items:center;gap:6px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:6px 12px;cursor:pointer;font-size:13px;">
                    <input type="checkbox" value="${pb.id}" style="accent-color:var(--green);">
                    ${pb.nome}
                </label>`).join('');
}
function calcularViabilidade() {
    const custo      = parseFloat(document.getElementById('valCusto').value) || 0;
    const frete      = parseFloat(document.getElementById('valFrete').value) || 0;
    const outros     = parseFloat(document.getElementById('valOutrosCustos').value) || 0;
    const comissao   = parseFloat(document.getElementById('valComissao').value) || 0;
    const venda      = parseFloat(document.getElementById('valPrecoVenda').value) || 0;
    const orcDiario  = parseFloat(document.getElementById('valOrcamento').value) || 20;
    const mercado    = parseFloat(document.getElementById('valPrecoMercado')?.value) || 0;

    if (custo <= 0 || venda <= 0) {
        document.getElementById('val-preview').style.display = 'none';
        return;
    }

    const custoTotal  = custo + frete + outros + comissao;
    const margem      = venda - custoTotal;
    const margemPct   = venda > 0 ? (margem / venda * 100) : 0;
    const orcMensal   = orcDiario * 30;

    const cplEstimado = 2;
    const taxaConv    = 0.08;
    const leadsEstMes = orcMensal / cplEstimado;
    const vendasEstMes= Math.floor(leadsEstMes * taxaConv);
    const receitaEstMes = vendasEstMes * venda;
    const lucroEstMes = vendasEstMes * margem;
    const proLabore   = lucroEstMes * 0.30;
    const lucroLiq    = lucroEstMes - proLabore;
    const estoqueRec  = Math.ceil(vendasEstMes * 1.3);
    const investEstoque = estoqueRec * custoTotal;
    const roi         = investEstoque > 0 ? ((receitaEstMes - investEstoque) / investEstoque * 100) : 0;

    const corMargem   = margemPct >= 30 ? 'var(--green)' : margemPct >= 15 ? '#ffc107' : 'var(--red)';
    const corROI      = roi >= 50 ? 'var(--green)' : roi >= 20 ? '#ffc107' : 'var(--red)';
    const corVendas   = vendasEstMes >= 5 ? 'var(--green)' : vendasEstMes >= 2 ? '#ffc107' : 'var(--red)';

    document.getElementById('val-kpis-preview').innerHTML = [
        { l:'Custo Total/un',     v:'R$ '+custoTotal.toFixed(2),      c:'#ffc107' },
        { l:'Margem/un',          v:'R$ '+margem.toFixed(2),          c: corMargem },
        { l:'Margem %',           v: margemPct.toFixed(1)+'%',        c: corMargem },
        { l:'Leads est./mês',     v: Math.round(leadsEstMes)+' leads', c:'var(--blue)' },
        { l:'Vendas est./mês',    v: vendasEstMes+' un',              c: corVendas },
        { l:'Receita est./mês',   v:'R$ '+receitaEstMes.toFixed(0),   c:'var(--blue)' },
        { l:'Lucro est./mês',     v:'R$ '+lucroEstMes.toFixed(0),     c:'var(--green)' },
        { l:'Pró-labore (30%)',   v:'R$ '+proLabore.toFixed(0),       c:'#ffc107' },
        { l:'Lucro líquido',      v:'R$ '+lucroLiq.toFixed(0),        c:'var(--green)' },
        { l:'Estoque recomendado',v: estoqueRec+' un',                c:'var(--text-main)' },
        { l:'Investimento estoque',v:'R$ '+investEstoque.toFixed(0),  c:'#ffc107' },
        { l:'ROI estimado',       v: roi.toFixed(0)+'%',              c: corROI },
    ].map(k => `
                <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">${k.l}</div>
                    <div style="font-size:16px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;">${k.v}</div>
                </div>`).join('');

    // ── PREÇOS RECOMENDADOS ──
    const precoMinimo    = custoTotal * 1.15;  // 15% acima do custo — sobrevivência
    const precoIdeal     = custoTotal / 0.65;  // margem de 35%
    const precoPremium   = custoTotal / 0.55;  // margem de 45%
    // Preços psicológicos (arredonda para X97 ou X99)
    const psico = (p) => {
        const base = Math.floor(p / 10) * 10;
        const opcoes = [base - 3, base - 1, base + 7, base + 9];
        return opcoes.find(o => o > p*0.9) || Math.round(p);
    };

    const elPrecos = document.getElementById('val-precos-recomendados');
    if (elPrecos) {
        const difMinimo  = venda > 0 ? ((venda - precoMinimo) / precoMinimo * 100) : 0;
        const difIdeal   = venda > 0 ? ((venda - precoIdeal)  / precoIdeal  * 100) : 0;
        const corDifMin  = difMinimo >= 0 ? 'var(--green)' : 'var(--red)';
        const corDifIdeal= difIdeal  >= 0 ? 'var(--green)' : 'var(--red)';

        elPrecos.style.display = 'block';
        elPrecos.innerHTML = `
                    <div style="font-size:12px;font-weight:600;color:var(--blue);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">💡 Preços Recomendados</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:10px;">
                        <div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.2);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:var(--red);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">⚠️ Preço Mínimo</div>
                            <div style="font-size:20px;font-weight:700;color:var(--red);font-family:JetBrains Mono,monospace;">R$ ${psico(precoMinimo)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">15% acima do custo</div>
                            <div style="font-size:10px;color:${corDifMin};margin-top:3px;">Seu preço: ${difMinimo >= 0 ? '+' : ''}${difMinimo.toFixed(0)}%</div>
                        </div>
                        <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.3);border-radius:8px;padding:12px;text-align:center;position:relative;">
                            <div style="position:absolute;top:-8px;left:50%;transform:translateX(-50%);background:var(--green);color:#000;font-size:9px;font-weight:700;padding:2px 8px;border-radius:10px;">RECOMENDADO</div>
                            <div style="font-size:10px;color:var(--green);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">✅ Preço Ideal</div>
                            <div style="font-size:20px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${psico(precoIdeal)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">Margem de 35%</div>
                            <div style="font-size:10px;color:${corDifIdeal};margin-top:3px;">Seu preço: ${difIdeal >= 0 ? '+' : ''}${difIdeal.toFixed(0)}%</div>
                        </div>
                        <div style="background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:12px;text-align:center;">
                            <div style="font-size:10px;color:#ffc107;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:4px;">🚀 Preço Premium</div>
                            <div style="font-size:20px;font-weight:700;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${psico(precoPremium)}</div>
                            <div style="font-size:10px;color:var(--text-dim);">Margem de 45%</div>
                            <div style="font-size:10px;color:var(--text-dim);margin-top:3px;">Se o mercado permitir</div>
                        </div>
                    </div>
                    <div style="font-size:11px;color:var(--text-muted);background:var(--bg-hover);padding:8px 12px;border-radius:6px;">
                        💡 <strong style="color:var(--text-main);">Preços psicológicos aplicados automaticamente</strong> — números terminados em 7 ou 9 convertem melhor que números redondos.
                    </div>`;
    }

    // ── ANÁLISE DE MERCADO ──
    const elMercado = document.getElementById('val-analise-mercado');
    if (elMercado && mercado > 0) {
        const difMercado = ((venda - mercado) / mercado * 100);
        const corDif     = difMercado <= -10 ? 'var(--green)' : difMercado <= 5 ? '#ffc107' : 'var(--red)';
        const labelDif   = difMercado <= -15 ? '🟢 Muito competitivo' : difMercado <= -5 ? '🟢 Abaixo do mercado' : difMercado <= 5 ? '🟡 Na média do mercado' : '🔴 Acima do mercado';

        elMercado.style.display = 'block';
        elMercado.innerHTML = `
                    <div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">🏪 Análise de Posicionamento no Mercado</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
                        <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Preço médio mercado</div>
                            <div style="font-size:18px;font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">R$ ${mercado.toFixed(0)}</div>
                        </div>
                        <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Seu preço</div>
                            <div style="font-size:18px;font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">R$ ${venda.toFixed(0)}</div>
                        </div>
                        <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                            <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Diferença</div>
                            <div style="font-size:18px;font-weight:700;color:${corDif};font-family:JetBrains Mono,monospace;">${difMercado >= 0 ? '+' : ''}${difMercado.toFixed(1)}%</div>
                        </div>
                    </div>
                    <div style="margin-top:10px;background:${corDif}15;border:1px solid ${corDif}30;border-radius:8px;padding:10px;font-size:12px;font-weight:600;color:${corDif};">
                        ${labelDif} — ${difMercado <= -5 ? 'Você tem vantagem competitiva de preço. Considere subir um pouco para aumentar margem.' : difMercado <= 5 ? 'Você está na média. Seu diferencial precisa ser atendimento ou condição de pagamento.' : 'Seu preço está acima do mercado. Revise se consegue reduzir custos ou justifique o premium com diferenciais claros.'}
                    </div>`;
    } else if (elMercado) {
        elMercado.style.display = 'none';
    }

    // Atualizar posicionamento de concorrentes
    atualizarPosicionamento();
    // Atualizar elasticidade
    calcularElasticidade();
    // Reset simulador
    simularDesconto();

    document.getElementById('val-preview').style.display = 'block';
}
function simularDesconto() {
    const pct  = parseFloat(document.getElementById('val-desc-pct')?.value) || 0;
    const venda = parseFloat(document.getElementById('valPrecoVenda')?.value) || 0;
    const custo = (parseFloat(document.getElementById('valCusto')?.value)||0) +
                  (parseFloat(document.getElementById('valFrete')?.value)||0) +
                  (parseFloat(document.getElementById('valOutrosCustos')?.value)||0) +
                  (parseFloat(document.getElementById('valComissao')?.value)||0);
    const el = document.getElementById('val-desc-resultado');
    if (!el || venda <= 0 || pct <= 0) return;

    const precoComDesc = venda * (1 - pct/100);
    const margemSem   = venda - custo;
    const margemCom   = precoComDesc - custo;
    const margemPctSem= venda > 0 ? (margemSem/venda*100) : 0;
    const margemPctCom= precoComDesc > 0 ? (margemCom/precoComDesc*100) : 0;
    const impacto     = margemPctSem > 0 ? ((margemPctCom - margemPctSem)/margemPctSem*100) : 0;

    const cor = margemCom > 0 ? (impacto > -30 ? '#ffc107' : 'var(--red)') : 'var(--red)';
    el.innerHTML = `
                <span style="color:var(--text-main);">R$ ${precoComDesc.toFixed(2)} → Margem: </span>
                <span style="color:${cor};font-weight:700;">R$ ${margemCom.toFixed(2)} (${margemPctCom.toFixed(1)}%)</span>
                <span style="color:${cor};"> · Impacto: ${impacto.toFixed(0)}% na margem</span>
                ${margemCom <= 0 ? '<span style="color:var(--red);font-weight:700;"> ⚠️ PREJUÍZO!</span>' : ''}`;
}
function adicionarConcorrente() {
    const container = document.getElementById('val-concorrentes-container');
    const div = document.createElement('div');
    div.className = 'val-conc-row';
    div.style.cssText = 'display:grid;grid-template-columns:1fr 120px 1fr auto;gap:10px;margin-bottom:8px;align-items:end;';
    div.innerHTML = `
                <div class="form-group" style="margin:0;"><input type="text" class="val-conc-nome" placeholder="Concorrente" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <div class="form-group" style="margin:0;"><input type="number" class="val-conc-preco" placeholder="R$" step="0.01" oninput="calcularViabilidade()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <div class="form-group" style="margin:0;"><input type="text" class="val-conc-dif" placeholder="Diferencial" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <button onclick="this.closest('.val-conc-row').remove();atualizarPosicionamento()" class="btn-danger" style="padding:8px 10px;font-size:12px;">✕</button>`;
    container.appendChild(div);
}
function atualizarPosicionamento() {
    const el = document.getElementById('val-posicionamento');
    if (!el) return;
    const venda = parseFloat(document.getElementById('valPrecoVenda')?.value) || 0;
    if (!venda) { el.innerHTML = ''; return; }

    const concorrentes = [...document.querySelectorAll('.val-conc-row')].map(row => ({
        nome:  row.querySelector('.val-conc-nome')?.value.trim(),
        preco: parseFloat(row.querySelector('.val-conc-preco')?.value) || 0,
        dif:   row.querySelector('.val-conc-dif')?.value.trim()
    })).filter(c => c.nome && c.preco > 0);

    if (!concorrentes.length) { el.innerHTML = ''; return; }

    // Ordenar todos (você + concorrentes) por preço
    const todos = [{ nome: '⭐ VOCÊ', preco: venda, dif: 'Seu produto', eu: true }, ...concorrentes]
        .sort((a,b) => a.preco - b.preco);
    const minPreco = todos[0].preco;
    const maxPreco = todos[todos.length-1].preco;
    const range = maxPreco - minPreco || 1;

    el.innerHTML = `
                <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📍 Posicionamento no mercado</div>
                ${todos.map(c => {
            const pct = ((c.preco - minPreco) / range * 100);
            const cor = c.eu ? 'var(--green)' : 'var(--text-muted)';
            return `
                    <div style="margin-bottom:8px;">
                        <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">
                            <span style="color:${cor};font-weight:${c.eu?'700':'400'};">${c.nome}</span>
                            <span style="color:${cor};font-family:JetBrains Mono,monospace;font-weight:${c.eu?'700':'400'};">R$ ${c.preco.toFixed(0)}${c.dif?' · '+c.dif:''}</span>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:4px;height:${c.eu?'10':'6'}px;position:relative;">
                            <div style="position:absolute;left:${pct}%;width:${c.eu?'10':'8'}px;height:${c.eu?'10':'6'}px;background:${cor};border-radius:50%;transform:translateX(-50%);"></div>
                        </div>
                    </div>`;
        }).join('')}`;
}
function adicionarTesteElasticidade() {
    const container = document.getElementById('val-elasticidade-container');
    const div = document.createElement('div');
    div.className = 'val-elast-row';
    div.style.cssText = 'display:grid;grid-template-columns:120px 100px 1fr auto;gap:10px;margin-bottom:8px;align-items:end;';
    div.innerHTML = `
                <div class="form-group" style="margin:0;"><input type="number" class="val-elast-preco" placeholder="R$" step="0.01" oninput="calcularElasticidade()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <div class="form-group" style="margin:0;"><input type="number" class="val-elast-conv" placeholder="0" min="0" oninput="calcularElasticidade()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <div class="form-group" style="margin:0;"><input type="text" class="val-elast-obs" placeholder="Observação" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;"></div>
                <button onclick="this.closest('.val-elast-row').remove();calcularElasticidade()" class="btn-danger" style="padding:8px 10px;font-size:12px;">✕</button>`;
    container.appendChild(div);
}
function calcularElasticidade() {
    const el = document.getElementById('val-elasticidade-resultado');
    if (!el) return;
    const custo = (parseFloat(document.getElementById('valCusto')?.value)||0) +
                  (parseFloat(document.getElementById('valFrete')?.value)||0) +
                  (parseFloat(document.getElementById('valOutrosCustos')?.value)||0) +
                  (parseFloat(document.getElementById('valComissao')?.value)||0);

    const testes = [...document.querySelectorAll('.val-elast-row')].map(row => ({
        preco: parseFloat(row.querySelector('.val-elast-preco')?.value) || 0,
        conv:  parseInt(row.querySelector('.val-elast-conv')?.value) || 0,
        obs:   row.querySelector('.val-elast-obs')?.value || ''
    })).filter(t => t.preco > 0 && t.conv > 0);

    if (testes.length < 1) { el.innerHTML = ''; return; }

    // Calcular receita e lucro por teste
    const comLucro = testes.map(t => ({
        ...t,
        margem:  t.preco - custo,
        lucroTotal: (t.preco - custo) * t.conv,
        receitaTotal: t.preco * t.conv
    })).sort((a,b) => b.lucroTotal - a.lucroTotal);

    const melhor = comLucro[0];

    el.innerHTML = `
                <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📊 Análise de Elasticidade</div>
                ${comLucro.map((t, i) => `
                <div style="background:${i===0?'var(--green-bg)':'var(--bg-hover)'};border:1px solid ${i===0?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:8px;padding:10px;margin-bottom:6px;display:grid;grid-template-columns:80px 80px 80px 80px 1fr;gap:10px;align-items:center;font-size:12px;">
                    <div><div style="font-size:9px;color:var(--text-dim);">PREÇO</div><div style="font-weight:700;color:${i===0?'var(--green)':'var(--text-main)'};font-family:JetBrains Mono,monospace;">${i===0?'🏆 ':''}R$${t.preco.toFixed(0)}</div></div>
                    <div><div style="font-size:9px;color:var(--text-dim);">CONVERSÕES</div><div style="font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">${t.conv}</div></div>
                    <div><div style="font-size:9px;color:var(--text-dim);">RECEITA</div><div style="font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">R$${t.receitaTotal.toFixed(0)}</div></div>
                    <div><div style="font-size:9px;color:var(--text-dim);">LUCRO TOTAL</div><div style="font-weight:700;color:${t.margem>0?'var(--green)':'var(--red)'};font-family:JetBrains Mono,monospace;">R$${t.lucroTotal.toFixed(0)}</div></div>
                    <div style="font-size:11px;color:var(--text-muted);">${t.obs}</div>
                </div>`).join('')}
                <div style="margin-top:8px;background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:8px;padding:10px;font-size:12px;color:var(--green);font-weight:600;">
                    🏆 Preço ótimo: R$ ${melhor.preco.toFixed(0)} — gerou maior lucro total (R$ ${melhor.lucroTotal.toFixed(0)}) com ${melhor.conv} conversões
                </div>`;
}
function calcularDataFim() {
    const dias = parseInt(document.getElementById('valPrazoDias').value) || 0;
    if (dias <= 0) { document.getElementById('valPrazoData').textContent = ''; return; }
    const dataFim = new Date();
    dataFim.setDate(dataFim.getDate() + dias);
    const fmt = dataFim.toLocaleDateString('pt-BR', { day:'2-digit', month:'long', year:'numeric' });
    document.getElementById('valPrazoData').textContent = `→ Termina em ${fmt}`;
    document.getElementById('valPrazo').value = _hojeLocal(dataFim);
}
function adicionarVendedor() {
    const container = document.getElementById('val-vendedores-container');
    const div = document.createElement('div');
    div.className = 'val-vendedor-row';
    div.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr auto;gap:10px;margin-bottom:8px;align-items:end;';
    div.innerHTML = `
                <div class="form-group" style="margin:0;">
                    <input type="text" class="val-vend-nome" placeholder="Nome do vendedor" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;">
                </div>
                <div class="form-group" style="margin:0;">
                    <input type="text" class="val-vend-contato" placeholder="WhatsApp / Contato" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;">
                </div>
                <div class="form-group" style="margin:0;">
                    <select class="val-vend-funcao" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="vendedor">Vendedor</option>
                        <option value="closer">Closer</option>
                        <option value="sdr">SDR</option>
                        <option value="proprietario">Proprietário</option>
                    </select>
                </div>
                <button onclick="this.closest('.val-vendedor-row').remove()" class="btn-danger" style="padding:8px 10px;font-size:12px;">✕</button>`;
    container.appendChild(div);
}
function adicionarObjecao() {
    const container = document.getElementById('val-objecoes-container');
    const div = document.createElement('div');
    div.className = 'val-objecao-row';
    div.style.cssText = 'display:grid;grid-template-columns:1fr 1fr auto;gap:10px;margin-bottom:8px;align-items:start;';
    div.innerHTML = `
                <div class="form-group" style="margin:0;">
                    <input type="text" class="val-obj-texto" placeholder="Ex: Preciso pensar" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;">
                </div>
                <div class="form-group" style="margin:0;">
                    <input type="text" class="val-obj-quebra" placeholder="Ex: Claro! O que exatamente te preocupa? Posso te ajudar a decidir..." style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;font-family:inherit;">
                </div>
                <button onclick="this.closest('.val-objecao-row').remove()" class="btn-danger" style="padding:8px 10px;font-size:12px;">✕</button>`;
    container.appendChild(div);
}
function previewFotoValidacao(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
        valFotoData = e.target.result;
        const container = document.getElementById('valFotoPreview');
        container.innerHTML = `<img src="${valFotoData}" style="width:100%;height:100%;object-fit:cover;">`;
    };
    reader.readAsDataURL(file);
}
let diarioTemp = [];
let valFotoData = null; // foto do produto em validação
function adicionarEntradaDiario() {
    const texto = document.getElementById('valDiarioTexto').value.trim();
    if (!texto) return;
    diarioTemp.push({ data: new Date().toLocaleDateString('pt-BR'), hora: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}), texto });
    document.getElementById('valDiarioTexto').value = '';
    const el = document.getElementById('val-diario-preview');
    el.innerHTML = diarioTemp.map(d => `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:6px;padding:8px 10px;margin-bottom:6px;font-size:12px;">
                    <span style="color:var(--text-dim);font-family:JetBrains Mono,monospace;">${d.data} ${d.hora}</span>
                    <span style="color:var(--text-main);margin-left:8px;">${d.texto}</span>
                </div>`).join('');
}
function adicionarCriativo() {
    const container = document.getElementById('val-criativos-container');
    const div = document.createElement('div');
    div.className = 'val-criativo-row';
    div.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr 120px 120px auto;gap:10px;margin-bottom:8px;align-items:end;';
    div.innerHTML = `
                <div class="form-group" style="margin:0;"><label>Tipo</label>
                    <select class="val-cri-tipo" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="video">🎥 Vídeo</option>
                        <option value="carrossel">📸 Carrossel</option>
                        <option value="imagem">🖼️ Imagem Estática</option>
                        <option value="ugc">👤 UGC</option>
                        <option value="stories">📱 Stories</option>
                    </select>
                </div>
                <div class="form-group" style="margin:0;"><label>Ângulo</label>
                    <select class="val-cri-angulo" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="preco">💰 Preço / Oferta</option>
                        <option value="dor">😰 Dor / Problema</option>
                        <option value="curiosidade">🤔 Curiosidade</option>
                        <option value="prova">⭐ Prova Social</option>
                        <option value="urgencia">⏰ Urgência</option>
                        <option value="beneficio">✅ Benefício</option>
                    </select>
                </div>
                <div class="form-group" style="margin:0;"><label>Descrição</label>
                    <input type="text" class="val-cri-desc" placeholder="Ex: Vídeo uso no trânsito" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                </div>
                <div class="form-group" style="margin:0;"><label>Gasto (R$)</label>
                    <input type="number" class="val-cri-gasto" placeholder="0" step="0.01" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                </div>
                <div class="form-group" style="margin:0;"><label>Leads gerados</label>
                    <input type="number" class="val-cri-leads" placeholder="0" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                </div>
                <button onclick="this.closest('.val-criativo-row').remove()" class="btn-danger" style="padding:8px 10px;font-size:12px;margin-top:18px;">✕</button>`;
    container.appendChild(div);
}
function renderKanban() {
    const validacoes = _ler('validacoes') || [];
    const metricas   = (_ler('metricas') || []);

    const colunas = [
        { status: 'cadastrado', label: '📋 Cadastrado', cor: 'var(--text-muted)',  desc: 'Produto criado, ainda não testado' },
        { status: 'testando',   label: '🧪 Testando',   cor: 'var(--blue)',        desc: 'Rodando anúncios e coletando dados' },
        { status: 'validado',   label: '✅ Validado',   cor: 'var(--green)',       desc: 'Critérios atingidos, pronto para comprar' },
        { status: 'escala',     label: '🚀 Escala',     cor: '#ffc107',            desc: 'Comprando e vendendo ativamente' },
        { status: 'pausado',    label: '⏸️ Pausa',      cor: 'var(--red)',         desc: 'Produto pausado ou reprovado' },
    ];

    // Migrar status antigos para os novos
    const mapaStatus = { aprovado: 'validado', reprovado: 'pausado' };

    const container = document.getElementById('val-kanban-content');
    container.innerHTML = `
                <style>
                    .kanban-col { background:var(--bg-card);border:1px solid var(--border);border-top:3px solid var(--col-cor);border-radius:10px;padding:12px;min-height:300px;transition:background 0.2s; }
                    .kanban-col.drag-over { background:var(--bg-hover);border-color:var(--green); }
                    .kanban-card { background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;margin-bottom:10px;overflow:hidden;cursor:grab;transition:transform 0.15s,box-shadow 0.15s; }
                    .kanban-card:active { cursor:grabbing; }
                    .kanban-card.dragging { opacity:0.4;transform:scale(0.97); }
                    .kanban-card:hover { border-color:var(--border-mid);box-shadow:0 4px 16px rgba(0,0,0,0.3); }
                </style>
                <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px;overflow-x:auto;">
                    ${colunas.map(col => `
                    <div class="kanban-col" id="col-${col.status}" style="--col-cor:${col.cor};"
                         ondragover="kanbanDragOver(event)" ondrop="kanbanDrop(event,'${col.status}')" ondragleave="kanbanDragLeave(event)">
                        <div style="margin-bottom:12px;">
                            <div style="font-size:13px;font-weight:600;color:${col.cor};">
                                ${col.label}
                                <span style="background:${col.cor}20;padding:1px 7px;border-radius:10px;font-size:11px;" id="count-${col.status}">
                                    ${validacoes.filter(v => (mapaStatus[v.status]||v.status) === col.status).length}
                                </span>
                            </div>
                            <div style="font-size:10px;color:var(--text-dim);margin-top:2px;">${col.desc}</div>
                        </div>
                        <div id="cards-${col.status}">
                            ${validacoes
                        .filter(v => (mapaStatus[v.status]||v.status) === col.status)
                        .map(v => buildKanbanCard(v, metricas, col.cor))
                        .join('')}
                            ${validacoes.filter(v => (mapaStatus[v.status]||v.status) === col.status).length === 0
                        ? `<div style="color:var(--text-dim);font-size:12px;text-align:center;padding:30px 10px;border:2px dashed var(--border);border-radius:8px;">Arraste aqui</div>`
                        : ''}
                        </div>
                    </div>`).join('')}
                </div>`;
}
function buildKanbanCard(v, metricas, corCol) {
    const metProd    = metricas.filter(m => m.produto === v.nome);
    const totalLeads = metProd.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const totalVend  = metProd.reduce((s,m) => s+(m.etapas?.[6]||0), 0);
    const totalTraf  = metProd.reduce((s,m) => s+(m.trafego||0), 0);
    const cplReal    = totalLeads > 0 ? totalTraf / totalLeads : null;
    const taxaConv   = totalLeads > 0 ? (totalVend / totalLeads * 100) : null;
    const temDados   = metProd.length > 0;
    const gastoTest  = (v.criativos||[]).reduce((s,c) => s+(parseFloat(c.gasto)||0), 0);

    const hoje = new Date();
    let diasTeste = 0;
    try {
        const p = (v.criadoEm||'').split('/');
        if (p.length === 3) diasTeste = Math.floor((hoje - new Date(`${p[2]}-${p[1]}-${p[0]}`)) / (1000*60*60*24));
    } catch(e) {}

    let diasRestLabel = '';
    if (v.prazo) {
        const dr = Math.ceil((new Date(v.prazo) - hoje) / (1000*60*60*24));
        diasRestLabel = dr > 0 ? `· <span style="color:#ffc107;">${dr}d restantes</span>` : `· <span style="color:var(--red);">Prazo vencido</span>`;
    }

    // Semáforo usando critérios do produto
    let corSem = 'var(--text-dim)', emojiSem = '⏳', labelSem = 'Sem dados';
    if (temDados) {
        const crits = v.criterios || {};
        const falhas = [];
        if (crits.cpl?.ativo  && cplReal  !== null && cplReal  > crits.cpl.valor)           falhas.push('CPL');
        if (crits.conv?.ativo && taxaConv !== null && taxaConv < crits.conv.valor)           falhas.push('Conv');
        if (crits.vendas?.ativo && totalVend < crits.vendas.valor)                           falhas.push('Vendas');
        if (crits.margem?.ativo && (v.margemPct||0) < crits.margem.valor)                   falhas.push('Margem');

        if (falhas.length === 0)     { corSem = 'var(--green)'; emojiSem = '🟢'; labelSem = 'Aprovável'; }
        else if (falhas.length === 1){ corSem = '#ffc107';      emojiSem = '🟡'; labelSem = `Quase (${falhas[0]})`; }
        else                         { corSem = 'var(--red)';   emojiSem = '🔴'; labelSem = `${falhas.length} falhas`; }
    }

    return `
            <div class="kanban-card" id="card-${v.id}" draggable="true"
                 ondragstart="kanbanDragStart(event,${v.id})"
                 ondragend="kanbanDragEnd(event)"
                 onclick="abrirProdutoDetalhe(${v.id})"
                 style="cursor:pointer;">

                <!-- Foto grande e legível -->
                ${v.foto
            ? `<div style="position:relative;">
                        <img src="${v.foto}" style="width:100%;height:140px;object-fit:cover;display:block;">
                        <div style="position:absolute;bottom:0;left:0;right:0;background:linear-gradient(transparent,rgba(0,0,0,0.85));padding:8px 10px;">
                            <div style="font-size:13px;font-weight:700;color:white;">${v.nome}</div>
                            <div style="font-size:10px;color:rgba(255,255,255,0.7);">${v.nicho||''}</div>
                        </div>
                       </div>`
            : `<div style="background:var(--bg-hover);padding:12px 10px;border-bottom:1px solid var(--border);">
                        <div style="font-size:13px;font-weight:700;color:var(--text-main);">${v.nome}</div>
                        <div style="font-size:10px;color:var(--text-dim);">${v.nicho||''}</div>
                       </div>`}

                <div style="padding:10px;">
                    <!-- Dias + semáforo -->
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                        <span style="font-size:10px;color:var(--text-dim);">Dia ${diasTeste} ${diasRestLabel}</span>
                        <span style="font-size:10px;font-weight:700;color:${corSem};background:${corSem}15;padding:2px 7px;border-radius:10px;">${emojiSem} ${labelSem}</span>
                    </div>

                    <!-- Métricas compactas -->
                    ${temDados ? `
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:8px;">
                        <div style="background:var(--bg-hover);border-radius:6px;padding:5px;text-align:center;">
                            <div style="font-size:8px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.3px;">CPL</div>
                            <div style="font-size:13px;font-weight:700;color:${cplReal<=2?'var(--green)':cplReal<=5?'#ffc107':'var(--red)'};font-family:JetBrains Mono,monospace;">R$${cplReal.toFixed(2)}</div>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:6px;padding:5px;text-align:center;">
                            <div style="font-size:8px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.3px;">Conv.</div>
                            <div style="font-size:13px;font-weight:700;color:${taxaConv>=5?'var(--green)':'var(--red)'};font-family:JetBrains Mono,monospace;">${taxaConv.toFixed(1)}%</div>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:6px;padding:5px;text-align:center;">
                            <div style="font-size:8px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.3px;">Leads</div>
                            <div style="font-size:13px;font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">${totalLeads}</div>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:6px;padding:5px;text-align:center;">
                            <div style="font-size:8px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.3px;">Vendas</div>
                            <div style="font-size:13px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">${totalVend}</div>
                        </div>
                    </div>` : `<div style="font-size:10px;color:var(--text-dim);text-align:center;padding:6px;background:var(--bg-hover);border-radius:6px;margin-bottom:8px;">Registre métricas para ver indicadores</div>`}

                    <!-- Margem + gasto -->
                    <div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);margin-bottom:6px;">
                        <span>Margem: <strong style="color:${(v.margemPct||0)>=20?'var(--green)':'var(--red)'};">${(v.margemPct||0).toFixed(1)}%</strong></span>
                        ${gastoTest > 0 ? `<span>Gasto: <strong style="color:#ffc107;">R$${gastoTest.toFixed(0)}</strong></span>` : ''}
                    </div>

                    <!-- Drag hint -->
                    <div style="text-align:center;font-size:10px;color:var(--text-dim);margin-top:4px;">⠿ arraste para mover</div>
                </div>
            </div>`;
}
// ── DRAG & DROP ──
let kanbanDragId = null;
function kanbanDragStart(event, id) {
    kanbanDragId = id;
    event.dataTransfer.effectAllowed = 'move';
    setTimeout(() => { const el = document.getElementById(`card-${id}`); if (el) el.classList.add('dragging'); }, 0);
}
function kanbanDragEnd(event) {
    if (kanbanDragId) {
        const el = document.getElementById(`card-${kanbanDragId}`);
        if (el) el.classList.remove('dragging');
    }
}
function kanbanDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    event.currentTarget.closest('.kanban-col')?.classList.add('drag-over');
}
function kanbanDragLeave(event) {
    event.currentTarget.closest?.('.kanban-col')?.classList.remove('drag-over');
}
async function kanbanDrop(event, novoStatus) {
    event.preventDefault();
    document.querySelectorAll('.kanban-col').forEach(c => c.classList.remove('drag-over'));
    if (!kanbanDragId) return;
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === kanbanDragId);
    if (idx !== -1) {
        validacoes[idx].status = novoStatus;
        await _salvar('validacoes', validacoes);
    }
    kanbanDragId = null;
    renderKanban();
}
function renderComparativoCriativos() {
    const validacoes = _ler('validacoes') || [];
    const el = document.getElementById('val-criativos-content');

    // Coletar todos os criativos de todos os produtos
    const todos = [];
    validacoes.forEach(v => {
        (v.criativos || []).forEach(c => {
            if (c.desc) {
                const gasto = parseFloat(c.gasto) || 0;
                const leads = parseInt(c.leads) || 0;
                const cpl   = leads > 0 ? gasto / leads : null;
                todos.push({ ...c, produto: v.nome, gasto, leads, cpl });
            }
        });
    });

    if (!todos.length) {
        el.innerHTML = '<div class="no-data" style="padding:60px;">Nenhum criativo com dados ainda. Cadastre produtos com criativos e preencha gasto e leads gerados.</div>';
        return;
    }

    // Ordenar por CPL (menor = melhor), sem CPL vai pro fim
    const comCPL = todos.filter(c => c.cpl !== null).sort((a,b) => a.cpl - b.cpl);
    const semCPL = todos.filter(c => c.cpl === null);
    const ordenados = [...comCPL, ...semCPL];

    const tipoLabel  = { video:'🎥 Vídeo', carrossel:'📸 Carrossel', imagem:'🖼️ Imagem', ugc:'👤 UGC', stories:'📱 Stories' };
    const anguloLabel= { preco:'💰 Preço', dor:'😰 Dor', curiosidade:'🤔 Curiosidade', prova:'⭐ Prova Social', urgencia:'⏰ Urgência', beneficio:'✅ Benefício' };

    const melhorCPL = comCPL[0]?.cpl || 0;

    el.innerHTML = `
                <div class="form-section">
                    <div class="form-title">📢 Comparativo de Criativos — Ranking por CPL</div>
                    <div class="warning-message">ℹ️ Criativos com menor CPL geram leads mais baratos. O melhor está destacado em verde.</div>

                    <!-- Resumo por tipo -->
                    <div style="margin-bottom:20px;">
                        <div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">Média por Tipo de Criativo</div>
                        <div style="display:flex;flex-wrap:wrap;gap:10px;">
                            ${Object.entries(
                        todos.filter(c => c.cpl !== null).reduce((acc, c) => {
                            if (!acc[c.tipo]) acc[c.tipo] = { total: 0, count: 0 };
                            acc[c.tipo].total += c.cpl;
                            acc[c.tipo].count++;
                            return acc;
                        }, {})
                    ).sort((a,b) => (a[1].total/a[1].count) - (b[1].total/b[1].count))
                    .map(([tipo, d]) => {
                        const media = d.total / d.count;
                        return `<div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px 14px;text-align:center;">
                                    <div style="font-size:13px;">${tipoLabel[tipo]||tipo}</div>
                                    <div style="font-size:18px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${media.toFixed(2)}</div>
                                    <div style="font-size:10px;color:var(--text-dim);">CPL médio</div>
                                </div>`;
                    }).join('')}
                        </div>
                    </div>

                    <!-- Ranking individual -->
                    <div style="font-size:12px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">Ranking Individual</div>
                    ${ordenados.map((c, idx) => {
                const isMelhor = idx === 0 && c.cpl !== null;
                const cor = isMelhor ? 'var(--green)' : c.cpl === null ? 'var(--text-dim)' : c.cpl <= melhorCPL * 1.5 ? '#ffc107' : 'var(--red)';
                const largBarra = c.cpl && melhorCPL > 0 ? Math.min((melhorCPL / c.cpl) * 100, 100) : 0;

                return `
                        <div style="background:${isMelhor ? 'var(--green-bg)' : 'var(--bg-surface)'};border:1px solid ${isMelhor ? 'rgba(0,230,118,0.3)' : 'var(--border)'};border-radius:8px;padding:12px 16px;margin-bottom:8px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                                <div>
                                    <span style="font-size:12px;font-weight:600;color:var(--text-main);">${isMelhor ? '🏆 ' : `#${idx+1} `}${tipoLabel[c.tipo]||c.tipo}</span>
                                    <span style="background:var(--bg-hover);color:var(--text-muted);padding:1px 8px;border-radius:8px;font-size:11px;margin-left:6px;">${anguloLabel[c.angulo]||c.angulo}</span>
                                    <span style="color:var(--text-dim);font-size:11px;margin-left:6px;">· ${c.produto}</span>
                                </div>
                                <div style="text-align:right;">
                                    <div style="font-size:18px;font-weight:700;color:${cor};font-family:JetBrains Mono,monospace;">${c.cpl ? 'R$ '+c.cpl.toFixed(2) : '—'}</div>
                                    <div style="font-size:10px;color:var(--text-dim);">CPL</div>
                                </div>
                            </div>
                            <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;">${c.desc}</div>
                            <div style="display:flex;gap:16px;font-size:11px;margin-bottom:8px;">
                                <span style="color:var(--text-muted);">Gasto: <strong style="color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${c.gasto.toFixed(0)}</strong></span>
                                <span style="color:var(--text-muted);">Leads: <strong style="color:var(--blue);font-family:JetBrains Mono,monospace;">${c.leads}</strong></span>
                            </div>
                            ${c.cpl ? `<div style="background:var(--bg-hover);border-radius:4px;height:6px;">
                                <div style="width:${largBarra}%;background:${cor};height:100%;border-radius:4px;transition:width 0.5s;"></div>
                            </div>` : ''}
                        </div>`;
            }).join('')}
                </div>`;
}
async function salvarValidacao() {
    const nome = document.getElementById('valNome').value.trim();
    const custo = parseFloat(document.getElementById('valCusto').value) || 0;
    const venda = parseFloat(document.getElementById('valPrecoVenda').value) || 0;
    if (!nome || custo <= 0 || venda <= 0) {
        mostrarMensagem('msg-validacao', 'Preencha nome, custo e preço de venda', 'error');
        return;
    }

    const criativos = [...document.querySelectorAll('.val-criativo-row')].map(row => ({
        tipo:   row.querySelector('.val-cri-tipo')?.value,
        angulo: row.querySelector('.val-cri-angulo')?.value,
        desc:   row.querySelector('.val-cri-desc')?.value,
        gasto:  parseFloat(row.querySelector('.val-cri-gasto')?.value) || 0,
        leads:  parseInt(row.querySelector('.val-cri-leads')?.value) || 0,
    })).filter(c => c.desc);

    const playbooksSel = [...document.querySelectorAll('#val-playbooks-check input:checked')].map(el => el.value);

    // Capturar etapas do funil
    const etapasFunil = ['Saudação','Qualificação','Apresentação','Oferta','Visita','Fechamento'].map(etapa => ({
        etapa,
        script:   document.getElementById(`valScript_${etapa}`)?.value.trim() || '',
        objetivo: document.getElementById(`valObjetivo_${etapa}`)?.value.trim() || ''
    })).filter(e => e.script || e.objetivo);

    // Capturar objeções
    const objecoes = [...document.querySelectorAll('.val-objecao-row')].map(row => ({
        objecao: row.querySelector('.val-obj-texto')?.value.trim() || '',
        quebra:  row.querySelector('.val-obj-quebra')?.value.trim() || ''
    })).filter(o => o.objecao);

    const frete    = parseFloat(document.getElementById('valFrete').value) || 0;
    const outros   = parseFloat(document.getElementById('valOutrosCustos').value) || 0;
    const comissao = parseFloat(document.getElementById('valComissao').value) || 0;
    const custoTotal = custo + frete + outros + comissao;
    const margem   = venda - custoTotal;
    const orcDiario= parseFloat(document.getElementById('valOrcamento').value) || 20;

    const val = {
        id: Date.now(),
        nome,
        nicho:            document.getElementById('valNicho').value,
        custo, frete, outros, comissao, custoTotal,
        precoVenda:       venda,
        precoMercado:     parseFloat(document.getElementById('valPrecoMercado')?.value) || 0,
        margem,
        margemPct:        venda > 0 ? (margem / venda * 100) : 0,
        orcamentoDiario:  orcDiario,
        concorrentes:     [...document.querySelectorAll('.val-conc-row')].map(row => ({
            nome:  row.querySelector('.val-conc-nome')?.value.trim(),
            preco: parseFloat(row.querySelector('.val-conc-preco')?.value) || 0,
            dif:   row.querySelector('.val-conc-dif')?.value.trim()
        })).filter(c => c.nome && c.preco > 0),
        testesElasticidade: [...document.querySelectorAll('.val-elast-row')].map(row => ({
            preco: parseFloat(row.querySelector('.val-elast-preco')?.value) || 0,
            conv:  parseInt(row.querySelector('.val-elast-conv')?.value) || 0,
            obs:   row.querySelector('.val-elast-obs')?.value || ''
        })).filter(t => t.preco > 0),
        fornecedor: {
            nome:    document.getElementById('valFornNome').value,
            contato: document.getElementById('valFornContato').value,
            prazo:   document.getElementById('valFornPrazo').value,
            minimo:  document.getElementById('valFornMinimo').value,
            link:    document.getElementById('valFornLink').value,
            obs:     document.getElementById('valFornObs').value,
        },
        criativos,
        playbooks:        playbooksSel,
        novoPlaybook:     '',
        etapasFunil,
        objecoes,
        hipotese:         document.getElementById('valHipotese').value,
        criterio:         document.getElementById('valCriterio').value,
        criterios: {
            cpl:    { ativo: document.getElementById('crit_cpl')?.checked,    valor: parseFloat(document.getElementById('crit_cpl_val')?.value)||5 },
            conv:   { ativo: document.getElementById('crit_conv')?.checked,   valor: parseFloat(document.getElementById('crit_conv_val')?.value)||5 },
            vendas: { ativo: document.getElementById('crit_vendas')?.checked, valor: parseInt(document.getElementById('crit_vendas_val')?.value)||2 },
            margem: { ativo: document.getElementById('crit_margem')?.checked, valor: parseFloat(document.getElementById('crit_margem_val')?.value)||25 },
            roi:    { ativo: document.getElementById('crit_roi')?.checked,    valor: parseFloat(document.getElementById('crit_roi_val')?.value)||30 },
            ctr:    { ativo: document.getElementById('crit_ctr')?.checked,    valor: parseFloat(document.getElementById('crit_ctr_val')?.value)||2 },
        },
        prazoDias:        parseInt(document.getElementById('valPrazoDias')?.value) || 0,
        orcamentoTotal:   parseFloat(document.getElementById('valOrcamentoTotal').value) || 0,
        prazo:            document.getElementById('valPrazo').value,
        vendedores:       [...document.querySelectorAll('.val-vendedor-row')].map(row => ({
            nome:    row.querySelector('.val-vend-nome')?.value.trim(),
            contato: row.querySelector('.val-vend-contato')?.value.trim(),
            funcao:  row.querySelector('.val-vend-funcao')?.value
        })).filter(v => v.nome),
        status:           'cadastrado',
        criadoEm:         new Date().toLocaleDateString('pt-BR'),
        metricas:         [],
        diario:           diarioTemp.slice(),
        foto:             valFotoData || null
    };

    const validacoes = [...(_ler('validacoes') || []), val];
    await _salvar('validacoes', validacoes);

    mostrarMensagem('msg-validacao', '✅ Produto adicionado à esteira de validação!', 'success');
    diarioTemp = [];
    valFotoData = null;
    const fp = document.getElementById('valFotoPreview');
    if (fp) fp.innerHTML = '<span style="font-size:36px;color:var(--text-dim);">📷</span>';

    // Mudar para kanban automaticamente
    setTimeout(() => {
        document.querySelector('[data-sub="sub-val-kanban"]').click();
    }, 800);
}
function renderListaValidacoes() {
    const validacoes = _ler('validacoes') || [];
    const metricas   = (_ler('metricas') || []);
    const playbooks  = (_ler('playbooks') || []);
    const el = document.getElementById('lista-validacoes');

    if (!validacoes.length) {
        el.innerHTML = '<div class="no-data" style="padding:60px;">Nenhum produto em validação ainda. Clique em "➕ Novo Produto" para começar.</div>';
        return;
    }

    const tipoLabel  = { video:'🎥 Vídeo', carrossel:'📸 Carrossel', imagem:'🖼️ Imagem', ugc:'👤 UGC', stories:'📱 Stories' };
    const anguloLabel= { preco:'💰 Preço', dor:'😰 Dor', curiosidade:'🤔 Curiosidade', prova:'⭐ Prova Social', urgencia:'⏰ Urgência', beneficio:'✅ Benefício' };
    const statusLabel= { cadastrado:'📋 Cadastrado', testando:'🧪 Testando', validado:'✅ Validado', escala:'🚀 Escala', pausado:'⏸️ Pausa' };
    const statusCor  = { cadastrado:'var(--text-muted)', testando:'var(--blue)', validado:'var(--green)', escala:'#ffc107', pausado:'var(--red)' };

    el.innerHTML = validacoes.map(val => {
        // Buscar métricas reais registradas para este produto
        const metProd = metricas.filter(m => m.produto === val.nome);
        const totalLeads   = metProd.reduce((s, m) => s + (m.etapas?.[0] || 0), 0);
        const totalVendidos= metProd.reduce((s, m) => s + (m.etapas?.[6] || 0), 0);
        const totalTrafego = metProd.reduce((s, m) => s + (m.trafego || 0), 0);
        const cplReal      = totalLeads > 0 ? totalTrafego / totalLeads : null;
        const taxaConvReal = totalLeads > 0 ? totalVendidos / totalLeads * 100 : null;
        const cacReal      = totalVendidos > 0 ? totalTrafego / totalVendidos : null;

        // Projeção mensal com dados reais (se existirem) ou estimados
        const cplUsado     = cplReal || 2;
        const taxaUsada    = taxaConvReal || 8;
        const orcMensal    = val.orcamentoDiario * 30;
        const leadsEstMes  = orcMensal / cplUsado;
        const vendasEstMes = Math.floor(leadsEstMes * (taxaUsada / 100));
        const receitaEst   = vendasEstMes * val.precoVenda;
        const lucroEst     = vendasEstMes * val.margem;
        const proLabore    = lucroEst * 0.30;
        const lucroLiq     = lucroEst - proLabore;
        const estRec       = Math.ceil(vendasEstMes * 1.3);
        const investEst    = estRec * val.custoTotal;
        const roi          = investEst > 0 ? ((receitaEst - investEst) / investEst * 100) : 0;
        const temDados     = metProd.length > 0;

        // Veredicto automático usando critérios definidos
        let veredicto = '', corVeredicto = '';
        const crits = val.criterios || {};
        if (!temDados) {
            veredicto = '⏳ Aguardando dados — registre métricas para este produto nas métricas';
            corVeredicto = 'var(--text-muted)';
        } else {
            const falhas = [];
            if (crits.cpl?.ativo    && cplReal !== null && cplReal > crits.cpl.valor)            falhas.push(`CPL R$${cplReal.toFixed(2)} > meta R$${crits.cpl.valor}`);
            if (crits.conv?.ativo   && taxaConvReal !== null && taxaConvReal < crits.conv.valor)  falhas.push(`Conversão ${taxaConvReal.toFixed(1)}% < meta ${crits.conv.valor}%`);
            if (crits.vendas?.ativo && totalVendidos < crits.vendas.valor)                        falhas.push(`Apenas ${totalVendidos} venda(s), precisa de ${crits.vendas.valor}`);
            if (crits.margem?.ativo && val.margemPct < crits.margem.valor)                        falhas.push(`Margem ${val.margemPct?.toFixed(1)}% < meta ${crits.margem.valor}%`);

            if (falhas.length === 0) {
                veredicto = '🟢 APROVÁVEL — todos os critérios atingidos!';
                corVeredicto = 'var(--green)';
            } else if (falhas.length <= 1) {
                veredicto = `🟡 QUASE LÁ — 1 critério pendente: ${falhas[0]}`;
                corVeredicto = '#ffc107';
            } else {
                veredicto = `🔴 REPROVAR — ${falhas.length} critérios não atingidos: ${falhas.join(' | ')}`;
                corVeredicto = 'var(--red)';
            }
        }

        const pbVinculados = val.playbooks?.map(id => playbooks.find(p => p.id == id)?.nome).filter(Boolean) || [];

        return `
                <div class="form-section" style="margin-bottom:20px;border-left:3px solid ${statusCor[val.status]};">
                    <!-- Header -->
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid var(--border);">
                        <div>
                            <div style="font-size:18px;font-weight:700;color:var(--text-main);">${val.nome}</div>
                            <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">${val.nicho ? '📁 '+val.nicho+' &nbsp;|&nbsp;' : ''} 📅 Iniciado em ${val.criadoEm}</div>
                        </div>
                        <div style="display:flex;gap:8px;align-items:center;">
                            <select onchange="atualizarStatusValidacao(${val.id}, this.value)" style="background:var(--bg-surface);border:1px solid var(--border);color:${statusCor[val.status]||'var(--text-muted)'};padding:6px 10px;border-radius:8px;font-family:inherit;font-size:12px;font-weight:600;">
                                <option value="cadastrado" ${val.status==='cadastrado'?'selected':''}>📋 Cadastrado</option>
                                <option value="testando"   ${val.status==='testando'  ?'selected':''}>🧪 Testando</option>
                                <option value="validado"   ${val.status==='validado'  ?'selected':''}>✅ Validado</option>
                                <option value="escala"     ${val.status==='escala'    ?'selected':''}>🚀 Escala</option>
                                <option value="pausado"    ${val.status==='pausado'   ?'selected':''}>⏸️ Pausa</option>
                            </select>
                            <button class="btn-danger" onclick="deletarValidacao(${val.id})" style="padding:6px 10px;font-size:12px;">🗑️</button>
                        </div>
                    </div>

                    <!-- Veredicto -->
                    <div style="background:${corVeredicto}15;border:1px solid ${corVeredicto}30;border-radius:8px;padding:10px 14px;margin-bottom:16px;font-size:13px;font-weight:600;color:${corVeredicto};">
                        ${veredicto}
                    </div>

                    <!-- KPIs em 2 blocos: financeiro + métricas reais -->
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">

                        <!-- Financeiro -->
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:14px;">
                            <div style="font-size:11px;color:var(--green);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">💰 Análise Financeira</div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
                                <div><span style="color:var(--text-muted);">Custo total/un:</span><br><strong style="color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${val.custoTotal.toFixed(2)}</strong></div>
                                <div><span style="color:var(--text-muted);">Preço de venda:</span><br><strong style="font-family:JetBrains Mono,monospace;">R$ ${val.precoVenda.toFixed(2)}</strong></div>
                                <div><span style="color:var(--text-muted);">Margem/un:</span><br><strong style="color:${val.margem > 0 ? 'var(--green)' : 'var(--red)'};font-family:JetBrains Mono,monospace;">R$ ${val.margem.toFixed(2)}</strong></div>
                                <div><span style="color:var(--text-muted);">Margem %:</span><br><strong style="color:${val.margemPct >= 20 ? 'var(--green)' : 'var(--red)'};font-family:JetBrains Mono,monospace;">${val.margemPct.toFixed(1)}%</strong></div>
                            </div>
                        </div>

                        <!-- Métricas reais -->
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:14px;">
                            <div style="font-size:11px;color:var(--blue);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📊 Métricas ${temDados ? 'Reais' : 'Estimadas'} ${!temDados ? '<span style="color:var(--text-dim);font-size:10px;">(registre métricas para dados reais)</span>' : ''}</div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
                                <div><span style="color:var(--text-muted);">CPL:</span><br><strong style="color:${(cplReal||2) <= 2 ? 'var(--green)' : (cplReal||2) <= 5 ? '#ffc107' : 'var(--red)'};font-family:JetBrains Mono,monospace;">${cplReal ? 'R$ '+cplReal.toFixed(2) : '~R$ 2,00'}</strong></div>
                                <div><span style="color:var(--text-muted);">Taxa conversão:</span><br><strong style="font-family:JetBrains Mono,monospace;">${taxaConvReal ? taxaConvReal.toFixed(1)+'%' : '~8%'}</strong></div>
                                <div><span style="color:var(--text-muted);">CAC:</span><br><strong style="font-family:JetBrains Mono,monospace;">${cacReal ? 'R$ '+cacReal.toFixed(2) : '—'}</strong></div>
                                <div><span style="color:var(--text-muted);">Total leads:</span><br><strong style="font-family:JetBrains Mono,monospace;">${totalLeads}</strong></div>
                            </div>
                        </div>
                    </div>

                    <!-- Projeção mensal -->
                    <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:8px;padding:14px;margin-bottom:16px;">
                        <div style="font-size:11px;color:var(--green);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📈 Projeção Mensal (R$ ${val.orcamentoDiario}/dia × 30 dias) ${temDados ? '— baseado em dados reais' : '— estimativa'}</div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;font-size:12px;">
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Vendas/mês</div><div style="font-size:20px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">${vendasEstMes}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Receita est.</div><div style="font-size:16px;font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">R$ ${receitaEst.toFixed(0)}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Lucro bruto</div><div style="font-size:16px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${lucroEst.toFixed(0)}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Pró-labore 30%</div><div style="font-size:16px;font-weight:700;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${proLabore.toFixed(0)}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Lucro líquido</div><div style="font-size:16px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${lucroLiq.toFixed(0)}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Estoque rec.</div><div style="font-size:16px;font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">${estRec} un</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">Invest. estoque</div><div style="font-size:16px;font-weight:700;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${investEst.toFixed(0)}</div></div>
                            <div style="text-align:center;"><div style="color:var(--text-muted);font-size:10px;">ROI estimado</div><div style="font-size:20px;font-weight:700;color:${roi >= 50 ? 'var(--green)' : roi >= 20 ? '#ffc107' : 'var(--red)'};font-family:JetBrains Mono,monospace;">${roi.toFixed(0)}%</div></div>
                        </div>
                    </div>

                    <!-- Fornecedor + Criativos + Playbooks -->
                    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;margin-bottom:16px;">
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">🏭 Fornecedor</div>
                            ${val.fornecedor?.nome ? `
                                <div style="font-size:12px;color:var(--text-main);font-weight:600;">${val.fornecedor.nome}</div>
                                ${val.fornecedor.contato ? `<div style="font-size:11px;color:var(--text-muted);">📞 ${val.fornecedor.contato}</div>` : ''}
                                ${val.fornecedor.prazo ? `<div style="font-size:11px;color:var(--text-muted);">⏱ ${val.fornecedor.prazo}</div>` : ''}
                                ${val.fornecedor.minimo ? `<div style="font-size:11px;color:var(--text-muted);">📦 Mín: ${val.fornecedor.minimo} un</div>` : ''}
                                ${val.fornecedor.link ? `<a href="${val.fornecedor.link}" target="_blank" style="font-size:11px;color:var(--blue);">🔗 Ver produto</a>` : ''}
                            ` : '<div style="font-size:12px;color:var(--text-dim);">Não informado</div>'}
                        </div>
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📢 Criativos (${val.criativos?.length || 0})</div>
                            ${val.criativos?.length ? val.criativos.map(c => `
                                <div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">${tipoLabel[c.tipo]||c.tipo} · ${anguloLabel[c.angulo]||c.angulo}<br><span style="color:var(--text-muted);">${c.desc}</span></div>
                            `).join('') : '<div style="font-size:12px;color:var(--text-dim);">Nenhum cadastrado</div>'}
                        </div>
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📋 Playbooks</div>
                            ${pbVinculados.length ? pbVinculados.map(n => `<div style="font-size:11px;background:var(--bg-hover);padding:2px 8px;border-radius:6px;margin-bottom:4px;color:var(--text-main);">${n}</div>`).join('') : '<div style="font-size:12px;color:var(--text-dim);">Nenhum vinculado</div>'}
                        </div>
                    </div>

                    <!-- Etapas do funil -->
                    ${(val.etapasFunil||[]).length > 0 ? `
                    <div style="margin-bottom:16px;">
                        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">💬 Playbook do Funil</div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:10px;">
                            ${val.etapasFunil.map((e, i) => `
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid var(--green);border-radius:8px;padding:12px;">
                                <div style="font-size:11px;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">${i+1}. ${e.etapa}</div>
                                ${e.script ? `
                                    <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px;">Script</div>
                                    <div style="font-size:12px;color:var(--text-main);background:var(--bg-hover);padding:6px 8px;border-radius:6px;margin-bottom:8px;">"${e.script}"</div>
                                ` : ''}
                                ${e.objetivo ? `
                                    <div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:3px;">Objetivo</div>
                                    <div style="font-size:11px;color:var(--text-muted);font-style:italic;">${e.objetivo}</div>
                                ` : ''}
                            </div>`).join('')}
                        </div>
                    </div>` : ''}

                    <!-- Objeções -->
                    ${(val.objecoes||[]).length > 0 ? `
                    <div style="margin-bottom:16px;">
                        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">🛡️ Objeções e Quebras</div>
                        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px;">
                            ${val.objecoes.map(o => `
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                                <div style="font-size:12px;font-weight:600;color:var(--red);margin-bottom:6px;">❌ "${o.objecao}"</div>
                                ${o.quebra ? `<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.4px;margin-bottom:4px;">Argumento de quebra</div>
                                <div style="font-size:12px;color:var(--green);">✅ ${o.quebra}</div>` : ''}
                            </div>`).join('')}
                        </div>
                    </div>` : ''}

                    <!-- Hipótese e critérios -->
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;">
                        ${val.hipotese ? `
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;font-size:12px;">
                            <div style="color:var(--text-muted);font-size:10px;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">💡 Hipótese</div>
                            <div style="color:var(--text-main);">${val.hipotese}</div>
                        </div>` : ''}
                        ${val.criterios ? `
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                            <div style="color:var(--text-muted);font-size:10px;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">✅ Critérios de Aprovação</div>
                            ${val.criterios.cpl?.ativo    ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• CPL ≤ R$ ${val.criterios.cpl.valor}</div>` : ''}
                            ${val.criterios.conv?.ativo   ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• Conversão ≥ ${val.criterios.conv.valor}%</div>` : ''}
                            ${val.criterios.vendas?.ativo ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• Mínimo ${val.criterios.vendas.valor} venda(s)</div>` : ''}
                            ${val.criterios.margem?.ativo ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• Margem ≥ ${val.criterios.margem.valor}%</div>` : ''}
                            ${val.criterios.roi?.ativo    ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• ROI ≥ ${val.criterios.roi.valor}%</div>` : ''}
                            ${val.criterios.ctr?.ativo    ? `<div style="font-size:11px;color:var(--text-main);margin-bottom:4px;">• CTR ≥ ${val.criterios.ctr.valor}%</div>` : ''}
                            ${val.criterio ? `<div style="font-size:11px;color:var(--text-muted);margin-top:6px;font-style:italic;">${val.criterio}</div>` : ''}
                            ${val.prazoDias ? `<div style="font-size:11px;color:var(--blue);margin-top:6px;">⏱ Prazo: ${val.prazoDias} dias${val.prazo ? ` (até ${new Date(val.prazo).toLocaleDateString('pt-BR')})` : ''}</div>` : ''}
                        </div>` : ''}
                    </div>

                    <!-- Vendedores -->
                    ${(val.vendedores||[]).length > 0 ? `
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">
                        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">👥 Vendedores</div>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;">
                            ${val.vendedores.map(v => `
                            <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;padding:8px 12px;">
                                <div style="font-size:12px;font-weight:600;color:var(--text-main);">${v.nome}</div>
                                <div style="font-size:11px;color:var(--text-muted);">${v.funcao||'Vendedor'}${v.contato ? ' · '+v.contato : ''}</div>
                            </div>`).join('')}
                        </div>
                    </div>` : ''}

                    <!-- Custo real do teste -->
                    ${(() => {
                const gastoTotal = (val.criativos||[]).reduce((s,c) => s+(parseFloat(c.gasto)||0), 0);
                if (!gastoTotal) return '';
                const pctOrc = val.orcamentoTotal > 0 ? (gastoTotal / val.orcamentoTotal * 100) : null;
                const corPct = pctOrc >= 80 ? 'var(--red)' : pctOrc >= 50 ? '#ffc107' : 'var(--green)';
                return `<div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">💸 Custo Real do Teste</div>
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                                <span style="font-size:20px;font-weight:700;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${gastoTotal.toFixed(2)}</span>
                                ${pctOrc ? `<span style="color:${corPct};font-size:13px;font-weight:600;">${pctOrc.toFixed(0)}% do orçamento de R$ ${val.orcamentoTotal.toFixed(0)}</span>` : ''}
                            </div>
                            ${pctOrc ? `<div style="background:var(--bg-hover);border-radius:4px;height:8px;">
                                <div style="width:${Math.min(pctOrc,100)}%;background:${corPct};height:100%;border-radius:4px;"></div>
                            </div>` : ''}
                        </div>`;
            })()}

                    <!-- Diário de bordo -->
                    ${(val.diario||[]).length > 0 ? `
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">
                        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📓 Diário de Bordo</div>
                        <div style="max-height:150px;overflow-y:auto;">
                            ${val.diario.map(d => `
                                <div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:12px;">
                                    <span style="color:var(--text-dim);font-family:JetBrains Mono,monospace;font-size:11px;">${d.data} ${d.hora||''}</span>
                                    <span style="color:var(--text-main);margin-left:8px;">${d.texto}</span>
                                </div>`).join('')}
                        </div>
                        <!-- Adicionar nova entrada -->
                        <div style="display:flex;gap:8px;margin-top:10px;">
                            <input type="text" id="diario-${val.id}" placeholder="Adicionar observação..." style="flex:1;background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:6px 10px;border-radius:6px;font-family:inherit;font-size:12px;">
                            <button onclick="adicionarEntradaDiarioExistente(${val.id})" class="btn-success" style="padding:6px 12px;font-size:12px;">+ Registrar</button>
                        </div>
                    </div>` : `
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:14px;">
                        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📓 Diário de Bordo</div>
                        <div style="display:flex;gap:8px;">
                            <input type="text" id="diario-${val.id}" placeholder="Registre o que aconteceu hoje no teste..." style="flex:1;background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:6px 10px;border-radius:6px;font-family:inherit;font-size:12px;">
                            <button onclick="adicionarEntradaDiarioExistente(${val.id})" class="btn-success" style="padding:6px 12px;font-size:12px;">+ Registrar</button>
                        </div>
                    </div>`}
                </div>`;
    }).join('');
}
async function atualizarStatusValidacao(id, status) {
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === id);
    if (idx !== -1) validacoes[idx].status = status;
    await _salvar('validacoes', validacoes);
    // Re-render dependendo de qual sub está visível
    if (document.getElementById('sub-val-kanban').style.display !== 'none') renderKanban();
    else renderListaValidacoes();
}
async function adicionarEntradaDiarioExistente(id) {
    const input = document.getElementById(`diario-${id}`);
    const texto = input?.value.trim();
    if (!texto) return;

    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === id);
    if (idx === -1) return;

    if (!validacoes[idx].diario) validacoes[idx].diario = [];
    validacoes[idx].diario.push({
        data: new Date().toLocaleDateString('pt-BR'),
        hora: new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}),
        texto
    });
    await _salvar('validacoes', validacoes);
    renderListaValidacoes();
}
async function deletarValidacao(id) {
    if (!confirm('Deletar esta validação?')) return;
    const validacoes = (_ler('validacoes') || []).filter(v => v.id !== id);
    await _salvar('validacoes', validacoes);
    renderListaValidacoes();
}
// ===== COMPARATIVO PLAYBOOKS + ANÚNCIOS =====
function renderComparativoPlaybooksAnuncios() {
    const validacoes = _ler('validacoes') || [];
    const metricas   = (_ler('metricas') || []);
    const el = document.getElementById('val-comparativo-content');

    // Agrupar métricas por anúncio
    const porAnuncio = {};
    metricas.forEach(m => {
        const key = m.anuncio || 'Sem anúncio';
        if (!porAnuncio[key]) porAnuncio[key] = { leads:0, vendidos:0, trafego:0, dias:0 };
        porAnuncio[key].leads    += m.etapas?.[0] || 0;
        porAnuncio[key].vendidos += m.etapas?.[6] || 0;
        porAnuncio[key].trafego  += m.trafego || 0;
        porAnuncio[key].dias++;
    });

    // Agrupar métricas por playbook
    const porPlaybook = {};
    metricas.forEach(m => {
        const key = m.playbook || 'sem_playbook';
        if (!porPlaybook[key]) porPlaybook[key] = { leads:0, vendidos:0, trafego:0, dias:0, nome: key };
        porPlaybook[key].leads    += m.etapas?.[0] || 0;
        porPlaybook[key].vendidos += m.etapas?.[6] || 0;
        porPlaybook[key].trafego  += m.trafego || 0;
        porPlaybook[key].dias++;
    });

    // Agrupar criativos de todas as validações
    const todosCriativos = [];
    validacoes.forEach(v => {
        (v.criativos||[]).forEach(c => {
            if (c.gasto > 0 || c.leads > 0) {
                todosCriativos.push({ ...c, produto: v.nome,
                    cpl: c.leads > 0 ? c.gasto/c.leads : null });
            }
        });
    });

    const calcMetrics = (d) => ({
        cpl:  d.leads > 0 ? d.trafego/d.leads : null,
        conv: d.leads > 0 ? d.vendidos/d.leads*100 : null,
        cac:  d.vendidos > 0 ? d.trafego/d.vendidos : null,
    });

    const corMetrica = (tipo, val) => {
        if (val === null) return 'var(--text-dim)';
        if (tipo === 'cpl') return val<=2?'var(--green)':val<=5?'#ffc107':'var(--red)';
        if (tipo === 'conv') return val>=5?'var(--green)':val>=2?'#ffc107':'var(--red)';
        return 'var(--text-main)';
    };

    const renderTabela = (dados, titulo, emoji) => {
        const entradas = Object.entries(dados)
            .map(([k,v]) => ({ nome:k, ...v, ...calcMetrics(v) }))
            .filter(e => e.leads > 0)
            .sort((a,b) => {
                if (a.cpl === null) return 1;
                if (b.cpl === null) return -1;
                return a.cpl - b.cpl;
            });

        if (!entradas.length) return `<div class="no-data" style="padding:30px;">Sem dados de ${titulo.toLowerCase()} ainda</div>`;

        const melhorCPL = entradas.find(e => e.cpl !== null)?.cpl || 0;

        return entradas.map((e, i) => {
            const isMelhor = i === 0;
            const largBarra = e.cpl && melhorCPL > 0 ? Math.min((melhorCPL/e.cpl)*100,100) : 0;
            return `
                    <div style="background:${isMelhor?'var(--green-bg)':'var(--bg-surface)'};border:1px solid ${isMelhor?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:8px;padding:14px;margin-bottom:10px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                            <div>
                                <div style="font-size:13px;font-weight:600;color:var(--text-main);">${isMelhor?'🏆 ':''}${e.nome}</div>
                                <div style="font-size:11px;color:var(--text-muted);">${e.dias} registro(s) · ${e.leads} leads · ${e.vendidos} vendas</div>
                            </div>
                            <div style="text-align:right;">
                                <div style="font-size:20px;font-weight:700;color:${corMetrica('cpl',e.cpl)};font-family:JetBrains Mono,monospace;">${e.cpl?'R$'+e.cpl.toFixed(2):'—'}</div>
                                <div style="font-size:10px;color:var(--text-dim);">CPL</div>
                            </div>
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px;">
                            <div style="text-align:center;background:var(--bg-hover);border-radius:6px;padding:6px;">
                                <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Conversão</div>
                                <div style="font-size:15px;font-weight:700;color:${corMetrica('conv',e.conv)};font-family:JetBrains Mono,monospace;">${e.conv?e.conv.toFixed(1)+'%':'—'}</div>
                            </div>
                            <div style="text-align:center;background:var(--bg-hover);border-radius:6px;padding:6px;">
                                <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">CAC</div>
                                <div style="font-size:15px;font-weight:700;color:var(--text-main);font-family:JetBrains Mono,monospace;">${e.cac?'R$'+e.cac.toFixed(0):'—'}</div>
                            </div>
                            <div style="text-align:center;background:var(--bg-hover);border-radius:6px;padding:6px;">
                                <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Gasto</div>
                                <div style="font-size:15px;font-weight:700;color:#ffc107;font-family:JetBrains Mono,monospace;">R$${e.trafego.toFixed(0)}</div>
                            </div>
                        </div>
                        <div style="background:var(--bg-hover);border-radius:3px;height:6px;">
                            <div style="width:${largBarra}%;background:${isMelhor?'var(--green)':'var(--blue)'};height:100%;border-radius:3px;transition:width 0.5s;"></div>
                        </div>
                        ${isMelhor?`<div style="font-size:11px;color:var(--green);margin-top:6px;font-weight:600;">⭐ Melhor performance — recomendado para continuar</div>`:''}
                    </div>`;
        }).join('');
    };

    el.innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">

                <!-- ANÚNCIOS -->
                <div>
                    <div class="form-section">
                        <div class="form-title">📢 Comparativo de Anúncios</div>
                        <div class="warning-message" style="margin-bottom:14px;">ℹ️ Ranking por CPL — menor é melhor. O primeiro é o recomendado para continuar após o teste.</div>
                        ${renderTabela(porAnuncio, 'Anúncios', '📢')}
                    </div>
                </div>

                <!-- PLAYBOOKS -->
                <div>
                    <div class="form-section">
                        <div class="form-title">📋 Comparativo de Playbooks</div>
                        <div class="warning-message" style="margin-bottom:14px;">ℹ️ Ranking por conversão — qual playbook converte mais leads em vendas.</div>
                        ${renderTabela(porPlaybook, 'Playbooks', '📋')}
                    </div>
                </div>

            </div>

            <!-- CRIATIVOS GERAL -->
            <div class="form-section" style="margin-top:16px;">
                <div class="form-title">🎨 Comparativo de Criativos — Todos os Produtos</div>
                ${todosCriativos.length > 0 ? `
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
                    ${[...todosCriativos].sort((a,b)=>(a.cpl||9999)-(b.cpl||9999)).map((c,i)=>{
                const tipoLabel = { video:'🎥', carrossel:'📸', imagem:'🖼️', ugc:'👤', stories:'📱' };
                return `<div style="background:${i===0?'var(--green-bg)':'var(--bg-surface)'};border:1px solid ${i===0?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:8px;padding:12px;">
                            <div style="font-size:11px;font-weight:600;color:var(--text-main);">${i===0?'🏆 ':''}${tipoLabel[c.tipo]||''} ${c.tipo}</div>
                            <div style="font-size:10px;color:var(--text-muted);">${c.produto} · ${c.desc}</div>
                            <div style="font-size:18px;font-weight:700;color:${c.cpl?c.cpl<=2?'var(--green)':c.cpl<=5?'#ffc107':'var(--red)':'var(--text-dim)'};font-family:JetBrains Mono,monospace;margin:6px 0;">
                                ${c.cpl?'R$'+c.cpl.toFixed(2):'—'}
                            </div>
                            <div style="font-size:11px;color:var(--text-muted);">R$${(c.gasto||0).toFixed(0)} · ${c.leads||0} leads</div>
                        </div>`;
            }).join('')}
                </div>` : '<div class="no-data" style="padding:30px;">Cadastre criativos com gasto e leads nos produtos em validação</div>'}
            </div>`;
}
