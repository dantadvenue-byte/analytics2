// Cadastro e edição de produtos

// ===== FOTO =====
function previewFoto(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const container = document.getElementById('previewFotoContainer');
            container.innerHTML = `<img src="${e.target.result}">`;
        };
        reader.readAsDataURL(file);
    }
}

// ===== CUSTOS CUSTOMIZÁVEIS =====
function adicionarCusto() {
    const container = document.getElementById('custosContainer');
    const id = Date.now();
    
    const html = `
                <div class="cost-item" id="custo-${id}">
                    <input type="text" class="custo-nome" placeholder="Ex: Frete Aéreo, Taxa Alfândega, Embalagem, etc..." style="border: 1px solid #ddd; padding: 8px; border-radius: 4px;">
                    <input type="number" class="custo-valor" placeholder="0" step="0.01" style="border: 1px solid #ddd; padding: 8px; border-radius: 4px;">
                    <button class="btn-danger" onclick="removerCusto(${id})" style="padding: 5px 10px; font-size: 12px;">Remover</button>
                </div>
            `;
    container.innerHTML += html;
}

function removerCusto(id) {
    const el = document.getElementById(`custo-${id}`);
    if (el) el.remove();
}

function obterCustosDoFormulario() {
    const custos = {};
    document.querySelectorAll('#custosContainer .cost-item').forEach(item => {
        const nome = item.querySelector('.custo-nome').value;
        const valor = parseFloat(item.querySelector('.custo-valor').value) || 0;
        if (nome && valor > 0) {
            custos[nome] = valor;
        }
    });
    return custos;
}

// ===== SOCIEDADE =====

