// Próximas compras

// ── PRÓXIMAS COMPRAS ──
let tipoCompraAtual = 'catalogo';
function mudarTipoCompra(tipo) {
    tipoCompraAtual = tipo;
    ['catalogo','validacao','personalizado'].forEach(t => {
        const btn = document.getElementById(`compra-tab-${t}`);
        if (btn) btn.classList.toggle('active', t === tipo);
    });
    // Limpar itens existentes e criar novo com tipo correto
    const container = document.getElementById('compra-itens-container');
    if (container) container.innerHTML = '';
    adicionarItemCompra();
}
function adicionarItemCompra() {
    const container = document.getElementById('compra-itens-container');
    if (!container) return;
    const idx = container.children.length;
    const produtos   = _ler('produtos')  || [];
    const validacoes = _ler('validacoes') || [];

    const div = document.createElement('div');
    div.className = 'compra-item-row';
    div.style.cssText = 'background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px;';

    if (tipoCompraAtual === 'catalogo') {
        div.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <span style="font-size:12px;font-weight:600;color:var(--text-muted);">Item ${idx+1}</span>
                    ${idx > 0 ? `<button onclick="this.closest('.compra-item-row').remove();calcularPreviewCompra()" class="btn-danger" style="padding:3px 8px;font-size:11px;">✕</button>` : ''}
                </div>
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;">
                    <div class="form-group" style="margin:0;"><label>Produto *</label>
                        <select class="ci-produto" onchange="autoFillItem(this)" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;width:100%;">
                            <option value="">-- Selecione --</option>
                            ${produtos.map(p=>`<option value="${p.id}" data-custo="${p.precoCusto||p.custoDireto||0}" data-venda="${p.precoVenda||0}">${p.nome}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group" style="margin:0;"><label>Quantidade *</label>
                        <input type="number" class="ci-qtd" placeholder="1" min="1" value="1" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Custo unit. (R$) *</label>
                        <input type="number" class="ci-custo" placeholder="0" step="0.01" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                </div>
                <div id="ci-info-${idx}" style="font-size:11px;color:var(--text-muted);margin-top:6px;"></div>`;
    } else if (tipoCompraAtual === 'validacao') {
        div.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <span style="font-size:12px;font-weight:600;color:var(--text-muted);">Item ${idx+1}</span>
                    ${idx > 0 ? `<button onclick="this.closest('.compra-item-row').remove();calcularPreviewCompra()" class="btn-danger" style="padding:3px 8px;font-size:11px;">✕</button>` : ''}
                </div>
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;">
                    <div class="form-group" style="margin:0;"><label>Produto em validação *</label>
                        <select class="ci-produto-val" onchange="autoFillItemVal(this)" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;width:100%;">
                            <option value="">-- Selecione --</option>
                            ${validacoes.length === 0
        ? '<option value="" disabled>Nenhum produto em validação</option>'
        : validacoes.map(v=>`<option value="${v.id}" data-custo="${v.custoTotal||0}" data-venda="${v.precoVenda||0}" data-nome="${v.nome}">${v.status==='validado'?'✅ ':v.status==='escala'?'🚀 ':'🧪 '}${v.nome} (custo R$ ${(v.custoTotal||0).toFixed(0)} · margem ${(v.margemPct||0).toFixed(0)}%)</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group" style="margin:0;"><label>Quantidade *</label>
                        <input type="number" class="ci-qtd" placeholder="1" min="1" value="1" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Custo unit. (R$)</label>
                        <input type="number" class="ci-custo" placeholder="0" step="0.01" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Preço venda (R$)</label>
                        <input type="number" class="ci-venda" placeholder="0" step="0.01" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                </div>`;
    } else {
        div.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                    <span style="font-size:12px;font-weight:600;color:var(--text-muted);">Item ${idx+1}</span>
                    ${idx > 0 ? `<button onclick="this.closest('.compra-item-row').remove();calcularPreviewCompra()" class="btn-danger" style="padding:3px 8px;font-size:11px;">✕</button>` : ''}
                </div>
                <div style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:10px;">
                    <div class="form-group" style="margin:0;"><label>Nome do produto *</label>
                        <input type="text" class="ci-nome" placeholder="Ex: Patinete Elétrico" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Quantidade *</label>
                        <input type="number" class="ci-qtd" placeholder="1" min="1" value="1" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Custo unit. (R$) *</label>
                        <input type="number" class="ci-custo" placeholder="0" step="0.01" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;"><label>Preço venda (R$) *</label>
                        <input type="number" class="ci-venda" placeholder="0" step="0.01" oninput="calcularPreviewCompra()" style="background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;width:100%;">
                    </div>
                </div>`;
    }

    container.appendChild(div);
}
function autoFillItem(sel) {
    const opt = sel.options[sel.selectedIndex];
    const row = sel.closest('.compra-item-row');
    if (!row) return;
    const custoInp = row.querySelector('.ci-custo');
    if (custoInp && opt.dataset.custo) custoInp.value = parseFloat(opt.dataset.custo).toFixed(2);
    calcularPreviewCompra();
}
function autoFillItemVal(sel) {
    const opt = sel.options[sel.selectedIndex];
    const row = sel.closest('.compra-item-row');
    if (!row) return;
    const custoInp = row.querySelector('.ci-custo');
    const vendaInp = row.querySelector('.ci-venda');
    if (custoInp && opt.dataset.custo) custoInp.value = parseFloat(opt.dataset.custo).toFixed(2);
    if (vendaInp && opt.dataset.venda) vendaInp.value = parseFloat(opt.dataset.venda).toFixed(2);
    calcularPreviewCompra();
}
function coletarItensCompra() {
    const rows = document.querySelectorAll('.compra-item-row');
    const itens = [];
    rows.forEach(row => {
        const qtd      = parseInt(row.querySelector('.ci-qtd')?.value) || 0;
        const custoUnit= parseFloat(row.querySelector('.ci-custo')?.value) || 0;
        const vendaUnit= parseFloat(row.querySelector('.ci-venda')?.value) || 0;
        let nome = '', produtoId = null;

        if (tipoCompraAtual === 'catalogo') {
            const sel = row.querySelector('.ci-produto');
            if (sel?.value) { produtoId = sel.value; nome = sel.options[sel.selectedIndex]?.text || ''; }
        } else if (tipoCompraAtual === 'validacao') {
            const sel = row.querySelector('.ci-produto-val');
            if (sel?.value) { nome = sel.options[sel.selectedIndex]?.dataset.nome || sel.options[sel.selectedIndex]?.text || ''; }
        } else {
            nome = row.querySelector('.ci-nome')?.value.trim() || '';
        }
        if ((nome || produtoId) && qtd > 0 && custoUnit > 0) {
            itens.push({ nome, produtoId, qtd, custoUnit, vendaUnit, custoTotal: qtd * custoUnit });
        }
    });
    return itens;
}
function calcularPreviewCompra() {
    const el = document.getElementById('fin-compra-preview');
    if (!el) return;
    const caixaId  = document.getElementById('finCompraCaixa')?.value;
    const itens    = coletarItensCompra();
    if (!caixaId || !itens.length) { el.style.display = 'none'; return; }

    const saldoInfo  = calcularSaldoCaixa(caixaId);
    const saldoDisp  = saldoInfo.saldoDisponivel;
    const valorTotal = itens.reduce((s,i) => s + i.custoTotal, 0);
    const temCap     = saldoDisp >= valorTotal;
    const saldoApos  = saldoDisp - valorTotal;

    // Calcular patrimônio atual vs após
    const produtos    = _ler('produtos') || [];
    const estoque     = (_ler('estoque') || {});
    let patrimonioAtual = 0, patrimonioApos = 0, lucrosPotenciais = 0;

    // Patrimônio atual = todos os estoques × custo
    produtos.forEach(p => {
        const k = Object.keys(estoque).find(k => String(k) === String(p.id));
        const qtd = k ? estoque[k].quantidade : 0;
        patrimonioAtual += qtd * (parseFloat(p.precoCusto||p.custoDireto)||0);
    });
    patrimonioApos = patrimonioAtual;

    itens.forEach(item => {
        patrimonioApos += item.custoTotal;
        const margem = item.vendaUnit - item.custoUnit;
        if (margem > 0) lucrosPotenciais += margem * item.qtd;
    });

    const aumentoPatrimonio = patrimonioApos - patrimonioAtual;
    const pct = valorTotal > 0 ? Math.min((saldoDisp/valorTotal)*100, 100) : 0;

    el.style.display = 'block';
    el.innerHTML = `
            <!-- Status capital -->
            <div style="background:${temCap?'var(--green-bg)':'rgba(255,77,77,0.06)'};border:1px solid ${temCap?'rgba(16,185,129,0.3)':'rgba(244,63,94,0.25)'};border-radius:10px;padding:14px;margin-bottom:14px;">
                <div style="font-size:14px;font-weight:700;color:${temCap?'var(--green-light)':'var(--red)'};">
                    ${temCap ? '✅ Capital disponível! Você pode fazer essa compra agora.' : `⏳ Faltam R$ ${(valorTotal-saldoDisp).toFixed(2)} para essa compra.`}
                </div>
                <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
                    Disponível: <strong style="color:${temCap?'var(--green-light)':'var(--red)'};">R$ ${saldoDisp.toFixed(2)}</strong> · Total necessário: <strong>R$ ${valorTotal.toFixed(2)}</strong>
                </div>
                <div style="background:var(--bg-hover);border-radius:4px;height:8px;margin-top:8px;">
                    <div style="width:${pct.toFixed(0)}%;background:${temCap?'var(--green-light)':pct>70?'var(--yellow)':'var(--red)'};height:100%;border-radius:4px;transition:width 0.4s;"></div>
                </div>
                <div style="font-size:10px;color:var(--text-dim);margin-top:3px;">${pct.toFixed(0)}% acumulado</div>
            </div>

            <!-- Itens da compra -->
            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">Itens planejados</div>
            ${itens.map(item => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:12px;">
                <div>
                    <strong style="color:var(--text-main);">${item.nome}</strong>
                    <span style="color:var(--text-muted);margin-left:8px;">${item.qtd} un × R$ ${item.custoUnit.toFixed(2)}</span>
                </div>
                <div style="text-align:right;">
                    <div style="font-weight:700;color:var(--yellow);font-family:JetBrains Mono,monospace;">R$ ${item.custoTotal.toFixed(2)}</div>
                    ${item.vendaUnit > 0 ? `<div style="font-size:10px;color:var(--green-light);">lucro pot. R$ ${((item.vendaUnit-item.custoUnit)*item.qtd).toFixed(0)}</div>` : ''}
                </div>
            </div>`).join('')}

            <!-- KPIs da compra -->
            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px;">
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Total compra</div>
                    <div style="font-size:16px;font-weight:700;color:var(--yellow);font-family:JetBrains Mono,monospace;">R$ ${valorTotal.toFixed(0)}</div>
                </div>
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">Saldo após</div>
                    <div style="font-size:16px;font-weight:700;color:${saldoApos>=0?'var(--green-light)':'var(--red)'};font-family:JetBrains Mono,monospace;">R$ ${saldoApos.toFixed(0)}</div>
                </div>
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;">↑ Patrimônio</div>
                    <div style="font-size:16px;font-weight:700;color:var(--blue);font-family:JetBrains Mono,monospace;">+R$ ${aumentoPatrimonio.toFixed(0)}</div>
                </div>
                <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;text-align:center;">
                    <div style="font-size:9px;color:var(--green-light);text-transform:uppercase;">Lucro potencial</div>
                    <div style="font-size:16px;font-weight:700;color:var(--green-light);font-family:JetBrains Mono,monospace;">R$ ${lucrosPotenciais.toFixed(0)}</div>
                </div>
            </div>

            <!-- Patrimônio antes vs depois -->
            <div style="margin-top:12px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📈 Impacto no patrimônio em estoque</div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <div style="text-align:center;">
                        <div style="font-size:10px;color:var(--text-dim);">Antes</div>
                        <div style="font-size:18px;font-weight:700;color:var(--text-muted);font-family:JetBrains Mono,monospace;">R$ ${patrimonioAtual.toFixed(0)}</div>
                    </div>
                    <div style="font-size:20px;color:var(--purple-light);">→</div>
                    <div style="text-align:center;">
                        <div style="font-size:10px;color:var(--green-light);">Depois</div>
                        <div style="font-size:18px;font-weight:700;color:var(--green-light);font-family:JetBrains Mono,monospace;">R$ ${patrimonioApos.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:8px 14px;text-align:center;">
                        <div style="font-size:10px;color:var(--green-light);">Aumento</div>
                        <div style="font-size:16px;font-weight:700;color:var(--green-light);font-family:JetBrains Mono,monospace;">+${patrimonioAtual>0?((aumentoPatrimonio/patrimonioAtual)*100).toFixed(1):0}%</div>
                    </div>
                </div>
            </div>`;
}
// Alias para compatibilidade
function calcularProximaCompra() { calcularPreviewCompra(); }
async function salvarProximaCompra() {
    const caixaId = document.getElementById('finCompraCaixa')?.value;
    const itens   = coletarItensCompra();
    if (!caixaId || !itens.length) {
        mostrarMensagem('msg-fin-compra','Selecione o caixa e adicione pelo menos um item válido','error'); return;
    }
    const valorTotal = itens.reduce((s,i) => s + i.custoTotal, 0);

    const compras = [...(_ler('fin-compras') || [])];
    const _sociedade  = document.getElementById('finCompraSociedade')?.value || 'solo';
    const _socioPct   = _sociedade === 'socio' ? (parseFloat(document.getElementById('finCompraSocioPct')?.value)||50) : 0;
    const _lojaId     = document.getElementById('finCompraLoja')?.value || null;
    compras.push({
        id: Date.now(),
        itens,
        produtoNome: itens.map(i=>i.nome).join(', '),
        produtoId:   itens[0]?.produtoId || null,
        caixaId,
        lojaId:      _lojaId,
        valorTotal,
        quantidade:  itens.reduce((s,i) => s + i.qtd, 0),
        prazo:       document.getElementById('finCompraPrazo')?.value || null,
        obs:         document.getElementById('finCompraObs')?.value  || '',
        tipo:        tipoCompraAtual,
        sociedade:   _sociedade,
        socioPct:    _socioPct,
        status:      'aguardando',
        alertaDisparado: false,
        criadoEm: new Date().toLocaleDateString('pt-BR')
    });
    await _salvar('fin-compras', compras);

    // Limpar
    document.getElementById('compra-itens-container').innerHTML = '';
    document.getElementById('finCompraPrazo').value = '';
    document.getElementById('finCompraObs').value  = '';
    const selLojaC = document.getElementById('finCompraLoja');
    if (selLojaC) selLojaC.value = '';
    document.getElementById('fin-compra-preview').style.display = 'none';
    adicionarItemCompra();
    mostrarMensagem('msg-fin-compra','✓ Planejamento salvo! Alerta quando o capital estiver disponível.','success');
    renderProximasCompras();
}
function renderProximasCompras() {
    const el = document.getElementById('fin-compras-lista');
    if (!el) return;
    const compras  = _ler('fin-compras') || [];
    const caixas   = _ler('fin-caixas')  || [];
    const produtos  = _ler('produtos')    || [];
    const estoque   = _ler('estoque')     || {};

    // Inicializar formulário
    if (document.getElementById('compra-itens-container')?.children.length === 0) {
        adicionarItemCompra();
    }

    if (!compras.length) { el.innerHTML = '<div class="no-data" style="padding:40px;">Nenhuma compra planejada</div>'; return; }

                // Estoque atual para cálculo patrimonial
    const estoqueAtual  = _ler('estoque') || {};
    const patrimonioEst = produtos.reduce((s,p) => {
        const est = estoqueAtual[String(p.id)];
        return s + (est?.quantidade||0) * (parseFloat(p.precoCusto||p.custoDireto)||0);
    }, 0);

    // Calcular totais de todas as compras ativas
    const comprasAtivas = compras.filter(c => c.status !== 'feita');
    let _totalInvest = 0, _totalLucro = 0, _totalPL = 0;
    comprasAtivas.forEach(function(c) {
        const itensC = c.itens || [{ nome: c.produtoNome, qtd: c.quantidade, custoTotal: c.valorTotal, custoUnit: c.valorTotal/Math.max(c.quantidade,1) }];
        let lucC = 0;
        itensC.forEach(function(item) {
            const p = produtos.find(function(x){ return String(x.id)===String(item.produtoId); });
            const vendaU = item.vendaUnit || parseFloat(p?.precoVenda) || 0;
            lucC += Math.max(vendaU - item.custoUnit, 0) * item.qtd;
        });
        const meuPctC = c.sociedade === 'socio' ? (100-(c.socioPct||50))/100 : 1;
        const meuLucC = lucC * meuPctC;
        _totalInvest += c.valorTotal;
        _totalLucro  += meuLucC;
        _totalPL     += meuLucC * 0.30;
    });
    const _patrimonioAposTotal = patrimonioEst + _totalInvest;

    const _resumoHtml = comprasAtivas.length > 1 ? `
            <div style="background:linear-gradient(135deg,rgba(124,58,237,0.08),rgba(124,58,237,0.03));border:2px solid rgba(124,58,237,0.25);border-radius:12px;padding:16px;margin-bottom:20px;">
                <div style="font-size:11px;font-weight:700;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">📊 Resumo Total — ${comprasAtivas.length} compras planejadas</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px;">
                    <div style="text-align:center;background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:10px;">
                        <div style="font-size:9px;color:#ffc107;text-transform:uppercase;font-weight:700;margin-bottom:3px;">💰 Total a investir</div>
                        <div style="font-size:18px;font-weight:900;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${_totalInvest.toFixed(0)}</div>
                    </div>
                    <div style="text-align:center;background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;">
                        <div style="font-size:9px;color:var(--green);text-transform:uppercase;font-weight:700;margin-bottom:3px;">📈 Lucro pot. total</div>
                        <div style="font-size:18px;font-weight:900;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${_totalLucro.toFixed(0)}</div>
                    </div>
                    <div style="text-align:center;background:rgba(255,193,7,0.06);border:1px solid rgba(255,193,7,0.15);border-radius:8px;padding:10px;">
                        <div style="font-size:9px;color:#ffc107;text-transform:uppercase;font-weight:700;margin-bottom:3px;">💰 Pró-labore pot.</div>
                        <div style="font-size:18px;font-weight:900;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ${_totalPL.toFixed(0)}</div>
                    </div>
                    <div style="text-align:center;background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:8px;padding:10px;">
                        <div style="font-size:9px;color:var(--purple-light);text-transform:uppercase;font-weight:700;margin-bottom:3px;">🏛️ Patrimônio após</div>
                        <div style="font-size:18px;font-weight:900;color:var(--purple-light);font-family:JetBrains Mono,monospace;">R$ ${_patrimonioAposTotal.toFixed(0)}</div>
                    </div>
                </div>
            </div>` : '';

    el.innerHTML = _resumoHtml + `<div style="font-size:14px;font-weight:700;color:var(--text-main);margin-bottom:14px;">📋 Compras Planejadas (${comprasAtivas.length} ativas)</div>` +
    compras.map(c => {
        const caixa   = caixas.find(cx => cx.id == c.caixaId);
        const lojas   = _ler('lojas') || [];
        const loja    = lojas.find(l => String(l.id) === String(c.lojaId));
        const saldo   = calcularSaldoCaixa(c.caixaId).saldoDisponivel;
        const temCap  = saldo >= c.valorTotal;
        const pct     = c.valorTotal > 0 ? Math.min((saldo/c.valorTotal)*100, 100) : 0;
        const itens   = c.itens || [{ nome: c.produtoNome, qtd: c.quantidade, custoTotal: c.valorTotal, custoUnit: c.valorTotal/Math.max(c.quantidade,1) }];
        const feita   = c.status === 'feita';
        let lucrosPot = 0;
        itens.forEach(item => {
            const p = produtos.find(x=>String(x.id)===String(item.produtoId));
            const vendaU = item.vendaUnit||parseFloat(p?.precoVenda)||0;
            lucrosPot += Math.max(vendaU - item.custoUnit, 0) * item.qtd;
        });
        const meuLucroPct = c.sociedade === 'socio' ? (100-(c.socioPct||50))/100 : 1;
        const meuLucroPot = lucrosPot * meuLucroPct;
        const proLaborePot= meuLucroPot * 0.30;
        const patrimonioApos = patrimonioEst + c.valorTotal;

        return `
                <div class="form-section" style="margin-bottom:14px;border-color:${feita?'rgba(16,185,129,0.5)':temCap?'rgba(16,185,129,0.3)':'var(--border)'};${feita?'opacity:0.7;':''}" id="compra-card-${c.id}">
                    ${feita?`<div style="background:var(--green-bg);color:var(--green);font-size:12px;font-weight:700;padding:6px 12px;border-radius:6px;margin-bottom:10px;text-align:center;">✅ Compra realizada em ${c.feitaEm||''}</div>`:
                     temCap?`<div style="background:rgba(16,185,129,0.12);color:var(--green);font-size:12px;font-weight:700;padding:6px 12px;border-radius:6px;margin-bottom:10px;text-align:center;">🔔 CAPITAL DISPONÍVEL! Hora de comprar!</div>`:''}
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:10px;cursor:pointer;" onclick="toggleDetalheCompra(${c.id})">
                        <div style="flex:1;min-width:0;">
                            <div style="font-size:15px;font-weight:700;color:var(--text-main);">${itens.length>1?`${itens.length} produtos`:itens[0]?.nome}</div>
                            <div style="font-size:12px;color:var(--text-muted);">${caixa?.nome||'?'}${loja?' · 🏪 '+loja.nome:''} · ${c.criadoEm}${c.prazo?' · Prazo: '+c.prazo:''} ${c.sociedade==='socio'?`· 🤝 Sócio ${c.socioPct}%`:''}</div>
                            ${c.obs?`<div style="font-size:11px;color:var(--text-dim);">${c.obs}</div>`:''}
                        </div>
                        <div style="display:flex;gap:5px;align-items:center;flex-shrink:0;margin-left:8px;">
                            <span style="font-size:10px;color:var(--text-dim);">👁 ver mais</span>
                            ${!feita?`<button onclick="event.stopPropagation();confirmarCompraFeita(${c.id})" class="btn-success" style="padding:5px 10px;font-size:11px;">✓ Feita</button>`:''}
                            <button onclick="event.stopPropagation();deletarProximaCompra(${c.id})" class="btn-danger" style="padding:5px 8px;font-size:11px;">🗑️</button>
                        </div>
                    </div>
                    ${!feita?`<div style="background:var(--bg-hover);border-radius:4px;height:8px;margin-bottom:4px;"><div style="width:${pct.toFixed(0)}%;background:${temCap?'var(--green)':pct>70?'var(--yellow)':'var(--purple-light)'};height:100%;border-radius:4px;transition:width 0.5s;"></div></div>
                    <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);margin-bottom:10px;"><span>Acumulado: <strong style="color:var(--blue);">R$ ${saldo.toFixed(0)}</strong></span><span style="font-weight:700;color:${temCap?'var(--green)':'var(--text-main)'};">${pct.toFixed(0)}%</span><span>Meta: <strong>R$ ${c.valorTotal.toFixed(0)}</strong>${!temCap?` · Falta: <strong style="color:var(--red);">R$ ${(c.valorTotal-saldo).toFixed(0)}</strong>`:''}</span></div>`:''}
                    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-bottom:8px;">
                        <div style="text-align:center;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Investimento</div><div style="font-size:14px;font-weight:800;color:var(--yellow);">R$ ${c.valorTotal.toFixed(0)}</div></div>
                        <div style="text-align:center;background:var(--green-bg);border:1px solid rgba(16,185,129,0.15);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--green);text-transform:uppercase;">Lucro pot.${c.sociedade==='socio'?` (${(meuLucroPct*100).toFixed(0)}%)`:''}  </div><div style="font-size:14px;font-weight:800;color:var(--green);">R$ ${meuLucroPot.toFixed(0)}</div></div>
                        <div style="text-align:center;background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:8px;"><div style="font-size:9px;color:#ffc107;text-transform:uppercase;">Pró-labore pot.</div><div style="font-size:14px;font-weight:800;color:#ffc107;">R$ ${proLaborePot.toFixed(0)}</div></div>
                        <div style="text-align:center;background:var(--purple-bg);border:1px solid rgba(124,58,237,0.15);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--purple-light);text-transform:uppercase;">Patrimônio após</div><div style="font-size:14px;font-weight:800;color:var(--purple-light);">R$ ${patrimonioApos.toFixed(0)}</div></div>
                    </div>
                    <!-- Detalhe expansível -->
                    <div id="compra-detalhe-${c.id}" style="display:none;border-top:1px solid var(--border);padding-top:12px;margin-top:4px;">
                        <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Itens</div>
                        ${itens.map(item=>{
                    const p=produtos.find(x=>String(x.id)===String(item.produtoId));
                    const vendaU=item.vendaUnit||parseFloat(p?.precoVenda)||0;
                    const lucroU=Math.max(vendaU-item.custoUnit,0);
                    return `<div style="display:flex;justify-content:space-between;padding:8px 10px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;margin-bottom:5px;font-size:12px;">
                                <span style="color:var(--text-main);font-weight:600;">${item.nome} <span style="color:var(--text-dim);">× ${item.qtd}</span></span>
                                <div style="display:flex;gap:10px;">
                                    <span style="color:var(--text-muted);">custo R$ ${item.custoUnit.toFixed(0)}/un</span>
                                    ${vendaU>0?`<span style="color:var(--blue);">venda R$ ${vendaU.toFixed(0)}/un</span>`:''}
                                    ${lucroU>0?`<span style="color:var(--green);font-weight:700;">lucro R$ ${(lucroU*item.qtd).toFixed(0)}</span>`:''}
                                </div>
                            </div>`;
                }).join('')}
                        ${c.sociedade==='socio'?`
                        <div style="background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);border-radius:10px;padding:12px;margin-top:8px;">
                            <div style="font-size:11px;font-weight:700;color:var(--blue);margin-bottom:8px;">🤝 Divisão com sócio</div>
                            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
                                <div style="padding:8px;background:var(--bg-hover);border-radius:6px;text-align:center;"><div style="color:var(--text-dim);font-size:10px;">Seu lucro (${(meuLucroPct*100).toFixed(0)}%)</div><div style="font-weight:700;color:var(--green);">R$ ${meuLucroPot.toFixed(0)}</div></div>
                                <div style="padding:8px;background:var(--bg-hover);border-radius:6px;text-align:center;"><div style="color:var(--text-dim);font-size:10px;">Lucro do sócio (${c.socioPct}%)</div><div style="font-weight:700;color:var(--blue);">R$ ${(lucrosPot*(c.socioPct/100)).toFixed(0)}</div></div>
                            </div>
                        </div>`:''}
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;margin-top:8px;">
                            <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">📈 Impacto no patrimônio</div>
                            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                                <div style="text-align:center;padding:8px 14px;background:var(--bg-hover);border-radius:8px;"><div style="font-size:10px;color:var(--text-dim);">Antes</div><div style="font-size:18px;font-weight:800;color:var(--text-muted);">R$ ${patrimonioEst.toFixed(0)}</div></div>
                                <div style="font-size:18px;color:var(--purple-light);">→</div>
                                <div style="text-align:center;padding:8px 14px;background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:8px;"><div style="font-size:10px;color:var(--purple-light);">Após compra</div><div style="font-size:18px;font-weight:800;color:var(--purple-light);">R$ ${patrimonioApos.toFixed(0)}</div></div>
                                <div style="text-align:center;padding:8px 14px;background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;"><div style="font-size:10px;color:var(--green);">Aumento</div><div style="font-size:18px;font-weight:800;color:var(--green);">+${patrimonioEst>0?((c.valorTotal/patrimonioEst)*100).toFixed(0):100}%</div></div>
                            </div>
                        </div>
                    </div>
                </div>`;
    }).join('');
}
function toggleCompraSocio() {
    const v = document.getElementById('finCompraSociedade')?.value;
    const g = document.getElementById('finCompraSocioGroup');
    if (g) g.style.display = v === 'socio' ? '' : 'none';
    calcularProximaCompra();
}
function toggleDetalheCompra(id) {
    const el = document.getElementById('compra-detalhe-' + id);
    if (el) el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
async function confirmarCompraFeita(id) {
    if (!confirm('Marcar esta compra como realizada?\n\nOs itens serão adicionados automaticamente ao estoque e aos produtos cadastrados.')) return;

    const compras  = [...(_ler('fin-compras')  || [])];
    const produtos = [...(_ler('produtos')     || [])];
    const estoque  = { ...(_ler('estoque')     || {}) };
    const idx      = compras.findIndex(c => c.id === id);
    if (idx === -1) return;

    const compra = compras[idx];
    const itens  = compra.itens || [];
    const hoje   = new Date().toLocaleDateString('pt-BR');

    // Marcar compra como feita
    compras[idx].status  = 'feita';
    compras[idx].feitaEm = hoje;

    // Para cada item: adicionar ao estoque e/ou criar produto
    for (const item of itens) {
        if (item.produtoId) {
            // Produto já cadastrado — apenas atualizar estoque
            const chave = String(item.produtoId);
            if (!estoque[chave]) estoque[chave] = { quantidade: 0, historico: [] };
            estoque[chave].quantidade = (estoque[chave].quantidade || 0) + item.qtd;
            if (!estoque[chave].historico) estoque[chave].historico = [];
            estoque[chave].historico.push({
                tipo: 'entrada',
                qtd:  item.qtd,
                data: hoje,
                obs:  'Compra programada realizada'
            });
        } else {
            // Produto novo — criar e adicionar ao catálogo
            const novoProdId = Date.now() + Math.floor(Math.random() * 1000);
            const novoProd = {
                id:         novoProdId,
                nome:       item.nome,
                precoCusto: item.custoUnit || 0,
                custoDireto:item.custoUnit || 0,
                precoVenda: item.vendaUnit || 0,
                quantidade: item.qtd,
                sociedade:  compra.sociedade || 'solo',
                socioPct:   compra.socioPct  || 0,
                meuEstoquePct: compra.sociedade === 'socio' ? 100 : 100,
                meuLucroPct:   compra.sociedade === 'socio' ? (100 - (compra.socioPct||50)) : 100,
                criadoEm:   hoje,
                origem:     'compra_programada'
            };
            produtos.push(novoProd);
            // Criar estoque para o novo produto
            estoque[String(novoProdId)] = {
                quantidade: item.qtd,
                historico:  [{ tipo: 'entrada', qtd: item.qtd, data: hoje, obs: 'Compra programada realizada' }]
            };
            // Atualizar referência no item da compra
            compras[idx].itens = compras[idx].itens?.map(i =>
                i === item ? { ...i, produtoId: novoProdId } : i
            );
        }
    }

    // Salvar tudo
    try {
        window._estHint = { motivo: 'entrada', obs: 'Compra programada realizada' };
        await Promise.all([
            _salvar('fin-compras', compras),
            _salvar('produtos', produtos),
            _salvar('estoque', estoque),
        ]);
        renderProximasCompras();
        atualizarListaProdutos();
        atualizarSelects();
        mostrarAlertaDB('✅ Compra marcada como feita! Estoque e produtos atualizados.');
    } catch(e) {
        mostrarAlertaDB('❌ Erro ao marcar compra. Tente novamente.');
    }
}
async function deletarProximaCompra(id) {
    if (!confirm('Remover este planejamento?')) return;
    const compras = (_ler('fin-compras') || []).filter(c => c.id !== id);
    await _salvar('fin-compras', compras);
    renderProximasCompras();
}