function _calcMeuEstoquePct() {
    const tipo = document.getElementById('prodSociedade')?.value || 'solo';
    if (tipo === 'solo')          return 100;
    if (tipo === 'meio_a_meio')   return 50;
    if (tipo === 'socio_lucro')   return 100;
    if (tipo === 'personalizado') return parseFloat(document.getElementById('prodMeuEstoque')?.value) || 100;
    return 100;
}
function _calcMeuLucroPct() {
    const tipo = document.getElementById('prodSociedade')?.value || 'solo';
    if (tipo === 'solo')          return 100;
    if (tipo === 'meio_a_meio')   return 50;
    if (tipo === 'socio_lucro')   return 100 - (parseFloat(document.getElementById('prodPercentualSocio')?.value) || 50);
    if (tipo === 'personalizado') return parseFloat(document.getElementById('prodMeuLucro')?.value) || 100;
    return 100;
}
function atualizarPreviewSociedade() {
    const tipo      = document.getElementById('prodSociedade')?.value || 'solo';
    const precoCusto= parseFloat(document.getElementById('prodPrecoCusto')?.value) || 0;
    const precoVenda= parseFloat(document.getElementById('prodPrecoVenda')?.value) || 0;
    const quantidade= parseInt(document.getElementById('prodQuantidade')?.value) || 0;
    const el        = document.getElementById('preview-sociedade');
    if (!el) return;

    let meuEstoquePct = 100;
    let meuLucroPct   = 100;

    if (tipo === 'solo') {
        meuEstoquePct = 100; meuLucroPct = 100;
    } else if (tipo === 'meio_a_meio') {
        meuEstoquePct = 50; meuLucroPct = 50;
    } else if (tipo === 'socio_lucro') {
        const pctSocio = parseFloat(document.getElementById('prodPercentualSocio')?.value) || 50;
        meuEstoquePct = 100; meuLucroPct = 100 - pctSocio;
    } else if (tipo === 'personalizado') {
        meuEstoquePct = parseFloat(document.getElementById('prodMeuEstoque')?.value) || 100;
        meuLucroPct   = parseFloat(document.getElementById('prodMeuLucro')?.value)   || 100;
    }

    if (precoCusto <= 0 && precoVenda <= 0) { el.style.display = 'none'; return; }

    // Somar todos os custos adicionais e comissão para cálculo correto de lucro
    var _custosAdd = 0;
    document.querySelectorAll('#custosContainer .cost-item').forEach(function(item) {
        _custosAdd += parseFloat(item.querySelector('.custo-valor') ? item.querySelector('.custo-valor').value : 0) || 0;
    });
    var _comissaoPreview = parseFloat(document.getElementById('prodComissao') ? document.getElementById('prodComissao').value : 0) || 0;
    var custoTotalUnit   = precoCusto + _custosAdd + _comissaoPreview;
    const lucroUnit        = precoVenda - custoTotalUnit;
    const meuCustoUnit     = custoTotalUnit * (meuEstoquePct / 100);
    const meuLucroUnit     = lucroUnit   * (meuLucroPct   / 100);
    const meuCapitalTotal  = meuCustoUnit * quantidade;
    const meuLucroTotal    = meuLucroUnit * quantidade;
    const meuRetornoPct    = meuCapitalTotal > 0 ? (meuLucroTotal / meuCapitalTotal) * 100 : 0;

    el.style.display = 'block';
    el.innerHTML = `
            <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:12px;">
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📊 Sua participação calculada</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;">
                    <div style="background:var(--bg-surface);border-radius:8px;padding:10px;text-align:center;">
                        <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Meu % estoque</div>
                        <div style="font-size:18px;font-weight:800;color:var(--blue);">${meuEstoquePct}%</div>
                    </div>
                    <div style="background:var(--bg-surface);border-radius:8px;padding:10px;text-align:center;">
                        <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Meu % lucro</div>
                        <div style="font-size:18px;font-weight:800;color:var(--purple-light);">${meuLucroPct}%</div>
                    </div>
                    <div style="background:var(--bg-surface);border-radius:8px;padding:10px;text-align:center;">
                        <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Meu capital</div>
                        <div style="font-size:16px;font-weight:700;color:var(--text-main);">R$ ${meuCapitalTotal.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;text-align:center;">
                        <div style="font-size:9px;color:var(--green);text-transform:uppercase;">Meu lucro total</div>
                        <div style="font-size:16px;font-weight:700;color:${meuLucroUnit>=0?'var(--green)':'var(--red)'};">R$ ${meuLucroTotal.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--bg-surface);border-radius:8px;padding:10px;text-align:center;">
                        <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Meu retorno</div>
                        <div style="font-size:16px;font-weight:700;color:${meuRetornoPct>=20?'var(--green)':meuRetornoPct>=10?'var(--yellow)':'var(--red)'};">${meuRetornoPct.toFixed(1)}%</div>
                    </div>
                </div>
            </div>`;
}
function atualizarCamposSociedade() {
    const tipo = document.getElementById('prodSociedade').value;
    const campoNome = document.getElementById('campo-nome-socio');
    const campoPercentual = document.getElementById('campo-percentual-socio');
    const campoPersonalizado = document.getElementById('campo-personalizado');
    const campoMeuPct = document.getElementById('campo-meu-percentual');
    const info = document.getElementById('info-sociedade');

    // Ocultar tudo primeiro
    if (campoPersonalizado) campoPersonalizado.style.display = 'none';
    if (campoMeuPct)        campoMeuPct.style.display        = 'none';

    if (tipo === 'solo') {
        campoNome.style.display = 'none';
        campoPercentual.style.display = 'none';
        info.style.background = '#e3f2fd';
        info.style.color = '#1565c0';
        info.textContent = '👤 Este estoque é 100% seu. Todo o lucro vai para você.';
    } else if (tipo === 'meio_a_meio') {
        campoNome.style.display = 'flex';
        campoPercentual.style.display = 'none';
        info.style.background = '#f3e5f5';
        info.style.color = '#6a1b9a';
        info.textContent = '🤝 Sociedade 50/50 — o custo e o lucro são divididos igualmente entre você e o sócio.';
    } else if (tipo === 'socio_lucro') {
        campoNome.style.display = 'flex';
        campoPercentual.style.display = 'flex';
        info.style.background = '#e8f5e9';
        info.style.color = '#2e7d32';
        info.textContent = '📊 Sócio no lucro — você banca o produto, mas divide apenas o lucro com o sócio na % definida.';
    } else if (tipo === 'personalizado') {
        campoNome.style.display = '';
        campoPercentual.style.display = 'none';
        if (campoPersonalizado) campoPersonalizado.style.display = '';
        info.style.background = 'rgba(124,58,237,0.1)';
        info.style.color = 'var(--purple-light)';
        info.textContent = '⚙️ Personalizado — defina exatamente sua % do estoque e do lucro.';
    }
    atualizarPreviewSociedade();
}
// ===== CORES =====
function adicionarCor() {
    const container = document.getElementById('coresContainer');
    const id = Date.now();
    const html = `
                <div class="cor-item-form" id="cor-${id}">
                    <input type="color" class="cor-hex" value="#3b82f6" style="width:36px;height:36px;border:none;border-radius:50%;cursor:pointer;padding:0;" title="Escolha a cor">
                    <input type="text" class="cor-nome" placeholder="Nome da cor (Ex: Azul, Preto, Vermelho...)" style="border:1px solid #ddd;padding:8px;border-radius:4px;">
                    <input type="number" class="cor-qtd" placeholder="Quantidade" min="0" style="border:1px solid #ddd;padding:8px;border-radius:4px;">
                    <button class="btn-danger" onclick="document.getElementById('cor-${id}').remove()" style="padding:6px 10px;font-size:12px;">Remover</button>
                </div>
            `;
    container.innerHTML += html;
}
function obterCoresDoFormulario() {
    const cores = [];
    document.querySelectorAll('#coresContainer .cor-item-form').forEach(item => {
        const nome = item.querySelector('.cor-nome').value.trim();
        const hex = item.querySelector('.cor-hex').value;
        const qtd = parseInt(item.querySelector('.cor-qtd').value) || 0;
        if (nome) cores.push({ nome, hex, quantidade: qtd });
    });
    return cores;
}
// ===== PRODUTOS =====

// ── Compressor de imagem (evita exceder limite do Supabase 5MB) ──
function _comprimirImagem(base64, maxWidthPx=400, qualidade=0.50) {
    return new Promise((resolve) => {
        if (!base64) { resolve(null); return; }
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            let w = img.width, h = img.height;
            if (w > maxWidthPx) { h = Math.round(h * maxWidthPx / w); w = maxWidthPx; }
            canvas.width = w; canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', qualidade));
        };
        img.onerror = () => resolve(null);
        img.src = base64;
    });
}
async function salvarProduto() {
    const nome = document.getElementById('prodNome').value.trim();
    const lojaId = document.getElementById('prodLoja').value;
    const data = document.getElementById('prodData').value;
    const quantidade = parseInt(document.getElementById('prodQuantidade').value) || 0;
    const precoCusto = parseFloat(document.getElementById('prodPrecoCusto').value) || 0;
    const precoVenda = parseFloat(document.getElementById('prodPrecoVenda').value) || 0;
    const custos = obterCustosDoFormulario();

    if (!nome) { mostrarMensagem('mensagem-produto', 'Digite o nome do produto', 'error'); return; }
    if (!lojaId || lojaId === '' || lojaId === '0') { mostrarMensagem('mensagem-produto', 'Selecione uma loja (crie uma na aba 🏪 Lojas primeiro)', 'error'); return; }
    if (!data) { mostrarMensagem('mensagem-produto', 'Selecione uma data', 'error'); return; }
    if (quantidade <= 0) { mostrarMensagem('mensagem-produto', 'Informe a quantidade', 'error'); return; }
    if (precoCusto <= 0) { mostrarMensagem('mensagem-produto', 'Informe o preço de compra', 'error'); return; }
    if (precoVenda <= 0) { mostrarMensagem('mensagem-produto', 'Informe o preço de venda', 'error'); return; }

    const _fotoRaw = document.querySelector('#previewFotoContainer img')?.src || null;
    const fotoDataUrl = _fotoRaw ? await _comprimirImagem(_fotoRaw, 400, 0.50) : null;

    const produto = {
        id: Date.now(),
        nome,
        loja: lojaId,
        data,
        quantidade,
        precoCusto,
        precoVenda,
        comissao: parseFloat(document.getElementById('prodComissao').value) || 0,
        desconto: parseFloat(document.getElementById('prodDesconto').value) || 0,
        playbook: document.getElementById('prodPlaybook').value || '',
        sociedade: document.getElementById('prodSociedade').value || 'solo',
        nomeSocio: document.getElementById('prodNomeSocio').value || '',
        percentualSocio: parseFloat(document.getElementById('prodPercentualSocio').value) || 50,
        meuEstoquePct: _calcMeuEstoquePct(),
        meuLucroPct:   _calcMeuLucroPct(),
        custos,
        cores: obterCoresDoFormulario(),
        foto: fotoDataUrl
    };

    const produtos = [...(_ler('produtos') || []), produto];
    const estoque = { ...(_ler('estoque') || {}) };
    estoque[produto.id] = { quantidade, historico: [] };
    if (produto.cores && produto.cores.length > 0) {
        estoque[produto.id].cores = {};
        produto.cores.forEach(cor => {
            estoque[produto.id].cores[cor.nome] = { quantidade: cor.quantidade, hex: cor.hex, historico: [] };
        });
    }
    try {
        await Promise.all([
            _salvar('produtos', produtos),
            _salvar('estoque', estoque)
        ]);
        mostrarMensagem('mensagem-produto', '✓ Produto salvo com sucesso!', 'success');
        limparProduto();
        atualizarListaProdutos();
        atualizarSelects();
    } catch(e) {
        mostrarMensagem('mensagem-produto', '❌ Erro ao salvar produto.', 'error');
    }
}

function limparProduto() {
    document.getElementById('prodNome').value = '';
    document.getElementById('prodLoja').value = '';
    document.getElementById('prodData').valueAsDate = new Date();
    document.getElementById('prodQuantidade').value = '';
    document.getElementById('prodPrecoCusto').value = '';
    document.getElementById('prodPrecoVenda').value = '';
    document.getElementById('prodComissao').value = '';
    document.getElementById('prodDesconto').value = '';
    document.getElementById('prodPlaybook').value = '';
    document.getElementById('prodSociedade').value = 'solo';
    document.getElementById('prodNomeSocio').value = '';
    document.getElementById('prodPercentualSocio').value = '';
    document.getElementById('campo-nome-socio').style.display = 'none';
    document.getElementById('campo-percentual-socio').style.display = 'none';
    const cp = document.getElementById('campo-personalizado'); if(cp) cp.style.display='none';
    const me = document.getElementById('prodMeuEstoque'); if(me) me.value='100';
    const ml = document.getElementById('prodMeuLucro');   if(ml) ml.value='100';
    const ps = document.getElementById('preview-sociedade'); if(ps) ps.style.display='none';
    document.getElementById('info-sociedade').textContent = '👤 Este estoque é 100% seu. Todo o lucro vai para você.';
    document.getElementById('info-sociedade').style.background = '#e3f2fd';
    document.getElementById('info-sociedade').style.color = '#1565c0';
    document.getElementById('prodFoto').value = '';
    document.getElementById('previewFotoContainer').innerHTML = '<span class="empty">📷</span>';
    document.getElementById('custosContainer').innerHTML = '';
    document.getElementById('coresContainer').innerHTML = '';
    adicionarCusto();
}
function atualizarListaProdutos() {
    let produtos = _ler('produtos') || [];
    let lojas    = _ler('lojas')    || [];
    let metricas = _ler('metricas') || [];

    // Popular filtro de loja
    const selLoja = document.getElementById('filtro-prod-loja');
    if (selLoja && selLoja.options.length <= 1) {
        lojas.forEach(l => { const o = document.createElement('option'); o.value = l.id; o.textContent = l.nome; selLoja.appendChild(o); });
    }

    // Aplicar filtros
    const busca  = document.getElementById('filtro-prod-busca')?.value.toLowerCase() || '';
    const lojaF  = document.getElementById('filtro-prod-loja')?.value || '';
    const ordem  = document.getElementById('filtro-prod-ordem')?.value || 'recente';

    let filtrados = produtos.filter(p => {
        const matchBusca = !busca || p.nome.toLowerCase().includes(busca);
        const matchLoja  = !lojaF  || _lojaIdDoProduto(p) === String(lojaF);
        return matchBusca && matchLoja;
    });

    // Ordenar
    filtrados.sort((a, b) => {
        if (ordem === 'nome')    return a.nome.localeCompare(b.nome);
        if (ordem === 'custo')   return (parseFloat(b.precoCusto)||0) - (parseFloat(a.precoCusto)||0);
        if (ordem === 'margem') {
            const mA = (parseFloat(a.precoVenda)||0) - (parseFloat(a.precoCusto)||0);
            const mB = (parseFloat(b.precoVenda)||0) - (parseFloat(b.precoCusto)||0);
            return mB - mA;
        }
        return b.id - a.id; // recente
    });

    const count = document.getElementById('filtro-prod-count');
    if (count) count.textContent = `${filtrados.length} de ${produtos.length} produto(s)`;

    let html = '';
    filtrados.forEach(prod => {
        try {
            const loja = lojas.find(l => String(l.id) === _lojaIdDoProduto(prod));
            const nomeLojaJA = loja?.nome || '—';
            const metricasProd = metricas.filter(m => m.produto === prod.nome);
            const trafegoDiario = metricasProd.reduce((sum, m) => sum + (parseFloat(m.trafego) || 0), 0);
            const precoCusto = parseFloat(prod.precoCusto || prod.custoDireto || 0);
            const precoVenda = parseFloat(prod.precoVenda || 0);
            const comissao = parseFloat(prod.comissao || 0);
            const desconto = parseFloat(prod.desconto || 0);
            const quantidade = parseInt(prod.quantidade || 1);
            const foto = prod.foto || prod.imagem || null;
            const custosAdicionais = Object.values(prod.custos || {}).reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
            const custoTotalUnit = precoCusto + custosAdicionais + comissao + desconto;
            const lucroUnit = precoVenda - custoTotalUnit;
            const margemTotal = lucroUnit * quantidade;
            const pctUnit = precoVenda > 0 ? ((lucroUnit / precoVenda) * 100).toFixed(1) : '0.0';
            const pctTotal = (precoVenda * quantidade) > 0 ? ((margemTotal / (precoVenda * quantidade)) * 100).toFixed(1) : '0.0';
            const margemRestante = margemTotal - trafegoDiario;

            const custosHtml = Object.entries(prod.custos || {}).map(([nome, valor]) =>
                `<div style="display:flex;justify-content:space-between;padding:5px 0;font-size:12px;border-bottom:1px solid #eee;">
                            <span style="color:#666;">${nome}</span>
                            <strong>R$ ${parseFloat(valor).toFixed(2)}</strong>
                        </div>`
            ).join('');

            html += `
                        <div class="product-card-expanded" style="position:relative;">
                            <label style="position:absolute;top:10px;left:10px;z-index:5;display:flex;align-items:center;gap:6px;background:rgba(0,0,0,0.6);border:1px solid var(--border);border-radius:6px;padding:5px 8px;cursor:pointer;font-size:11px;font-weight:700;color:#fff;">
                                <input type="checkbox" class="prod-bulk-check" data-prod-id="${prod.id}" onchange="bulkAtualizarBarra()" style="margin:0;cursor:pointer;width:14px;height:14px;">
                                Selecionar
                            </label>
                            <div class="product-image-container">
                                <div class="product-image ${!foto ? 'empty' : ''}">
                                    ${foto ? `<img src="${foto}">` : '📷'}
                                </div>
                                <button class="btn-info" style="padding:5px 10px;font-size:12px;" onclick="abrirModalEdicao(${prod.id})">✏️ Editar</button>
                                <button class="btn-secondary" style="padding:5px 10px;font-size:12px;margin-top:4px;" onclick="gerarPDFProduto(${prod.id})">📄 PDF</button>
                            </div>

                            <div class="product-info">
                                <div class="product-title">${prod.nome}</div>
                                <div class="product-detail"><strong>Loja:</strong> <span class="shop-badge">${nomeLojaJA}</span></div>
                                <div class="product-detail"><strong>Playbook:</strong> ${prod.playbook || '—'}</div>
                                <div class="product-detail"><strong>Quantidade:</strong> ${quantidade} un. &nbsp;|&nbsp; <strong>Data:</strong> ${new Date(prod.data).toLocaleDateString('pt-BR')}</div>
                                ${(() => {
                            const dias = prod.data ? Math.floor((new Date() - new Date(prod.data)) / (1000*60*60*24)) : 0;
                            const cor = dias <= 15 ? '#2e7d32' : dias <= 30 ? '#e65100' : '#c62828';
                            const emoji = dias <= 15 ? '🟢' : dias <= 30 ? '🟡' : '🔴';
                            const status = dias <= 15 ? 'Girando bem' : dias <= 30 ? 'Atenção' : 'Parado!';
                            return `<div style="display:inline-block;background:${cor}15;border:1px solid ${cor}40;color:${cor};padding:4px 12px;border-radius:12px;font-size:12px;font-weight:600;">${emoji} ${dias} dias em estoque — ${status}</div>`;
                        })()}
                                ${(() => {
                            const s = prod.sociedade || 'solo';
                            const nome = prod.nomeSocio || '';
                            const pct = prod.percentualSocio || 50;
                            if (s === 'solo') return `<div style="display:inline-block;background:rgba(59,130,246,0.1);color:var(--blue);padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;">👤 Solo — 100% seu</div>`;
                            if (s === 'meio_a_meio') return `<div style="display:inline-block;background:rgba(124,58,237,0.1);color:var(--purple-light);padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;">🤝 50/50 com ${nome || 'Sócio'}</div>`;
                            return `<div style="display:inline-block;background:rgba(16,185,129,0.1);color:var(--green-light);padding:4px 10px;border-radius:12px;font-size:12px;font-weight:600;">📊 Sócio no lucro — ${nome || 'Sócio'} recebe ${pct}%</div>`;
                        })()}

                                <div class="cost-breakdown">
                                    <div class="cost-section-title">💰 Custos Detalhados (por unidade)</div>
                                    <div style="display:flex;justify-content:space-between;padding:5px 0;font-size:12px;border-bottom:1px solid #eee;">
                                        <span style="color:#666;">Preço de Compra</span>
                                        <strong>R$ ${precoCusto.toFixed(2)}</strong>
                                    </div>
                                    ${custosHtml}
                                    <div style="display:flex;justify-content:space-between;padding:5px 0;font-size:12px;border-bottom:1px solid #eee;">
                                        <span style="color:#666;">Comissão</span>
                                        <strong>R$ ${comissao.toFixed(2)}</strong>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;padding:5px 0;font-size:12px;border-bottom:1px solid #eee;">
                                        <span style="color:#666;">Desconto</span>
                                        <strong>R$ ${desconto.toFixed(2)}</strong>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:13px;font-weight:700;color:var(--purple-light);border-top:2px solid #e0e0e0;margin-top:4px;">
                                        <span>CUSTO TOTAL UNITÁRIO</span>
                                        <span>R$ ${custoTotalUnit.toFixed(2)}</span>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px;font-weight:600;color:var(--text-main);">
                                        <span>PREÇO DE VENDA</span>
                                        <span>R$ ${precoVenda.toFixed(2)}</span>
                                    </div>
                                </div>

                                <div class="margem-cards">
                                    <div class="margem-card">
                                        <div class="margem-card-label">Lucro por Unidade</div>
                                        <div class="margem-card-valor">R$ ${lucroUnit.toFixed(2)}</div>
                                        <div class="margem-card-pct">Margem: ${pctUnit}%</div>
                                    </div>
                                    <div class="margem-card">
                                        <div class="margem-card-label">Margem Total (${quantidade} un)</div>
                                        <div class="margem-card-valor">R$ ${margemTotal.toFixed(2)}</div>
                                        <div class="margem-card-pct">Margem: ${pctTotal}%</div>
                                    </div>
                                </div>

                                ${(() => {
                            const s    = prod.sociedade || 'solo';
                            const nome = prod.nomeSocio || 'Sócio';
                            if (s === 'solo') return '';

                            // Usar meuLucroPct salvo no produto (já calculado corretamente no cadastro)
                            const meuPct   = parseFloat(prod.meuLucroPct ?? 100);
                            const socioPct = 100 - meuPct;
                            const meuLucro  = margemTotal * (meuPct  / 100);
                            const lucrSocio = margemTotal * (socioPct / 100);

                            let descricao;
                            if (s === 'meio_a_meio')   descricao = 'Divisão 50/50 com ' + nome;
                            else if (s === 'socio_lucro') descricao = nome + ' recebe ' + socioPct.toFixed(0) + '% do lucro';
                            else descricao = 'Divisão personalizada com ' + nome + ' (' + meuPct.toFixed(0) + '% / ' + socioPct.toFixed(0) + '%)';

                            return '<div class="cost-breakdown">' +
                                '<div class="cost-section-title">🤝 Divisão do Lucro — ' + descricao + '</div>' +
                                '<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;">' +
                                    '<span style="color:#666;">Seu lucro (' + meuPct.toFixed(0) + '%)</span>' +
                                    '<strong style="color:var(--green-light);">R$ ' + meuLucro.toFixed(2) + '</strong>' +
                                '</div>' +
                                '<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-top:1px solid #e0e0e0;">' +
                                    '<span style="color:#666;">Lucro de ' + nome + ' (' + socioPct.toFixed(0) + '%)</span>' +
                                    '<strong style="color:var(--purple-light);">R$ ' + lucrSocio.toFixed(2) + '</strong>' +
                                '</div>' +
                            '</div>';
                        })()}

                                <div class="cost-breakdown">
                                    <div class="cost-section-title">📊 Tráfego e Saldo de Margem</div>
                                    <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;">
                                        <span style="color:#666;">Já gasto em tráfego</span>
                                        <strong style="color:#e65100;">R$ ${trafegoDiario.toFixed(2)}</strong>
                                    </div>
                                    <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;font-weight:700;border-top:1px solid #e0e0e0;margin-top:4px;">
                                        <span>Margem restante</span>
                                        <span style="color:${margemRestante >= 0 ? '#2e7d32' : '#c62828'};">R$ ${margemRestante.toFixed(2)}</span>
                                    </div>
                                </div>

                                ${(() => {
                            const estoque = _ler('estoque') || {};
                            const chaveEstProd = Object.keys(estoque).find(k => String(k) === String(prod.id));
                            const estProd = chaveEstProd !== undefined ? estoque[chaveEstProd] : null;
                            const cores = estProd?.cores || {};
                            const coresList = Object.entries(cores);
                            if (coresList.length === 0) return '';
                            const coresHtml = coresList.map(([nomeCor, dadosCor]) =>
                                `<div class="cor-estoque-item">
                                            <span class="cor-badge" style="background:${dadosCor.hex};"></span>
                                            <span>${nomeCor}</span>
                                            <strong style="color:var(--purple-light);">${dadosCor.quantidade} un</strong>
                                            <div class="cor-estoque-btns">
                                                <button class="cor-estoque-btn cor-btn-entrada" onclick="abrirModalCor(${prod.id},'${nomeCor}','entrada')">+</button>
                                                <button class="cor-estoque-btn cor-btn-saida" onclick="abrirModalCor(${prod.id},'${nomeCor}','saida')">−</button>
                                            </div>
                                        </div>`
                            ).join('');
                            return `<div class="cost-breakdown">
                                        <div class="cost-section-title">🎨 Estoque por Cor</div>
                                        <div class="cores-estoque">${coresHtml}</div>
                                    </div>`;
                        })()}

                                ${(() => {
                            // Painel de métricas do produto
                            const vendas = _ler('vendas') || [];
                            const vendasProd = vendas.filter(v => v.produtoId == prod.id || v.produtoNome === prod.nome);
                            const totalVendas = vendasProd.reduce((s, v) => s + (v.quantidade || 0), 0);
                            const lucroRealizado = vendasProd.reduce((s, v) => s + (v.lucroTotal || 0), 0);
                            const receitaRealizada = vendasProd.reduce((s, v) => s + ((v.precoFinal || 0) * (v.quantidade || 0)), 0);

                            const metricasProd = metricas.filter(m => m.produto === prod.nome || m.produto == prod.id);
                            const totalTrafego = metricasProd.reduce((s, m) => s + (parseFloat(m.trafego) || 0), 0);
                            const totalLeads = metricasProd.reduce((s, m) => s + (m.etapas?.[0] || 0), 0);
                            const cplMedio = totalLeads > 0 ? (totalTrafego / totalLeads).toFixed(2) : '—';
                            const diasAtivo = prod.data ? Math.floor((new Date() - new Date(prod.data)) / (1000*60*60*24)) : 0;

                            return `<div class="cost-breakdown">
                                        <div class="cost-section-title">📈 Desempenho do Produto</div>
                                        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px;">
                                            <div style="background:white;border:1px solid var(--border);border-radius:6px;padding:8px;text-align:center;">
                                                <div style="font-size:10px;color:#666;">Unidades Vendidas</div>
                                                <div style="font-size:18px;font-weight:700;color:var(--purple-light);">${totalVendas}</div>
                                                <div style="font-size:10px;color:#999;">${vendasProd.length} pedidos</div>
                                            </div>
                                            <div style="background:white;border:1px solid var(--border);border-radius:6px;padding:8px;text-align:center;">
                                                <div style="font-size:10px;color:#666;">Receita Realizada</div>
                                                <div style="font-size:15px;font-weight:700;color:var(--purple-light);">R$ ${receitaRealizada.toFixed(0)}</div>
                                                <div style="font-size:10px;color:var(--green-light);font-weight:600;">Lucro: R$ ${lucroRealizado.toFixed(0)}</div>
                                            </div>
                                            <div style="background:white;border:1px solid var(--border);border-radius:6px;padding:8px;text-align:center;">
                                                <div style="font-size:10px;color:#666;">Gasto em Tráfego</div>
                                                <div style="font-size:15px;font-weight:700;color:#e65100;">R$ ${totalTrafego.toFixed(0)}</div>
                                                <div style="font-size:10px;color:#999;">CPL: R$ ${cplMedio}</div>
                                            </div>
                                        </div>
                                    </div>`;
                        })()}
                            </div>

                            <div class="product-actions">
                                <button class="btn-danger" style="padding:5px 10px;font-size:12px;" onclick="deletarProduto(${prod.id})">🗑️ Deletar</button>
                            </div>
                        </div>
                    `;
        } catch(e) {
            html += `<div style="background:rgba(244,63,94,0.08);padding:10px;border-radius:4px;margin-bottom:10px;font-size:12px;">
                        ⚠️ Erro ao renderizar produto <strong>${prod.nome || prod.id}</strong>: ${e.message}
                    </div>`;
        }
    });

    document.getElementById('lista-produtos-detalhada').innerHTML = html || '<div class="no-data">Nenhum produto cadastrado</div>';
}

async function deletarProduto(id) {
    if (confirm('Tem certeza?')) {
        const produtos = (_ler('produtos') || []).filter(p => p.id !== id);
        await _salvar('produtos', produtos);
        atualizarListaProdutos();
        atualizarSelects();
    }
}

function abrirModalEdicao(prodId) {
    const produtos = _ler('produtos') || [];
    const lojas    = _ler('lojas')    || [];
    // Aceitar prodId como string ou número (tolerância a dados antigos do Supabase)
    const prod     = produtos.find(p => String(p.id) === String(prodId));
    if (!prod) {
        console.warn('[abrirModalEdicao] Produto não encontrado para id:', prodId, '— produtos disponíveis:', produtos.map(p => p.id));
        alert('Produto não encontrado. Recarregue a página e tente novamente.');
        return;
    }

    const custosHtml = Object.entries(prod.custos || {}).map(([nome, valor]) =>
        `<div class="cost-item" style="display:flex;gap:6px;margin-bottom:6px;">
                    <input type="text" class="custo-nome-edit" value="${nome}" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:6px;font-family:inherit;">
                    <input type="number" class="custo-valor-edit" value="${valor}" step="0.01" style="width:100px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:6px;font-family:inherit;">
                    <button onclick="this.parentElement.remove()" style="background:rgba(244,63,94,0.1);border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:6px 10px;border-radius:6px;cursor:pointer;">✕</button>
                </div>`
    ).join('');

    const soc = prod.sociedade || 'solo';
    const meuLucPct = prod.meuLucroPct != null ? prod.meuLucroPct : 100;
    const meuEstPct = prod.meuEstoquePct != null ? prod.meuEstoquePct : 100;

    document.getElementById('modal-editar-produto')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-editar-produto';
    m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;';
    m.innerHTML = `
            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:600px;margin:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
                    <div style="font-size:16px;font-weight:800;color:var(--text-main);">✏️ Editar Produto</div>
                    <button onclick="document.getElementById('modal-editar-produto').remove()" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 10px;border-radius:8px;cursor:pointer;font-size:16px;">✕</button>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
                    <div class="form-group"><label>Nome *</label>
                        <input type="text" id="ep-nome" value="${prod.nome}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Loja</label>
                        <select id="ep-loja" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                            ${lojas.map(l => `<option value="${l.id}" ${prod.loja==l.id||prod.lojaId==l.id?'selected':''}>${l.nome}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group"><label>Quantidade</label>
                        <input type="number" id="ep-qtd" value="${(_estLinha(prod.id) && _estLinha(prod.id).quantidade != null) ? _estLinha(prod.id).quantidade : (prod.quantidade||0)}"${(_estLinha(prod.id)||{}).gerenciado ? ' readonly title="Estoque por cor e cidade: ajuste pela aba Estoque"' : ''} style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Playbook</label>
                        <input type="text" id="ep-playbook" value="${prod.playbook||''}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>

                <div style="font-size:11px;font-weight:700;color:var(--text-dim);text-transform:uppercase;margin-bottom:8px;">💰 Preços</div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
                    <div class="form-group"><label>Preço de Compra</label>
                        <input type="number" id="ep-custo" value="${prod.precoCusto||prod.custoDireto||0}" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Preço de Venda</label>
                        <input type="number" id="ep-venda" value="${prod.precoVenda||0}" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Comissão</label>
                        <input type="number" id="ep-comissao" value="${prod.comissao||0}" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>

                <div style="font-size:11px;font-weight:700;color:var(--text-dim);text-transform:uppercase;margin-bottom:8px;">💸 Custos Adicionais</div>
                <div id="ep-custos-container" style="margin-bottom:8px;">${custosHtml}</div>
                <button onclick="epAdicionarCusto()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:7px 14px;border-radius:8px;cursor:pointer;font-size:12px;font-family:inherit;margin-bottom:14px;">➕ Adicionar custo</button>

                <div style="font-size:11px;font-weight:700;color:var(--text-dim);text-transform:uppercase;margin-bottom:8px;">🤝 Sociedade</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
                    <div class="form-group"><label>Tipo</label>
                        <select id="ep-soc" onchange="epToggleSocio()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                            <option value="solo" ${soc==='solo'?'selected':''}>👤 100% meu</option>
                            <option value="socio_lucro" ${soc==='socio_lucro'?'selected':''}>📊 Sócio só no lucro</option>
                            <option value="meio_a_meio" ${soc==='meio_a_meio'?'selected':''}>⚖️ 50/50 no estoque</option>
                            <option value="personalizado" ${soc==='personalizado'?'selected':''}>⚙️ Personalizado</option>
                        </select>
                    </div>
                    <div id="ep-soc-pct" style="display:${(soc==='socio_lucro'||soc==='meio_a_meio')?'block':'none'}">
                        <div class="form-group"><label>Minha % no lucro</label>
                            <input type="number" id="ep-meu-luc" value="${meuLucPct}" min="0" max="100" step="1" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                        </div>
                    </div>
                </div>

                <!-- Campos personalizados: % estoque + % lucro independentes -->
                <div id="ep-soc-personalizado" style="display:${soc==='personalizado'?'block':'none'};background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:14px;">
                    <div style="font-size:12px;font-weight:700;color:var(--purple-light);margin-bottom:10px;">⚙️ Defina sua participação exata</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <div class="form-group" style="margin:0;">
                            <label>Minha % do Estoque</label>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <input type="number" id="ep-meu-est" value="${meuEstPct}" min="0" max="100" step="1" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                                <span style="color:var(--text-muted);font-size:13px;font-weight:600;">%</span>
                            </div>
                            <div style="font-size:10px;color:var(--text-dim);margin-top:3px;">Quanto do custo do estoque é seu</div>
                        </div>
                        <div class="form-group" style="margin:0;">
                            <label>Minha % do Lucro</label>
                            <div style="display:flex;align-items:center;gap:8px;">
                                <input type="number" id="ep-meu-luc-perso" value="${meuLucPct}" min="0" max="100" step="1" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                                <span style="color:var(--text-muted);font-size:13px;font-weight:600;">%</span>
                            </div>
                            <div style="font-size:10px;color:var(--text-dim);margin-top:3px;">Quanto do lucro líquido fica com você</div>
                        </div>
                    </div>
                </div>

                <div style="display:flex;gap:8px;margin-top:8px;">
                    <button onclick="epSalvar(${prodId})" style="flex:1;background:var(--green);border:none;color:#fff;padding:12px;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700;font-family:inherit;">💾 Salvar</button>
                    <button onclick="gerarPDFProduto(${prodId})" style="background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.3);color:var(--blue);padding:12px 16px;border-radius:8px;cursor:pointer;font-size:13px;font-family:inherit;">📄 PDF</button>
                    <button onclick="document.getElementById('modal-editar-produto').remove()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:12px 16px;border-radius:8px;cursor:pointer;font-family:inherit;">Cancelar</button>
                </div>
            </div>`;
    document.body.appendChild(m);
}
function epToggleSocio() {
    var soc  = document.getElementById('ep-soc')?.value;
    var grp  = document.getElementById('ep-soc-pct');             // % lucro (socio_lucro / meio_a_meio)
    var pers = document.getElementById('ep-soc-personalizado');   // estoque + lucro independentes
    if (grp)  grp.style.display  = (soc === 'socio_lucro' || soc === 'meio_a_meio') ? 'block' : 'none';
    if (pers) pers.style.display = (soc === 'personalizado') ? 'block' : 'none';
}
function epAdicionarCusto() {
    var c = document.getElementById('ep-custos-container');
    if (!c) return;
    var div = document.createElement('div');
    div.className = 'cost-item';
    div.style.cssText = 'display:flex;gap:6px;margin-bottom:6px;';
    div.innerHTML = '<input type="text" class="custo-nome-edit" placeholder="Ex: Frete..." style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:6px;font-family:inherit;">' +
        '<input type="number" class="custo-valor-edit" placeholder="0" step="0.01" style="width:100px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:6px;font-family:inherit;">' +
        '<button onclick="this.parentElement.remove()" style="background:rgba(244,63,94,0.1);border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:6px 10px;border-radius:6px;cursor:pointer;">✕</button>';
    c.appendChild(div);
}
async function epSalvar(prodId) {
    var produtos = _ler('produtos') || [];
    var idx = produtos.findIndex(p => String(p.id) === String(prodId));
    if (idx === -1) return;

    var custos = {};
    document.querySelectorAll('#ep-custos-container .cost-item').forEach(item => {
        var nome  = item.querySelector('.custo-nome-edit')?.value?.trim();
        var valor = parseFloat(item.querySelector('.custo-valor-edit')?.value) || 0;
        if (nome && valor > 0) custos[nome] = valor;
    });

    var soc = document.getElementById('ep-soc')?.value || 'solo';

    // Calcular % estoque e % lucro conforme o tipo de sociedade
    var meuEstoquePct = 100;
    var meuLucroPct   = 100;
    if (soc === 'solo') {
        meuEstoquePct = 100; meuLucroPct = 100;
    } else if (soc === 'meio_a_meio') {
        meuEstoquePct = 50;
        meuLucroPct   = parseFloat(document.getElementById('ep-meu-luc')?.value) || 50;
    } else if (soc === 'socio_lucro') {
        meuEstoquePct = 100;
        meuLucroPct   = parseFloat(document.getElementById('ep-meu-luc')?.value) || 100;
    } else if (soc === 'personalizado') {
        meuEstoquePct = parseFloat(document.getElementById('ep-meu-est')?.value)        || 100;
        meuLucroPct   = parseFloat(document.getElementById('ep-meu-luc-perso')?.value)  || 100;
    }

    produtos[idx] = {
        ...produtos[idx],
        nome:          document.getElementById('ep-nome')?.value?.trim(),
        loja:          document.getElementById('ep-loja')?.value,
        quantidade:    parseInt(document.getElementById('ep-qtd')?.value) || 0,
        playbook:      document.getElementById('ep-playbook')?.value || '',
        precoCusto:    parseFloat(document.getElementById('ep-custo')?.value) || 0,
        precoVenda:    parseFloat(document.getElementById('ep-venda')?.value) || 0,
        comissao:      parseFloat(document.getElementById('ep-comissao')?.value) || 0,
        sociedade:     soc,
        meuLucroPct:   meuLucroPct,
        meuEstoquePct: meuEstoquePct,
        custos,
    };

    // Sincronizar quantidade no estoque também (senão card das Lojas mostra 0)
    var estoque = _ler('estoque') || {};
    var qtdSet  = produtos[idx].quantidade;
    var pid     = produtos[idx].id;
    // Preserva quaisquer atributos existentes (cores, historico)
    var entradaExistente = estoque[pid] || estoque[String(pid)] || {};
    if (!entradaExistente.gerenciado) estoque[pid] = { ...entradaExistente, quantidade: qtdSet };
    // Remove versão com id string se existia diferente (evita duplicação)
    if (estoque[String(pid)] && String(pid) !== String(pid)) delete estoque[String(pid)];

    await _salvar('produtos', produtos);
    await _salvar('estoque', estoque);
    document.getElementById('modal-editar-produto')?.remove();
    atualizarListaProdutos();
    atualizarSelects();
    // Se a aba Operações → Lojas está visível, re-renderiza pra refletir mudanças
    if (typeof _opRenderLojas === 'function' && document.getElementById('op-lojas-tab')?.style.display !== 'none') {
        _opRenderLojas();
    }
}
// Bulk: atualizar barra de seleção (contador + visibilidade)
function bulkAtualizarBarra() {
    var checks = document.querySelectorAll('.prod-bulk-check:checked');
    var bar = document.getElementById('prod-bulk-bar');
    var count = document.getElementById('prod-bulk-count');
    if (!bar || !count) return;
    count.textContent = checks.length;
    bar.style.display = checks.length > 0 ? 'flex' : 'none';
}
// Bulk: selecionar todos os produtos visíveis
function bulkSelecionarTodos() {
    document.querySelectorAll('.prod-bulk-check').forEach(function(cb){ cb.checked = true; });
    bulkAtualizarBarra();
}
// Bulk: limpar seleção
function bulkLimparSelecao() {
    document.querySelectorAll('.prod-bulk-check').forEach(function(cb){ cb.checked = false; });
    bulkAtualizarBarra();
}
function fecharModalEdicao() {
    document.getElementById('editModal').classList.remove('show');
}
