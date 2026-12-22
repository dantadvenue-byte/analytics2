// Ações dentro de um caixa

// ── Editar Caixa ──────────────────────────────────
function abrirEditarConta(contaId) {
    var contas = _ler('fin-contas') || [];
    var c = contas.find(function(x){ return String(x.id) === String(contaId); });
    var isFantasma = false;

    // Se a conta não existe (fantasma criada a partir de caixas órfãos),
    // cria um objeto vazio pra usuário poder cadastrar de verdade
    if (!c) {
        isFantasma = true;
        c = {
            id: contaId,
            nome: '',
            tipo: 'corrente',
            fotoUrl: '',
            criadoEm: _hojeLocal()
        };
    }

    var titulo = isFantasma ? '✨ Cadastrar Conta' : '✏️ Editar Conta — ' + (c.nome || '');
    var aviso = isFantasma
        ? '<div style="background:rgba(139,92,246,0.08);border:1px solid rgba(139,92,246,0.30);border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:11px;color:#a78bfa;">Essa conta ainda não estava cadastrada no sistema (só existia via caixas). Dê um nome e ela será criada pra você.</div>'
        : '';

    _modalBase('modal-editar-conta', titulo,
        aviso +
        '<div class="form-group"><label>Nome da conta *</label>' +
        '<input type="text" id="ect-nome" value="' + (c.nome||'') + '" placeholder="Ex: Sicred, Bradesco, Nubank..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Tipo</label>' +
        '<select id="ect-tipo" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<option value="corrente"' + (c.tipo==='corrente'?' selected':'') + '>Conta Corrente</option>' +
        '<option value="poupanca"' + (c.tipo==='poupanca'?' selected':'') + '>Poupança</option>' +
        '<option value="digital"' + (c.tipo==='digital'?' selected':'') + '>Conta Digital</option>' +
        '<option value="caixa"' + (c.tipo==='caixa'?' selected':'') + '>Caixa Físico</option>' +
        '</select></div>' +
        '<div class="form-group"><label>🖼️ Foto / Logo (URL da imagem)</label>' +
        '<input type="text" id="ect-foto" value="' + (c.fotoUrl||'') + '" placeholder="https://..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<div style="font-size:10px;color:var(--text-dim);margin-top:4px;">Cole a URL de qualquer imagem da internet (logo do banco, foto, etc.)</div></div>' +
        (c.fotoUrl ? '<div style="text-align:center;margin-top:6px;"><img src="' + c.fotoUrl + '" style="width:60px;height:60px;border-radius:10px;object-fit:cover;border:2px solid var(--border);" ></div>' : ''),
        '<button onclick="salvarEdicaoConta(' + contaId + ',' + isFantasma + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar</button>' +
        '<button onclick="document.getElementById(\x27modal-editar-conta\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarEdicaoConta(contaId, isFantasma) {
    var nome  = document.getElementById('ect-nome')?.value.trim();
    var tipo  = document.getElementById('ect-tipo')?.value || 'corrente';
    var foto  = document.getElementById('ect-foto')?.value.trim() || '';
    if (!nome) { alert('Informe o nome da conta'); return; }

    console.log('[SalvarConta] Iniciando. contaId=', contaId, 'tipo=', typeof contaId, 'isFantasma=', isFantasma);

    var contas = _ler('fin-contas') || [];
    console.log('[SalvarConta] Contas antes:', contas.length, contas.map(function(c){return {id:c.id, nome:c.nome};}));

    // Normalizar contaId — sempre converter pra número se for numérico (BIGINT do Supabase)
    var idNumerico = /^\d+$/.test(String(contaId)) ? Number(contaId) : contaId;
    var idx = contas.findIndex(function(c){ return String(c.id) === String(idNumerico); });
    if (idx >= 0) {
        Object.assign(contas[idx], { nome: nome, tipo: tipo, fotoUrl: foto });
        console.log('[SalvarConta] Atualizou conta existente idx=', idx);
    } else {
        contas.push({
            id: idNumerico,
            nome: nome,
            tipo: tipo,
            fotoUrl: foto,
            criadoEm: _hojeLocal()
        });
        console.log('[SalvarConta] Criou conta nova com id=', idNumerico);
    }
    console.log('[SalvarConta] Contas depois:', contas.length, contas.map(function(c){return {id:c.id, nome:c.nome};}));
    try {
        // Usar _salvar completo (inclui remoção segura de removidos)
        // Mas ANTES: fazer UPSERT direto da conta específica pra garantir persistência
        if (typeof _salvarUm === 'function') {
            var contaSalvar = idx >= 0 ? contas[idx] : contas[contas.length - 1];
            await _salvarUm('fin-contas', contaSalvar);
            console.log('[SalvarConta] ✅ UPSERT direto da conta:', contaSalvar);
        }
        // Salvar array completo também (mantém cache local sincronizado)
        await _salvar('fin-contas', contas);
        console.log('[SalvarConta] ✅ Salvo com sucesso');
        document.getElementById('modal-editar-conta')?.remove();
        if (typeof renderContasList === 'function') renderContasList();
        if (typeof atualizarSelectsFinanceiro === 'function') atualizarSelectsFinanceiro();
    } catch(err) {
        console.error('[SalvarConta] ❌ Erro:', err);
        alert('Erro ao salvar: ' + err.message);
    }
}
function abrirEditarCaixa(caixaId) {
    const caixas  = _ler('fin-caixas') || [];
    const contas  = _ler('fin-contas') || [];
    const lojas   = _ler('lojas')      || [];
    const cx      = caixas.find(c => c.id === caixaId);
    if (!cx) return;

    _modalBase('modal-editar-caixa', '✏️ Editar Caixa — ' + cx.nome, `
                <div class="form-grid">
                    <div class="form-group"><label>Nome *</label>
                        <input type="text" id="ec-nome" value="${cx.nome}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Conta vinculada</label>
                        <select id="ec-conta" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                            ${contas.filter(c=>c.tipo!=='_pessoal').map(c=>`<option value="${c.id}" ${c.id==cx.contaId?'selected':''}>${c.nome}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group"><label>Loja vinculada</label>
                        <select id="ec-loja" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                            <option value="">— Sem loja —</option>
                            ${lojas.map(l=>`<option value="${l.id}" ${l.id==cx.lojaId?'selected':''}>${l.nome}</option>`).join('')}
                        </select>
                    </div>
                    <div class="form-group"><label>Saldo inicial (R$)</label>
                        <input type="number" id="ec-saldo" value="${cx.saldoInicial||0}" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Saldo mínimo alerta (R$)</label>
                        <input type="number" id="ec-minimo" value="${cx.saldoMinimo||0}" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Titularidade</label>
                        <select id="ec-titular" onchange="document.getElementById('ec-socio-pct-group').style.display=this.value==='compartilhado'?'block':'none'" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                            <option value="solo" ${(cx.titular||'solo')==='solo'?'selected':''}>👤 100% meu</option>
                            <option value="socio_lucro" ${cx.titular==='socio_lucro'?'selected':''}>📊 Sócio só no lucro</option>
                            <option value="compartilhado" ${cx.titular==='compartilhado'?'selected':''}>🤝 Compartilhado (% do saldo)</option>
                        </select>
                    </div>
                </div>
                <div id="ec-socio-pct-group" style="display:${cx.titular==='compartilhado'?'block':'none'};margin-top:8px;">
                    <label style="font-size:12px;font-weight:600;color:var(--text-muted);">Minha % do caixa</label>
                    <input type="number" id="ec-meu-pct" value="${cx.meuPct||50}" min="1" max="99" step="1" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;margin-top:4px;">
                </div>`,
        `<div class="form-group" style="margin-top:8px;"><label>🖼️ Foto / Logo (URL da imagem)</label>
                    <input type="text" id="ec-foto" value="${cx.fotoUrl||''}" placeholder="https://..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    <div style="font-size:10px;color:var(--text-dim);margin-top:4px;">Cole a URL de qualquer imagem</div>
                    ${cx.fotoUrl ? `<div style="margin-top:6px;"><img src="${cx.fotoUrl}" style="width:50px;height:50px;border-radius:8px;object-fit:cover;border:2px solid var(--border);" ></div>` : ''}
                </div>
                <div class="form-group" style="margin-top:8px;"><label>🎯 Meta de faturamento mensal (R$)</label>
                    <input type="number" id="ec-meta" value="${cx.metaMensal||''}" placeholder="Ex: 10000" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                <div style="display:flex;gap:8px;margin-top:16px;">
                    <button onclick="salvarEdicaoCaixa(${caixaId})" class="btn-success" style="flex:1;padding:12px;font-size:14px;font-weight:700;">💾 Salvar</button>
                    <button onclick="document.getElementById('modal-editar-caixa').remove()" class="btn-secondary" style="padding:12px 16px;">Cancelar</button>
                </div>`,
        ``
    );
}
async function salvarEdicaoCaixa(caixaId) {
    const caixas = [...(_ler('fin-caixas') || [])];
    const idx    = caixas.findIndex(c => c.id === caixaId);
    if (idx === -1) return;
    const titular = document.getElementById('ec-titular')?.value || 'solo';
    caixas[idx] = {
        ...caixas[idx],
        nome:        document.getElementById('ec-nome')?.value.trim()            || caixas[idx].nome,
        contaId:     document.getElementById('ec-conta')?.value                  || caixas[idx].contaId,
        lojaId:      document.getElementById('ec-loja')?.value                   || null,
        saldoInicial:parseFloat(document.getElementById('ec-saldo')?.value)      || 0,
        saldoMinimo: parseFloat(document.getElementById('ec-minimo')?.value)     || 0,
        titular,
        meuPct:      titular === 'compartilhado' ? (parseFloat(document.getElementById('ec-meu-pct')?.value)||50) : 100,
        fotoUrl:     document.getElementById('ec-foto')?.value.trim() || caixas[idx].fotoUrl || '',
        metaMensal:  parseFloat(document.getElementById('ec-meta')?.value) || 0,
    };
    await _salvar('fin-caixas', caixas);
    document.getElementById('modal-editar-caixa')?.remove();
    renderContasList();
    atualizarSelectsFinanceiro();
}
// ── Movimentação Rápida ───────────────────────────
function abrirMovRapida(caixaId, tipo) {
    const caixas = _ler('fin-caixas') || [];
    const cx     = caixas.find(c => c.id === caixaId);
    if (!cx) return;
    const s      = calcularSaldoCaixa(caixaId);
    const icoTipo= tipo === 'entrada' ? '➕' : '➖';
    const corTipo= tipo === 'entrada' ? 'var(--green)' : 'var(--red)';

    const campoDeducao = tipo === 'saida' ? `
                <div class="form-group" style="margin-bottom:12px;"><label>Deduzir de *</label>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        <label style="cursor:pointer;background:var(--bg-surface);border:2px solid rgba(59,130,246,0.4);border-radius:8px;padding:10px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;">
                            <input type="radio" name="mr-deducao" id="mr-ded-fat" value="faturamento" checked style="accent-color:var(--blue);">
                            <div><div style="color:var(--blue);">💵 Faturamento</div><div style="font-size:10px;color:var(--text-dim);">R$ ${s.faturamento.toFixed(0)} disponível</div></div>
                        </label>
                        <label style="cursor:pointer;background:var(--bg-surface);border:2px solid rgba(16,185,129,0.4);border-radius:8px;padding:10px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;">
                            <input type="radio" name="mr-deducao" id="mr-ded-luc" value="lucro" style="accent-color:var(--green);">
                            <div><div style="color:var(--green);">📈 Lucro</div><div style="font-size:10px;color:var(--text-dim);">R$ ${s.lucroTotal.toFixed(0)} disponível</div></div>
                        </label>
                    </div>
                </div>` : '';

    _modalBase('modal-mov-rapida', icoTipo + ' ' + (tipo === 'entrada' ? 'Entrada' : 'Saída') + ' Rápida — ' + cx.nome, `
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;text-align:center;">
                    <div style="background:var(--bg-hover);border-radius:8px;padding:10px;">
                        <div style="font-size:10px;color:var(--text-muted);">Faturamento</div>
                        <div style="font-size:18px;font-weight:800;color:var(--blue);">R$ ${s.faturamento.toFixed(0)}</div>
                    </div>
                    <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;">
                        <div style="font-size:10px;color:var(--green);">Lucro</div>
                        <div style="font-size:18px;font-weight:800;color:var(--green);">R$ ${s.lucroTotal.toFixed(0)}</div>
                    </div>
                </div>
                ${campoDeducao}
                ${tipo === 'saida' ? `
                <div class="form-group" style="margin-bottom:12px;"><label>Natureza *</label>
                    <select id="mr-natureza" onchange="_mrAtualizarSubcats()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                        <option value="">— selecione —</option>
                        <option value="operacional">Operacional</option>
                        <option value="estoque">Estoque</option>
                        <option value="socios">Sócios</option>
                        <option value="transferencia">Transferência</option>
                        <option value="ajuste">Ajuste</option>
                    </select>
                </div>
                <div class="form-group" id="mr-subcat-wrap" style="margin-bottom:12px;display:none;"><label>Subcategoria *</label>
                    <select id="mr-subcat" onchange="_mrToggleCustom()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></select>
                </div>
                <div class="form-group" id="mr-subcat-custom-wrap" style="margin-bottom:12px;display:none;"><label>Nome da subcategoria personalizada *</label>
                    <input type="text" id="mr-subcat-custom" placeholder="Ex: Manutenção da loja" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                </div>` : ''}
                <div class="form-group" style="margin-bottom:12px;"><label>Valor (R$) *</label>
                    <input type="number" id="mr-valor" placeholder="0,00" step="0.01" min="0.01" autofocus style="width:100%;background:var(--bg-surface);border:1px solid ${corTipo}40;color:var(--text-main);padding:12px;border-radius:8px;font-family:inherit;font-size:16px;text-align:center;">
                </div>
                <div class="form-group"><label>Descrição</label>
                    <input type="text" id="mr-desc" placeholder="${tipo==='entrada'?'Ex: Venda, Aporte...':'Ex: Fornecedor, Despesa...'}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                </div>
                <div class="form-group"><label>Data</label>
                    <input type="date" id="mr-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                </div>`,
        '<button onclick="confirmarMovRapida(' + caixaId + ',\x27' + tipo + '\x27)" class="btn-' + (tipo==='entrada'?'success':'danger') + '" style="flex:1;padding:10px;">' + icoTipo + ' Registrar ' + (tipo==='entrada'?'Entrada':'Saída') + '</button>' +
        '<button onclick="document.getElementById(\x27modal-mov-rapida\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
    setTimeout(function() { document.getElementById('mr-valor')?.focus(); var d=document.getElementById('mr-data'); if(d) d.value=_hojeLocal(); }, 100);
}
// Handler do dropdown Natureza/Subcategoria no modal "Saída Rápida"
// Reusa _NAT_SUBCATS, _finSlug, _finLerSubcatsCustom (já definidos na Fase 1 UI)
function _mrAtualizarSubcats() {
    var elNat = document.getElementById('mr-natureza');
    var wrapSub = document.getElementById('mr-subcat-wrap');
    var wrapCustom = document.getElementById('mr-subcat-custom-wrap');
    if (!elNat || !wrapSub) return;
    var nat = elNat.value;
    var sel = document.getElementById('mr-subcat');

    if (!nat || !_NAT_SUBCATS[nat]) {
        wrapSub.style.display = 'none';
        if (wrapCustom) wrapCustom.style.display = 'none';
        return;
    }

    var custom = (typeof _finLerSubcatsCustom === 'function' ? _finLerSubcatsCustom() : {})[nat] || [];
    var todas = _NAT_SUBCATS[nat].concat(custom);
    if (sel) {
        sel.innerHTML = '<option value="">— selecione —</option>' +
            todas.map(function(nome){ return '<option value="' + nome.replace(/"/g,'&quot;') + '">' + nome + '</option>'; }).join('') +
            '<option value="__custom__">+ Personalizada</option>';
    }
    wrapSub.style.display = '';
    if (wrapCustom) wrapCustom.style.display = 'none';
}
// Só mostra/esconde o campo Personalizada — NÃO reconstrói o <select> de subcategoria
function _mrToggleCustom() {
    var sel = document.getElementById('mr-subcat');
    var wrapCustom = document.getElementById('mr-subcat-custom-wrap');
    if (!sel || !wrapCustom) return;
    wrapCustom.style.display = (sel.value === '__custom__') ? '' : 'none';
}
async function confirmarMovRapida(caixaId, tipo) {
    const val  = parseFloat(document.getElementById('mr-valor')?.value);
    const desc = document.getElementById('mr-desc')?.value.trim() || (tipo==='entrada'?'Entrada rápida':'Saída rápida');
    if (!val || val <= 0) { alert('Informe um valor válido'); return; }
    const dataRapida = document.getElementById('mr-data')?.value || _hojeLocal();

    // Para saídas: verificar de onde deduzir + Natureza/Subcategoria
    var categoria = tipo === 'entrada' ? 'entrada_rapida' : 'saida_rapida';
    var deducao   = 'faturamento'; // padrão
    var tipoSaida = null;
    var natureza = null, subcategoriaLabel = null, subcategoriaSlug = null, subcategoriaCustom = null;
    if (tipo === 'saida') {
        var elLuc = document.getElementById('mr-ded-luc');
        if (elLuc && elLuc.checked) {
            deducao   = 'lucro';
            categoria = 'saida_lucro';
        } else {
            categoria = 'saida_faturamento';
        }

        // ─── Nova classificação (Fase 1 UI) ───
        natureza = document.getElementById('mr-natureza')?.value || '';
        var subValor = document.getElementById('mr-subcat')?.value || '';
        var subCustomInput = document.getElementById('mr-subcat-custom')?.value?.trim() || '';
        if (!natureza) { alert('Selecione a natureza'); return; }
        if (!subValor) { alert('Selecione a subcategoria'); return; }
        if (subValor === '__custom__') {
            if (!subCustomInput) { alert('Informe o nome da subcategoria personalizada'); return; }
            subValor = subCustomInput;
            subcategoriaCustom = subCustomInput;
            if (typeof _finSalvarSubcatCustom === 'function') {
                try { await _finSalvarSubcatCustom(natureza, subCustomInput); } catch(_){}
            }
        }
        subcategoriaLabel = subValor;
        subcategoriaSlug  = (typeof _finSlug === 'function') ? _finSlug(subValor) : String(subValor).toLowerCase();

        // tipoSaida legado — coerente com natureza
        tipoSaida = (natureza === 'estoque') ? 'investimento' : 'custo';
        // categoria legada — mapeamento pra manter compat com telas/cálculos antigos
        if (typeof _finDerivarCategoriaLegada === 'function') {
            categoria = _finDerivarCategoriaLegada(natureza, subcategoriaLabel);
        }
    }

    const movs = [...(_ler('fin-movs') || [])];
    var novoMov = { id: Date.now(), tipo, caixaId, valor: val, categoria, deducao, data: dataRapida, descricao: desc, criadoEm: new Date().toISOString() };
    if (tipoSaida) novoMov.tipoSaida = tipoSaida;
    if (natureza) {
        novoMov.natureza = natureza;
        novoMov.subcategoria = subcategoriaSlug;
        novoMov.subcategoriaLabel = subcategoriaLabel;
        novoMov.subcategoriaCustom = subcategoriaCustom;
        novoMov.classificacaoManual = true;
    }
    movs.push(novoMov);
    await _salvar('fin-movs', movs);
    document.getElementById('modal-mov-rapida')?.remove();
    renderContasList();
    renderFinVisaoGeral();
}
// ── Empréstimo entre caixas ───────────────────────
function abrirEmprestimoCaixa(caixaOrigemId) {
    const caixas  = _ler('fin-caixas') || [];
    const origem  = caixas.find(c => c.id === caixaOrigemId);
    if (!origem) return;
    const s       = calcularSaldoCaixa(caixaOrigemId);
    const outros  = caixas.filter(c => c.id !== caixaOrigemId && c.tipo !== '_reserva');

    _modalBase('modal-emprestimo', `🔄 Empréstimo — ${origem.nome}`, `
                <div style="text-align:center;margin-bottom:16px;">
                    <div style="font-size:12px;color:var(--text-muted);">Saldo disponível em ${origem.nome}</div>
                    <div style="font-size:22px;font-weight:800;color:var(--blue);">R$ ${s.saldoDisponivel.toFixed(2)}</div>
                </div>
                <div class="form-group" style="margin-bottom:12px;"><label>Caixa que vai receber *</label>
                    <select id="emp-destino" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="">— Selecione —</option>
                        ${outros.map(c=>`<option value="${c.id}">${c.nome}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group" style="margin-bottom:12px;"><label>Valor do empréstimo (R$) *</label>
                    <input type="number" id="emp-valor" placeholder="0,00" step="0.01" max="${s.saldoDisponivel}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                </div>
                <div class="form-group"><label>Observação</label>
                    <input type="text" id="emp-obs" placeholder="Ex: Capital de giro temporário" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                </div>
                <div style="background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);border-radius:8px;padding:10px;font-size:12px;color:var(--blue);">
                    ℹ️ O caixa de destino ficará com uma dívida registrada para ${origem.nome}. Você poderá quitar parcial ou totalmente depois.
                </div>`,
        `<button onclick="confirmarEmprestimoCaixa(${caixaOrigemId})" class="btn-primary" style="flex:1;padding:10px;">🔄 Registrar Empréstimo</button>
                 <button onclick="document.getElementById('modal-emprestimo').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>`
    );
}
async function confirmarEmprestimoCaixa(origemId) {
    const destinoId = document.getElementById('emp-destino')?.value;
    const val       = parseFloat(document.getElementById('emp-valor')?.value);
    const obs       = document.getElementById('emp-obs')?.value.trim() || 'Empréstimo entre caixas';
    if (!destinoId || !val || val <= 0) { alert('Selecione o destino e informe o valor'); return; }
    const caixas  = _ler('fin-caixas') || [];
    const origem  = caixas.find(c => c.id === origemId);
    const destino = caixas.find(c => c.id == destinoId);
    if (!origem || !destino) return;
    const data    = _hojeLocal();
    const ts      = new Date().toISOString();

    // Registrar movimentações
    const movs = [...(_ler('fin-movs') || [])];
    movs.push({ id: Date.now(),   tipo:'saida',   caixaId: origemId,           valor: val, categoria:'emprestimo_saida',   data, descricao:`Empréstimo para ${destino.nome} — ${obs}`, criadoEm: ts });
    movs.push({ id: Date.now()+1, tipo:'entrada', caixaId: parseInt(destinoId), valor: val, categoria:'emprestimo_entrada', data, descricao:`Empréstimo de ${origem.nome} — ${obs}`,  criadoEm: ts });

    // Registrar dívida no destino
    const debitos = [...(_ler('fin-debitos-reserva') || [])];
    debitos.push({ id: Date.now()+2, caixaDevedorId: parseInt(destinoId), caixaCredorId: origemId, nomeDevedor: destino.nome, nomeCredor: origem.nome, valor: val, valorPago: 0, data, obs, quitado: false, criadoEm: ts });

    await Promise.all([
        _salvar('fin-movs', movs),
        _salvar('fin-debitos-reserva', debitos),
    ]);
    document.getElementById('modal-emprestimo')?.remove();
    renderContasList();
}
// ── Painel completo do Caixa ──────────────────────
function abrirPainelCaixa(caixaId) {
    const caixas    = _ler('fin-caixas')          || [];
    const obrig     = _ler('fin-obrigacoes')      || [];
    const contasMes = _ler('contas-mes')          || [];
    const debitos   = _ler('fin-debitos-reserva') || [];
    const vendas    = _ler('vendas')              || [];
    const produtos  = _ler('produtos')            || [];
    const cx        = caixas.find(c => c.id === caixaId);
    if (!cx) return;
    const s       = calcularSaldoCaixa(caixaId);
    const hoje    = new Date(); hoje.setHours(0,0,0,0);
    const mesAtual= new Date().toISOString().slice(0,7);
    const lojas   = _ler('lojas') || [];
    const loja    = lojas.find(l => l.id == cx.lojaId);

    // Dados financeiros
    const lucroTotal    = s.lucroTotal;
    // Calcular lucro bruto total e minha parte por produto
    const vendasCaixaPainel = (_ler('vendas')||[]).filter(function(v){ return v.caixaId==caixaId; });
    const produtosPainel    = _ler('produtos')||[];
    let lucroBrutoTotal = 0;
    vendasCaixaPainel.forEach(function(v){
        var p = produtosPainel.find(function(x){ return String(x.id)===String(v.produtoId); });
        var meuLucPct = p ? (parseFloat(p.meuLucroPct??100)/100) : 1;
        if (meuLucPct > 0 && meuLucPct < 1) {
            lucroBrutoTotal += (v.lucroTotal||0) / meuLucPct;
        } else {
            lucroBrutoTotal += (v.lucroTotal||0);
        }
    });
    const temSociedadeLucro = cx.titular === 'socio_lucro' || vendasCaixaPainel.some(function(v){
        var p = produtosPainel.find(function(x){ return String(x.id)===String(v.produtoId); });
        return p && p.sociedade === 'socio_lucro';
    });
    const proLabore     = s.saldoReservado;
    const proLaboreSac  = s.proLaboreSacado;
    const proLaboreDisp = Math.max(proLabore - proLaboreSac, 0);
    const lucroLivre    = Math.max(lucroTotal - proLabore, 0);
    const saidasLucro   = s.saidasDoLucro || 0;
    const lucroDisp     = Math.max(lucroLivre - saidasLucro, 0);

    // Obrigações
    const contasPagar   = obrig.filter(o => o.caixaId==caixaId && o.status!=='quitado' && o.tipo!=='receber');
    const contasReceber = obrig.filter(o => o.caixaId==caixaId && o.status!=='quitado' && o.tipo==='receber');
    const contasMesCx   = contasMes.filter(c => c.caixaId==caixaId && c.mes===mesAtual && !c.paga);
    const dividasDeve   = debitos.filter(d => d.caixaDevedorId==caixaId && !d.quitado);
    const dividasCredi  = debitos.filter(d => d.caixaCredorId==caixaId  && !d.quitado);
    const parcelasCaixa = (_ler('fin-parcelas')||[]).filter(p => p.caixaId==caixaId && p.mesParcela===mesAtual && !p.paga);

    // Empréstimos entre caixas aparecem em seção separada, não em "Contas a Pagar"
    const totalObrig = contasPagar.reduce((s,o)=>s+Math.max((o.valor||0)-(o.pago||0),0),0)
                     + contasMesCx.reduce((s,c)=>s+(c.valor||0),0)
                     + parcelasCaixa.reduce((s,p)=>s+(p.valor||0),0);
                     // dividasDeve (empréstimos) removido de contas a pagar

    const saldo       = s.saldo;
    const sobra       = saldo - totalObrig;
    const corSobra    = sobra >= 0 ? 'var(--green)' : 'var(--red)';
    const corSaldo    = saldo >= 0 ? 'var(--green)' : 'var(--red)';

    // Vendas deste caixa
    const vendasCaixa = vendas.filter(v => {
        const p = produtos.find(x=>String(x.id)===String(v.produtoId));
        return p && cx.lojaId && (p.loja==cx.lojaId||p.lojaId==cx.lojaId);
    }).sort((a,b)=>b.id-a.id).slice(0,10);

    // Helper: seção expansível
    function secao(id, titulo, cor, conteudo, badge) {
        return '<div style="border:1px solid var(--border);border-radius:10px;margin-bottom:8px;overflow:hidden;">' +
            '<div onclick="togglePainelSec(\''+id+'\')" style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;cursor:pointer;background:var(--bg-hover);user-select:none;">' +
                '<span style="font-size:12px;font-weight:700;color:'+cor+';">'+titulo+'</span>' +
                '<div style="display:flex;align-items:center;gap:8px;">' +
                    (badge?'<span style="font-size:11px;font-weight:700;color:'+cor+';">'+badge+'</span>':'') +
                    '<span id="ic-'+id+'" style="color:var(--text-dim);font-size:14px;">▾</span>' +
                '</div>' +
            '</div>' +
            '<div id="'+id+'" style="display:none;padding:12px 14px;background:var(--bg-surface);">'+conteudo+'</div>' +
        '</div>';
    }

    // ── Seção financeiro ──
    const secFin = [
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">',
          '<div style="background:var(--bg-hover);border-radius:7px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);">📥 Faturamento</div><div style="font-size:16px;font-weight:800;color:var(--blue);">R$ '+s.faturamento.toFixed(0)+'</div></div>',
          '<div style="background:var(--bg-hover);border-radius:7px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);">📤 Saídas</div><div style="font-size:16px;font-weight:800;color:var(--red);">R$ '+s.saidas.toFixed(0)+'</div></div>',
        '</div>',
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px;">',
          '<div style="background:rgba(16,185,129,0.07);border:1px solid rgba(16,185,129,0.15);border-radius:7px;padding:8px;">' +
              '<div style="font-size:9px;color:var(--green);">📈 Lucro gerado</div>' +
              (temSociedadeLucro ?
                  '<div style="font-size:16px;font-weight:800;color:var(--green);">R$ '+lucroBrutoTotal.toFixed(0)+'</div>' +
                  '<div style="font-size:11px;color:#ffc107;font-weight:700;margin-top:2px;">💰 Minha parte: R$ '+lucroTotal.toFixed(0)+'</div>'
              :
                  '<div style="font-size:16px;font-weight:800;color:var(--green);">R$ '+lucroTotal.toFixed(0)+'</div>'
              ) +
              '<div style="font-size:9px;color:var(--text-dim);">disp. R$ '+lucroDisp.toFixed(0)+'</div>' +
          '</div>',
          '<div style="background:rgba(255,193,7,0.07);border:1px solid rgba(255,193,7,0.15);border-radius:7px;padding:8px;"><div style="font-size:9px;color:#ffc107;">💰 Pró-labore</div><div style="font-size:16px;font-weight:800;color:#ffc107;">R$ '+proLabore.toFixed(0)+'</div><div style="font-size:9px;color:var(--text-dim);">disp. R$ '+proLaboreDisp.toFixed(0)+(proLaboreSac>0?' · sacado R$ '+proLaboreSac.toFixed(0):'')+'</div></div>',
        '</div>',
        (cx.metaMensal>0?'<div style="background:var(--bg-hover);border-radius:7px;padding:8px;"><div style="display:flex;justify-content:space-between;font-size:10px;margin-bottom:4px;"><span style="color:var(--text-dim);">🎯 Meta mensal</span><span style="color:var(--green);font-weight:700;">'+Math.round((s.faturamento/cx.metaMensal)*100)+'%</span></div><div style="height:5px;background:var(--bg-surface);border-radius:3px;overflow:hidden;"><div style="height:100%;background:var(--green);width:'+Math.min((s.faturamento/cx.metaMensal)*100,100).toFixed(0)+'%;"></div></div></div>':'')
    ].join('');

    // ── Seção contas a pagar ──
    function diaStr(venc) {
        if (!venc) return '';
        const d = new Date(venc+'T00:00:00');
        const dias = Math.ceil((d-hoje)/86400000);
        if (dias<0) return '<span style="color:var(--red);font-size:10px;">'+Math.abs(dias)+'d atraso</span>';
        if (dias===0) return '<span style="color:#ffc107;font-size:10px;">Vence hoje</span>';
        return '<span style="color:var(--text-dim);font-size:10px;">'+dias+'d restantes</span>';
    }
    const todasContas = [
        ...contasPagar.map(o=>({nome:o.descricao||o.nome,val:Math.max((o.valor||0)-(o.pago||0),0),venc:o.vencimento,tipo:'pagar',id:o.id})),
        ...contasMesCx.map(c=>({nome:c.descricao||c.nome,val:c.valor||0,venc:c.vencimento,tipo:'mes',id:c.id})),
        ...parcelasCaixa.map(p=>{const ct=(_ler('fin-cartoes')||[]).find(c=>c.id===p.cartaoId);return{nome:p.descricao+(ct?' · '+ct.nome:''),val:p.valor||0,venc:null,tipo:'cartao',id:p.id};}),
    ].sort((a,b)=>(a.venc||'9999')>(b.venc||'9999')?1:-1);

    const secPagar = todasContas.length ? todasContas.map(c=>
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border);">' +
            '<div><div style="font-size:12px;font-weight:600;color:var(--text-main);">'+c.nome+'</div>'+diaStr(c.venc)+'</div>' +
            '<div style="text-align:right;"><div style="font-weight:800;color:var(--red);">R$ '+c.val.toFixed(0)+'</div></div>' +
        '</div>'
    ).join('') + '<div style="font-size:11px;font-weight:700;color:var(--red);text-align:right;padding-top:6px;">Total: R$ '+totalObrig.toFixed(0)+'</div>'
    : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:8px 0;">✅ Nenhuma conta pendente</div>';

    // ── Seção a receber ──
    const totalReceber = contasReceber.reduce((s,o)=>s+Math.max((o.valor||0)-(o.pago||0),0),0)
                       + dividasCredi.reduce((s,d)=>s+Math.max((d.valor||0)-(d.valorPago||0),0),0);
    const secReceber = [...contasReceber,...dividasCredi].length ? [...contasReceber,...dividasCredi].map(o=>
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border);">' +
            '<div><div style="font-size:12px;font-weight:600;color:var(--text-main);">'+(o.descricao||o.nome||o.nomeDevedor||'—')+'</div>'+(o.vencimento?diaStr(o.vencimento):'')+'</div>' +
            '<div style="font-weight:800;color:var(--green);">R$ '+Math.max((o.valor||0)-(o.pago||0)-(o.valorPago||0),0).toFixed(0)+'</div>' +
        '</div>'
    ).join('') + '<div style="font-size:11px;font-weight:700;color:var(--green);text-align:right;padding-top:6px;">Total: R$ '+totalReceber.toFixed(0)+'</div>'
    : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:8px 0;">Nenhuma conta a receber</div>';

    // ── Seção vendas ──
    const secVendas = vendasCaixa.length ? vendasCaixa.map(v=>
        '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border);font-size:12px;">' +
            '<div><div style="font-weight:600;color:var(--text-main);">'+(v.produtoNome||v.produto||'—')+(v.quantidade>1?' ×'+v.quantidade:'')+'</div><div style="font-size:10px;color:var(--text-dim);">'+v.data+'</div></div>' +
            '<div style="text-align:right;"><div style="font-weight:700;color:var(--blue);">R$ '+((v.precoFinal||0)*(v.quantidade||1)).toFixed(0)+'</div><div style="font-size:10px;color:var(--green);">lucro R$ '+(v.lucroTotal||0).toFixed(0)+'</div></div>' +
            '<button onclick="deletarVendaDoCaixa('+v.id+','+caixaId+')" style="background:none;border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:3px 7px;border-radius:5px;cursor:pointer;font-size:10px;margin-left:6px;">🗑️</button>' +
        '</div>'
    ).join('') : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:8px 0;">Nenhuma venda registrada</div>';

    // Empréstimos entre caixas
    var movsEmp = (_ler('fin-movs')||[]).filter(function(mv){ return mv.caixaId==caixaId && (mv.categoria==='emprestimo_entrada'||mv.categoria==='emprestimo_saida'||mv.categoria==='emprestimo'); });
    var totalEmpEntrada = movsEmp.filter(function(mv){ return mv.tipo==='entrada'; }).reduce(function(s,mv){ return s+(mv.valor||0); },0);
    var totalEmpSaida   = movsEmp.filter(function(mv){ return mv.tipo==='saida'; }).reduce(function(s,mv){ return s+(mv.valor||0); },0);
    var secEmp = movsEmp.length ?
        '<div style="margin-bottom:8px;padding:8px;background:rgba(59,130,246,0.06);border:1px solid rgba(59,130,246,0.15);border-radius:8px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span style="color:var(--blue);">📥 Recebido</span><span style="font-weight:700;color:var(--blue);">R$ '+totalEmpEntrada.toFixed(0)+'</span></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11px;"><span style="color:var(--red);">📤 Enviado</span><span style="font-weight:700;color:var(--red);">R$ '+totalEmpSaida.toFixed(0)+'</span></div>' +
        '</div>' +
        movsEmp.map(function(mv){
            var e = mv.tipo==='entrada';
            return '<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);font-size:11px;">' +
                '<span style="color:var(--text-muted);">'+(mv.descricao||'Empréstimo')+'<br><span style="font-size:9px;color:var(--text-dim);">'+(mv.data||'')+'</span></span>' +
                '<span style="font-weight:700;color:'+(e?'var(--blue)':'var(--red)')+';">'+(e?'+':'-')+'R$ '+(mv.valor||0).toFixed(0)+'</span>' +
            '</div>';
        }).join('')
    : '<div style="text-align:center;font-size:12px;color:var(--text-dim);padding:8px 0;">Nenhum empréstimo neste caixa</div>';

    // Movimentações deste caixa (todas, com scroll interno na seção)
    var movsCaixa = (_ler('fin-movs')||[]).filter(function(mv){ return mv.caixaId==caixaId; })
        .sort(function(a,b){ return (b.criadoEm||b.data||'').localeCompare(a.criadoEm||a.data||''); });
    var totalMovs = movsCaixa.length;
    var secMovs = movsCaixa.length
      ? '<div style="max-height:340px;overflow-y:auto;padding-right:6px;margin-right:-6px;">' +
          movsCaixa.map(function(mv) {
            var ent  = mv.tipo === 'entrada';
            var corM = ent ? 'var(--green)' : 'var(--red)';
            var sinM = ent ? '+' : '-';
            var dFmt = mv.data ? new Date(mv.data+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}) : '';
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--border);">' +
                '<div style="flex:1;min-width:0;">' +
                    '<div style="font-size:12px;font-weight:600;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + (mv.descricao||mv.categoria||'Movimentação') + '</div>' +
                    '<div style="font-size:10px;color:var(--text-dim);">' + dFmt + (mv.categoria?' · '+mv.categoria:'') + '</div>' +
                '</div>' +
                '<div style="font-size:13px;font-weight:800;color:'+corM+';flex-shrink:0;margin-left:10px;">' + sinM + 'R$ ' + (mv.valor||0).toFixed(0) + '</div>' +
            '</div>';
        }).join('') +
        '</div>' +
        (totalMovs > 8 ? '<div style="text-align:center;font-size:10px;color:var(--text-dim);padding:8px 0 0;border-top:1px solid var(--border);margin-top:4px;">↕ Role para ver as ' + totalMovs + ' movimentações</div>' : '')
    : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:8px 0;">Nenhuma movimentação registrada</div>';

    document.getElementById('modal-painel-caixa')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-painel-caixa';
    m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;';
    m.innerHTML = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:20px;width:100%;max-width:580px;margin:auto;">' +

        // Header limpo
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
            '<div>' +
                '<div style="font-size:16px;font-weight:800;color:var(--text-main);">💼 '+cx.nome+'</div>' +
                '<div style="font-size:11px;color:var(--text-dim);">'+(loja?loja.nome+' · ':'')+(cx.criadoEm?'desde '+cx.criadoEm:'')+'</div>' +
            '</div>' +
            '<button onclick="document.getElementById(\x27modal-painel-caixa\x27).remove()" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 10px;border-radius:8px;cursor:pointer;font-size:16px;">✕</button>' +
        '</div>' +

        // Saldo + sobra/falta em destaque
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px;">' +
            '<div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center;">' +
                '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;margin-bottom:3px;">💼 Saldo</div>' +
                '<div style="font-size:20px;font-weight:900;color:'+corSaldo+';font-family:JetBrains Mono,monospace;">R$ '+saldo.toFixed(0)+'</div>' +
            '</div>' +
            '<div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:10px;padding:12px;text-align:center;">' +
                '<div style="font-size:9px;color:var(--red);text-transform:uppercase;margin-bottom:3px;">⚠️ A pagar</div>' +
                '<div style="font-size:20px;font-weight:900;color:var(--red);font-family:JetBrains Mono,monospace;">R$ '+totalObrig.toFixed(0)+'</div>' +
            '</div>' +
            '<div style="background:'+corSobra+'18;border:1px solid '+corSobra+'40;border-radius:10px;padding:12px;text-align:center;">' +
                '<div style="font-size:9px;color:'+corSobra+';text-transform:uppercase;margin-bottom:3px;">'+(sobra>=0?'✅ Sobra':'❌ Falta')+'</div>' +
                '<div style="font-size:20px;font-weight:900;color:'+corSobra+';font-family:JetBrains Mono,monospace;">R$ '+Math.abs(sobra).toFixed(0)+'</div>' +
            '</div>' +
        '</div>' +

        // Botões de ação
        '<div style="display:flex;gap:6px;margin-bottom:14px;flex-wrap:wrap;">' +
            '<button onclick="abrirVendaRapidaCaixa('+caixaId+')" style="flex:1;min-width:100px;background:linear-gradient(135deg,rgba(16,185,129,0.15),rgba(59,130,246,0.1));border:1px solid rgba(16,185,129,0.4);color:var(--green);padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;">🛒 Venda</button>' +
            '<button onclick="abrirMovRapida('+caixaId+',\x27entrada\x27)" style="flex:1;min-width:80px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;">+R$</button>' +
            '<button onclick="abrirMovRapida('+caixaId+',\x27saida\x27)" style="flex:1;min-width:80px;background:rgba(255,77,77,0.1);border:1px solid rgba(255,77,77,0.3);color:var(--red);padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;">-R$</button>' +
            '<button onclick="abrirCadastroContaCaixa('+caixaId+',\x27pagar\x27)" style="flex:1;min-width:100px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;font-family:inherit;">+ Conta</button>' +
            '<button onclick="abrirCadastroContaCaixa('+caixaId+',\x27receber\x27)" style="flex:1;min-width:100px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;font-family:inherit;">+ Receber</button>' +
            '<button onclick="abrirAjusteManualCaixa('+caixaId+')" style="flex:1;min-width:100px;background:rgba(255,193,7,0.1);border:1px solid rgba(255,193,7,0.3);color:#ffc107;padding:8px;border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;font-family:inherit;">⚙️ Ajuste</button>' +
        '</div>' +

        // Seções expansíveis
        secao('pc-fin',    '📊 Financeiro detalhado',       'var(--blue)',        secFin,    'R$ '+saldo.toFixed(0)) +
        secao('pc-pagar',  '⚠️ Contas a Pagar',             'var(--red)',         secPagar,  totalObrig>0?'R$ '+totalObrig.toFixed(0):'✅') +
        secao('pc-receb',  '💰 A Receber',                  'var(--green)',       secReceber,totalReceber>0?'R$ '+totalReceber.toFixed(0):'—') +
        secao('pc-emp',    '🔄 Empréstimos entre Caixas',   'var(--blue)',        secEmp,    movsEmp.length>0?(totalEmpEntrada-totalEmpSaida>=0?'+':'')+( totalEmpEntrada-totalEmpSaida).toFixed(0):'—') +
        secao('pc-movs',   '📋 Entradas e Saídas',          'var(--text-muted)',  secMovs,   movsCaixa.filter(function(m){ return m.categoria!=='emprestimo_entrada'&&m.categoria!=='emprestimo_saida'; }).length+'x') +
        secao('pc-vendas', '🛒 Últimas Vendas',             'var(--purple-light)',secVendas, vendasCaixa.length>0?vendasCaixa.length+'x':'—') +

    '</div>';

    document.body.appendChild(m);
}
function abrirAjusteManualCaixa(caixaId) {
    var caixas = _ler('fin-caixas') || [];
    var cx     = caixas.find(function(c){ return c.id===caixaId; });
    if (!cx) return;
    var s = calcularSaldoCaixa(caixaId);

    _modalBase('modal-ajuste-caixa', '⚙️ Ajuste Manual — ' + cx.nome,
        '<div style="background:rgba(255,193,7,0.07);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:10px;margin-bottom:14px;font-size:11px;color:#ffc107;">⚠️ Use com cuidado. Ajustes manuais adicionam movimentações diretamente no caixa sem vincular a produtos ou vendas.</div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:14px;">' +
            '<div style="text-align:center;background:var(--bg-hover);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);">Saldo atual</div><div style="font-size:16px;font-weight:800;color:var(--blue);">R$ '+s.saldo.toFixed(0)+'</div></div>' +
            '<div style="text-align:center;background:var(--bg-hover);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);">Entradas</div><div style="font-size:16px;font-weight:800;color:var(--green);">R$ '+s.faturamento.toFixed(0)+'</div></div>' +
            '<div style="text-align:center;background:var(--bg-hover);border-radius:8px;padding:8px;"><div style="font-size:9px;color:var(--text-dim);">Saídas</div><div style="font-size:16px;font-weight:800;color:var(--red);">R$ '+s.saidas.toFixed(0)+'</div></div>' +
        '</div>' +

        '<div class="form-group"><label>Tipo de ajuste *</label>' +
        '<select id="aj-tipo" onchange="ajusteAtualizarPreview()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
            '<option value="ajuste_saldo">🎯 Definir saldo exato</option>' +
            '<option value="ajuste_entrada">📥 Definir total de entradas</option>' +
            '<option value="ajuste_saida">📤 Definir total de saídas</option>' +
            '<option value="entrada">➕ Adicionar entrada (movimentação)</option>' +
            '<option value="saida">➖ Adicionar saída (movimentação)</option>' +
        '</select></div>' +

        '<div class="form-group"><label>Valor (R$) *</label>' +
        '<input type="number" id="aj-valor" step="0.01" min="0" placeholder="0,00" oninput="ajusteAtualizarPreview()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:16px;font-weight:700;"></div>' +

        '<div class="form-group"><label>Descrição *</label>' +
        '<input type="text" id="aj-desc" placeholder="Ex: Ajuste de caixa, Correção de saldo..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div class="form-group"><label>Data</label>' +
        '<input type="date" id="aj-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div id="aj-preview" style="display:none;background:rgba(59,130,246,0.07);border:1px solid rgba(59,130,246,0.2);border-radius:8px;padding:10px;margin-top:8px;font-size:12px;color:var(--blue);text-align:center;"></div>',

        '<button onclick="confirmarAjusteManual('+caixaId+')" class="btn-primary" style="flex:1;padding:10px;">✅ Aplicar Ajuste</button>' +
        '<button onclick="document.getElementById(\x27modal-ajuste-caixa\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );

    // Setar data de hoje
    setTimeout(function(){
        var d = document.getElementById('aj-data');
        if (d) d.value = _hojeLocal();
    }, 50);

    // Guardar saldo atual para preview
    document.getElementById('modal-ajuste-caixa')._saldo = s.saldo;
    document.getElementById('modal-ajuste-caixa')._fat   = s.faturamento;
    document.getElementById('modal-ajuste-caixa')._sai   = s.saidas;
}
function ajusteAtualizarPreview() {
    var tipo  = document.getElementById('aj-tipo')?.value;
    var valor = parseFloat(document.getElementById('aj-valor')?.value) || 0;
    var prev  = document.getElementById('aj-preview');
    var m     = document.getElementById('modal-ajuste-caixa');
    var saldo = m?._saldo || 0;
    var fat   = m?._fat   || 0;
    var sai   = m?._sai   || 0;
    if (!prev || valor < 0) { if(prev) prev.style.display='none'; return; }
    var msg = '';
    if (tipo === 'ajuste_saldo')  msg = 'Saldo vai para <strong>R$ ' + valor.toFixed(2) + '</strong>';
    if (tipo === 'ajuste_entrada') msg = 'Entradas vão para <strong>R$ ' + valor.toFixed(2) + '</strong> (era R$ ' + fat.toFixed(2) + ')';
    if (tipo === 'ajuste_saida')   msg = 'Saídas vão para <strong>R$ ' + valor.toFixed(2) + '</strong> (era R$ ' + sai.toFixed(2) + ')';
    if (tipo === 'entrada') msg = 'Saldo vai para <strong>R$ ' + (saldo+valor).toFixed(2) + '</strong>';
    if (tipo === 'saida')   msg = 'Saldo vai para <strong>R$ ' + (saldo-valor).toFixed(2) + '</strong>';
    if (msg) { prev.style.display='block'; prev.innerHTML=msg; }
}
async function confirmarAjusteManual(caixaId) {
    var tipo  = document.getElementById('aj-tipo')?.value;
    var valor = parseFloat(document.getElementById('aj-valor')?.value) || 0;
    var desc  = document.getElementById('aj-desc')?.value.trim() || '';
    var data  = document.getElementById('aj-data')?.value || _hojeLocal();

    if (valor < 0) { alert('Preencha o valor'); return; }

    if (tipo === 'ajuste_saldo') {
        // Alterar saldoInicial diretamente — sem gerar movimentação
        // Saldo = saldoInicial + entradas - saídas
        // Novo saldoInicial = valor desejado - (entradas - saídas)
        var s = calcularSaldoCaixa(caixaId);
        var movSaldo = s.faturamento - s.saidas; // saldo das movimentações
        var novoSaldoInicial = valor - movSaldo;
        var caixas = _ler('fin-caixas') || [];
        var idx = caixas.findIndex(function(c){ return c.id===caixaId; });
        if (idx >= 0) {
            caixas[idx].saldoInicial = novoSaldoInicial;
            await _salvar('fin-caixas', caixas);
        }
    } else if (tipo === 'ajuste_entrada') {
        // Alterar total de entradas: aumentar saldoInicial pela diferença
        var s2 = calcularSaldoCaixa(caixaId);
        var diffEnt = valor - s2.faturamento;
        var caixas2 = _ler('fin-caixas') || [];
        var idx2 = caixas2.findIndex(function(c){ return c.id===caixaId; });
        if (idx2 >= 0) {
            caixas2[idx2].saldoInicial = (caixas2[idx2].saldoInicial||0) + diffEnt;
            await _salvar('fin-caixas', caixas2);
        }
    } else if (tipo === 'ajuste_saida') {
        // Alterar total de saídas: ajustar via saldoInicial
        var s3 = calcularSaldoCaixa(caixaId);
        var diffSai = valor - s3.saidas;
        var caixas3 = _ler('fin-caixas') || [];
        var idx3 = caixas3.findIndex(function(c){ return c.id===caixaId; });
        if (idx3 >= 0) {
            caixas3[idx3].saldoInicial = (caixas3[idx3].saldoInicial||0) - diffSai;
            await _salvar('fin-caixas', caixas3);
        }
    } else {
        // Entrada ou saída normal como movimentação
        if (valor <= 0 || !desc) { alert('Preencha valor e descrição'); return; }
        var movs = _ler('fin-movs') || [];
        movs.push({
            id: Date.now()+Math.floor(Math.random()*1000),
            tipo, caixaId, valor,
            categoria: 'ajuste_manual',
            data, descricao: desc,
            criadoEm: new Date().toISOString()
        });
        await _salvar('fin-movs', movs);
    }

    document.getElementById('modal-ajuste-caixa')?.remove();
    renderContasList();
    abrirPainelCaixa(caixaId);
}
function togglePainelSec(id) {
    var el = document.getElementById(id);
    var ic = document.getElementById('ic-'+id);
    if (!el) return;
    var aberto = el.style.display !== 'none';
    el.style.display = aberto ? 'none' : 'block';
    if (ic) ic.textContent = aberto ? '▾' : '▴';
}
async function deletarVendaDoCaixa(vendaId, caixaId) {
    if (!confirm('Excluir esta venda? O estoque será devolvido e as movimentações financeiras removidas.')) return;
    const vendas = _ler('vendas') || [];
    const venda  = vendas.find(function(v){ return v.id === vendaId; });

    // Remover venda
    await _salvar('vendas', vendas.filter(function(v){ return v.id !== vendaId; }));

    if (venda) {
        // Remover movimentações desta venda pelo movId ou por data+produto
        const movs = (_ler('fin-movs') || []).filter(function(m) {
            if (venda.movId && (m.id === venda.movId || m.id === venda.movId+1)) return false;
            if (!venda.movId && m.data === venda.data && m.categoria === 'venda' &&
                m.descricao && m.descricao.includes(venda.produtoNome || venda.produto)) return false;
            return true;
        });
        await _salvar('fin-movs', movs);

        // Devolver ao estoque
        const estoque = Object.assign({}, _ler('estoque') || {});
        const chaveEst = Object.keys(estoque).find(function(k){ return String(k) === String(venda.produtoId); });
        if (chaveEst) {
            estoque[chaveEst].quantidade = (estoque[chaveEst].quantidade || 0) + (venda.quantidade || 1);
            window._estHint = { cidade_id: venda.cidadeId || null, cor: venda.cor || null, motivo: 'estorno', obs: 'Venda desfeita' };
            await _salvar('estoque', estoque);
        }
    }

    renderContasList();
    atualizarListaVendas();
    atualizarEstoque();
    abrirPainelCaixa(caixaId);
}
async function quitarEmprestimoCaixa(debitoId) {
    const valStr = prompt('Quanto pagar agora (R$)?');
    if (!valStr) return;
    const val = parseFloat(valStr.replace(',','.'));
    if (!val || val <= 0) return;
    const debitos = [...(_ler('fin-debitos-reserva')||[])];
    const idx = debitos.findIndex(d => d.id === debitoId);
    if (idx === -1) return;
    const deb = debitos[idx];
    const movs = [...(_ler('fin-movs')||[])];
    const data = _hojeLocal();
    // Saída do devedor, entrada no credor
    movs.push({ id: Date.now(),   tipo:'saida',   caixaId: deb.caixaDevedorId, valor: val, categoria:'quitacao_emprestimo', data, descricao:`Quitação empréstimo para ${deb.nomeCredor}`, criadoEm: new Date().toISOString() });
    movs.push({ id: Date.now()+1, tipo:'entrada', caixaId: deb.caixaCredorId,  valor: val, categoria:'quitacao_emprestimo', data, descricao:`Recebimento de ${deb.nomeDevedor}`,           criadoEm: new Date().toISOString() });
    debitos[idx].valorPago = (debitos[idx].valorPago||0) + val;
    if (debitos[idx].valorPago >= debitos[idx].valor) debitos[idx].quitado = true;
    await Promise.all([_salvar('fin-movs', movs), _salvar('fin-debitos-reserva', debitos)]);
    document.getElementById('modal-painel-caixa')?.remove();
    renderContasList();
}
// ── Cadastrar Conta a Pagar/Receber no Caixa ─────
function abrirCadastroContaCaixa(caixaId, tipo) {
    const caixas = _ler('fin-caixas') || [];
    const lojas  = _ler('lojas') || [];
    const cx     = caixas.find(c => c.id === caixaId);
    if (!cx) return;
    const isTipo = tipo === 'pagar';
    const cor    = isTipo ? 'var(--red)' : 'var(--green)';
    const titulo = isTipo ? '➕ Nova Conta a Pagar' : '➕ Nova Conta a Receber';

    document.getElementById('modal-cadastro-conta-caixa')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-cadastro-conta-caixa';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                    <div style="font-size:15px;font-weight:800;color:${cor};">${titulo} — ${cx.nome}</div>
                    <button onclick="document.getElementById('modal-cadastro-conta-caixa').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>
                </div>
                <div class="form-grid">
                    <div class="form-group"><label>Descrição *</label>
                        <input type="text" id="ccc-desc" placeholder="${isTipo?'Ex: Fornecedor, Aluguel...':'Ex: Cliente, Comissão...'}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Valor (R$) *</label>
                        <input type="number" id="ccc-valor" placeholder="0,00" step="0.01" min="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Vencimento *</label>
                        <input type="date" id="ccc-venc" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Categoria</label>
                        <select id="ccc-cat" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                            ${isTipo ? `
                            <option value="fornecedor">🏭 Fornecedor</option>
                            <option value="aluguel">🏠 Aluguel</option>
                            <option value="energia">⚡ Energia/Internet</option>
                            <option value="trafego">📢 Tráfego Pago</option>
                            <option value="funcionario">👷 Funcionário</option>
                            <option value="imposto">🧾 Imposto/Taxa</option>
                            <option value="emprestimo">💳 Empréstimo</option>
                            <option value="outros">📝 Outros</option>` : `
                            <option value="cliente">👤 Cliente</option>
                            <option value="comissao">💰 Comissão</option>
                            <option value="servico">🔧 Serviço prestado</option>
                            <option value="outros">📝 Outros</option>`}
                        </select>
                    </div>
                    <div class="form-group"><label>Recorrência</label>
                        <select id="ccc-recorr" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                            <option value="unica">Única</option>
                            <option value="mensal">🔁 Mensal (fixa)</option>
                        </select>
                    </div>
                    <div class="form-group"><label>Nome do ${isTipo?'Credor':'Devedor'}</label>
                        <input type="text" id="ccc-nome" placeholder="${isTipo?'Ex: Fornecedor ABC':'Ex: João Silva'}" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>
                <div id="msg-ccc" style="margin-bottom:8px;"></div>
                <div style="display:flex;gap:8px;">
                    <button onclick="salvarContaCaixa(${caixaId},'${tipo}')" class="btn-${isTipo?'danger':'success'}" style="flex:1;padding:10px;">💾 Salvar</button>
                    <button onclick="document.getElementById('modal-cadastro-conta-caixa').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>
                </div>
            </div>`;
    document.body.appendChild(m);
    // Setar vencimento padrão para 30 dias
    const d = new Date(); d.setDate(d.getDate()+30);
    document.getElementById('ccc-venc').value = _hojeLocal(d);
}
async function salvarContaCaixa(caixaId, tipo) {
    const desc  = document.getElementById('ccc-desc')?.value.trim();
    const valor = parseFloat(document.getElementById('ccc-valor')?.value);
    const venc  = document.getElementById('ccc-venc')?.value;
    if (!desc || !valor || valor <= 0 || !venc) {
        const el = document.getElementById('msg-ccc');
        if (el) { el.innerHTML = '<div style="color:var(--red);font-size:12px;">Preencha descrição, valor e vencimento</div>'; }
        return;
    }
    const caixas = _ler('fin-caixas') || [];
    const cx     = caixas.find(c => c.id === caixaId);
    const obs    = [...(_ler('fin-obrigacoes') || [])];
    obs.push({
        id:          Date.now(),
        tipo:        tipo === 'pagar' ? 'pagar' : 'receber',
        pessoaTipo:  'juridica',
        nome:        document.getElementById('ccc-nome')?.value.trim() || '',
        descricao:   desc,
        categoria:   document.getElementById('ccc-cat')?.value || 'outros',
        valor,
        pago:        0,
        caixaId,
        lojaId:      cx?.lojaId || null,
        vencimento:  venc,
        recorrencia: document.getElementById('ccc-recorr')?.value || 'unica',
        status:      'pendente',
        criadoEm:    new Date().toLocaleDateString('pt-BR')
    });
    await _salvar('fin-obrigacoes', obs);
    document.getElementById('modal-cadastro-conta-caixa')?.remove();
    // Reabrir painel atualizado
    abrirPainelCaixa(caixaId);
}
// ═══════════════════════════════════════════════════
// VENDA RÁPIDA — Entrada no caixa + baixa no estoque
// ═══════════════════════════════════════════════════
function abrirVendaRapidaCaixa(caixaId) {
    const caixas  = _ler('fin-caixas') || [];
    const produtos = _ler('produtos')  || [];
    const estoque  = _ler('estoque')   || {};
    const cx       = caixas.find(c => c.id === caixaId);
    if (!cx) return;

    // Só produtos da loja do caixa com estoque > 0
    const prodsComEstoque = produtos.filter(p => {
        const k      = Object.keys(estoque).find(k => String(k) === String(p.id));
        const qtd    = k ? (estoque[k].quantidade || 0) : (p.quantidade || 0);
        const daLoja = !cx.lojaId || (_lojaIdDoProduto(p) === String(cx.lojaId));
        return qtd > 0 && daLoja;
    });

    document.getElementById('modal-venda-rapida-caixa')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-venda-rapida-caixa';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:520px;max-height:90vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                    <div>
                        <div style="font-size:15px;font-weight:800;color:var(--green);">🛒 Registrar Venda</div>
                        <div style="font-size:11px;color:var(--text-muted);">Entrada em ${cx.nome} + baixa no estoque</div>
                    </div>
                    <button onclick="document.getElementById('modal-venda-rapida-caixa').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>
                </div>

                <div class="form-group" style="margin-bottom:12px;"><label>Produto *</label>
                    <select id="vrc-produto" onchange="atualizarInfoVendaRapida(${caixaId})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="">— Selecione —</option>
                        ${!prodsComEstoque.length ? '<option disabled>Nenhum produto desta loja com estoque disponível</option>' : ''}
                        ${prodsComEstoque.map(p => {
                    const k   = Object.keys(estoque).find(k => String(k) === String(p.id));
                    const qtd = k ? (estoque[k].quantidade||0) : (p.quantidade||0);
                    const daLoja = p.loja == cx.lojaId || p.lojaId == cx.lojaId;
                    const _custosAddVrc = Object.values(p.custos||{}).reduce(function(s,v){return s+(parseFloat(v)||0);},0);
                    const _custoTotalVrc = (parseFloat(p.precoCusto||p.custoDireto)||0) + _custosAddVrc + (parseFloat(p.comissao)||0);
                    return '<option value="' + p.id + '" data-preco="' + (p.precoVenda||0) + '" data-custo="' + _custoTotalVrc.toFixed(2) + '" data-qtd="' + qtd + '">' + p.nome + ' (' + qtd + ' em estoque)</option>';
                }).join('')}
                    </select>
                </div>

                <div class="form-group" id="vrc-cor-box" style="margin-bottom:12px;display:none;"><label>Cor / variação *</label>
                    <select id="vrc-cor" onchange="atualizarInfoVendaRapida(${caixaId}, true)" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;"></select>
                </div>

                <!-- Info do produto selecionado -->
                <div id="vrc-info-produto" style="display:none;background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:12px;">
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
                        <div><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Preço de venda</div><div style="font-size:16px;font-weight:700;color:var(--green);" id="vrc-preco-display">—</div></div>
                        <div><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Estoque</div><div style="font-size:16px;font-weight:700;color:var(--blue);" id="vrc-qtd-display">—</div></div>
                        <div><div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;">Lucro/un</div><div style="font-size:16px;font-weight:700;color:var(--purple-light);" id="vrc-lucro-display">—</div></div>
                    </div>
                </div>

                <div class="form-grid">
                    <div class="form-group"><label>Quantidade *</label>
                        <input type="number" id="vrc-qtd" value="1" min="1" step="1" oninput="atualizarTotalVendaRapida()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Preço de venda (R$) *</label>
                        <input type="number" id="vrc-preco" step="0.01" placeholder="0,00" oninput="atualizarTotalVendaRapida()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Desconto (R$)</label>
                        <input type="number" id="vrc-desconto" value="0" step="0.01" min="0" oninput="atualizarTotalVendaRapida()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>💰 Comissão paga nesta venda (R$)</label>
                        <input type="number" id="vrc-comissao" value="0" step="0.01" min="0" oninput="atualizarTotalVendaRapida()" placeholder="0,00" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Data *</label>
                        <input type="date" id="vrc-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>

                <!-- Preview do total -->
                <div id="vrc-preview-total" style="display:none;background:var(--green-bg);border:1px solid rgba(16,185,129,0.3);border-radius:10px;padding:12px;margin-bottom:12px;display:none;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <div>
                            <div style="font-size:11px;color:var(--green);">Total da venda</div>
                            <div style="font-size:22px;font-weight:800;color:var(--green);" id="vrc-total">R$ 0,00</div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:11px;color:var(--text-muted);">Lucro estimado</div>
                            <div style="font-size:18px;font-weight:700;color:var(--purple-light);" id="vrc-lucro-total">R$ 0,00</div>
                        </div>
                    </div>
                </div>

                <div id="msg-vrc" style="margin-bottom:8px;"></div>
                <div style="display:flex;gap:8px;">
                    <button id="vrc-btn-confirmar" onclick="confirmarVendaRapidaCaixa(${caixaId})" class="btn-success" style="flex:1;padding:10px;font-size:14px;font-weight:700;">✅ Confirmar Venda</button>
                    <button onclick="document.getElementById('modal-venda-rapida-caixa').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>
                </div>
            </div>`;
    document.body.appendChild(m);
    // Setar data de hoje
    document.getElementById('vrc-data').value = _hojeLocal();
}
// cores com estoque de um produto: [{nome, qtd}]
function _vrcCoresComEstoque(prodId) {
    const estoque = _ler('estoque') || {};
    const k = Object.keys(estoque).find(k => String(k) === String(prodId));
    const cores = (k && estoque[k].cores) || {};
    return Object.keys(cores).map(n => ({ nome: n, qtd: parseInt(cores[n] && cores[n].quantidade) || 0 }))
        .filter(c => c.qtd > 0 && c.nome.trim().toLowerCase() !== 'sem cor');
}
function atualizarInfoVendaRapida(caixaId, soCor) {
    const sel     = document.getElementById('vrc-produto');
    const opt     = sel?.options[sel.selectedIndex];
    const elInfo  = document.getElementById('vrc-info-produto');
    const boxCor  = document.getElementById('vrc-cor-box'), selCor = document.getElementById('vrc-cor');
    if (!sel?.value || !opt) { if(elInfo) elInfo.style.display='none'; if (boxCor) boxCor.style.display='none'; return; }
    // 2026.12.06.01: produto com cores -> escolher a cor (a baixa sai da cor certa)
    const coresP = _vrcCoresComEstoque(sel.value);
    if (!soCor && boxCor && selCor) {
        if (coresP.length) {
            selCor.innerHTML = '<option value="">— Escolha a cor —</option>' + coresP.map(c => '<option value="' + String(c.nome).replace(/"/g, '&quot;') + '" data-qtd="' + c.qtd + '">' + c.nome + ' (' + c.qtd + ' em estoque)</option>').join('');
            boxCor.style.display = 'block';
        } else { selCor.innerHTML = ''; boxCor.style.display = 'none'; }
    }
    const preco  = parseFloat(opt.dataset.preco) || 0;
    const custo  = parseFloat(opt.dataset.custo) || 0;
    const optCor = selCor && selCor.value ? selCor.options[selCor.selectedIndex] : null;
    const qtdEst = optCor ? (optCor.dataset.qtd || 0) : (opt.dataset.qtd || 0);
    const lucro  = preco - custo;
    if (!soCor) document.getElementById('vrc-preco').value = preco.toFixed(2);
    document.getElementById('vrc-preco-display').textContent = 'R$ ' + preco.toFixed(2);
    document.getElementById('vrc-qtd-display').textContent   = qtdEst + ' un';
    document.getElementById('vrc-lucro-display').textContent = 'R$ ' + lucro.toFixed(2);
    if (elInfo) elInfo.style.display = 'block';
    atualizarTotalVendaRapida();
}
function atualizarTotalVendaRapida() {
    const qtd      = parseInt(document.getElementById('vrc-qtd')?.value)        || 0;
    const preco    = parseFloat(document.getElementById('vrc-preco')?.value)    || 0;
    const desc     = parseFloat(document.getElementById('vrc-desconto')?.value) || 0;
    const comissao = parseFloat(document.getElementById('vrc-comissao')?.value) || 0;
    const sel      = document.getElementById('vrc-produto');
    const opt      = sel?.options[sel?.selectedIndex];
    const custo    = parseFloat(opt?.dataset.custo) || 0;
    const bruto    = (preco - desc) * qtd;
    const total    = bruto - comissao; // valor real que entra no caixa
    const lucro    = (preco - desc - custo) * qtd - comissao;
    const elPrev   = document.getElementById('vrc-preview-total');
    const elTot    = document.getElementById('vrc-total');
    const elLuc    = document.getElementById('vrc-lucro-total');
    if (elPrev && bruto > 0) {
        elPrev.style.display = 'block';
        if (elTot) elTot.innerHTML = 'R$ ' + total.toFixed(2) + (comissao>0?' <span style="font-size:11px;color:var(--text-dim);">(-R$ '+comissao.toFixed(2)+' comissão)</span>':'');
        if (elLuc) elLuc.textContent = 'R$ ' + lucro.toFixed(2);
    }
}
async function confirmarVendaRapidaCaixa(caixaId) {
    const prodId  = document.getElementById('vrc-produto')?.value;
    const qtd     = parseInt(document.getElementById('vrc-qtd')?.value)       || 0;
    const preco   = parseFloat(document.getElementById('vrc-preco')?.value)   || 0;
    const desc    = parseFloat(document.getElementById('vrc-desconto')?.value)|| 0;
    const data    = document.getElementById('vrc-data')?.value;

    if (!prodId || qtd <= 0 || preco <= 0 || !data) {
        const el = document.getElementById('msg-vrc');
        if (el) el.innerHTML = '<div style="color:var(--red);font-size:12px;">Preencha produto, quantidade, preço e data</div>';
        return;
    }

    const produtos = _ler('produtos') || [];
    const prod     = produtos.find(p => p.id == prodId);
    if (!prod) return;
    const _msgVrc = t => { const el = document.getElementById('msg-vrc'); if (el) el.innerHTML = '<div style="color:var(--red);font-size:12px;">' + t + '</div>'; };

    // ── Baixa no estoque (2026.12.06.01: pela cor escolhida) ──
    const cor = document.getElementById('vrc-cor')?.value || '';
    if (_vrcCoresComEstoque(prod.id).length && !cor) { _msgVrc('Escolha a cor que foi vendida'); return; }
    const estoque = { ...(_ler('estoque') || {}) };
    const chave   = Object.keys(estoque).find(k => String(k) === String(prod.id)) || String(prod.id);
    estoque[chave] = estoque[chave] ? JSON.parse(JSON.stringify(estoque[chave])) : { quantidade: prod.quantidade || 0, historico: [] };
    if (!estoque[chave].historico) estoque[chave].historico = [];
    if (cor) {
        const qCor = parseInt(estoque[chave].cores?.[cor]?.quantidade) || 0;
        if (qtd > qCor) { _msgVrc('Estoque insuficiente na cor ' + cor + '. Disponível: ' + qCor); return; }
        estoque[chave].cores[cor].quantidade = qCor - qtd;
        estoque[chave].quantidade = Object.values(estoque[chave].cores).reduce((s, c) => s + (parseInt(c.quantidade) || 0), 0);
    } else {
        const qtdAtual = estoque[chave].quantidade || 0;
        if (qtd > qtdAtual) { _msgVrc('Estoque insuficiente. Disponível: ' + qtdAtual); return; }
        estoque[chave].quantidade = qtdAtual - qtd;
    }
    estoque[chave].historico.push({ data: new Date().toLocaleDateString('pt-BR'), tipo: 'saida', qtd, cor: cor || undefined, obs: 'Venda via caixa' });

    // ── Entrada no caixa ──
    const comissaoVenda = parseFloat(document.getElementById('vrc-comissao')?.value) || 0;
    const precoFinal = preco - desc;
    const custosAdicionaisVrc = Object.values(prod.custos || {}).reduce(function(s,v){ return s + (parseFloat(v)||0); }, 0);
    const custo         = (parseFloat(prod.precoCusto || prod.custoDireto) || 0) + custosAdicionaisVrc + (parseFloat(prod.comissao) || 0);
    const _meuLucPctVrc = parseFloat(prod.meuLucroPct ?? 100) / 100;
    const lucroUnit     = (precoFinal - custo - comissaoVenda/qtd) * _meuLucPctVrc;
    const lucroTotal    = lucroUnit * qtd;
    const total         = precoFinal * qtd - comissaoVenda; // valor real no caixa
    const movId         = Date.now() + Math.floor(Math.random()*1000);
    const movs          = [...(_ler('fin-movs') || [])];
    movs.push({ id: movId, tipo: 'entrada', caixaId, valor: total, categoria: 'venda', data, descricao: 'Venda: ' + prod.nome + (cor ? ' (' + cor + ')' : '') + ' × ' + qtd + (comissaoVenda>0?' (comissão R$ '+comissaoVenda.toFixed(2)+')':''), lucro: lucroTotal, criadoEm: new Date().toISOString() });
    // Registrar saída de comissão separada
    if (comissaoVenda > 0) {
        movs.push({ id: movId+1, tipo: 'saida', caixaId, valor: comissaoVenda, categoria: 'comissao', data, descricao: 'Comissão venda: ' + prod.nome, criadoEm: new Date().toISOString() });
    }

    // ── Registro de venda ──
    const vendas = [...(_ler('vendas') || [])];
    vendas.push({
        id:           Date.now() + 2,
        movId:        movId,
        data,
        produtoId:    String(prod.id),
        produto:      prod.nome,
        produtoNome:  prod.nome,
        quantidade:   qtd,
        cor:          cor || null,
        precoFinal,
        precoOriginal:preco,
        desconto:     desc,
        comissao:     comissaoVenda,
        custoUnitario:custo,
        lucroUnitario:lucroUnit,
        lucroTotal:   lucroTotal,
        caixaId,
        origem:       'caixa',
        criadoEm:     new Date().toISOString()
    });

    // 2026.12.06.01: PRIMEIRO o estoque; só se der certo entra no caixa e registra a venda (antes era tudo junto
    // e, se o estoque falhava, a venda entrava no caixa sem baixar). Botão travado contra clique duplo.
    const btn = document.getElementById('vrc-btn-confirmar');
    if (btn) { if (btn.disabled) return; btn.disabled = true; btn.textContent = 'Salvando…'; }
    try {
        window._estHint = { cor: cor || null, motivo: 'venda_analytics', obs: 'Venda via caixa' };
        await _salvar('estoque', estoque);
    } catch (e) {
        if (btn) { btn.disabled = false; btn.textContent = '✅ Confirmar Venda'; }
        _msgVrc('A venda NÃO foi registrada: ' + String((e && e.message) || e).replace(/^⚠️\s*/, ''));
        return;
    }
    try {
        await Promise.all([
            _salvar('fin-movs', movs),
            _salvar('vendas', vendas),
        ]);
        document.getElementById('modal-venda-rapida-caixa')?.remove();
        renderContasList();
        atualizarListaProdutos();
        atualizarEstoque();
        renderFinVisaoGeral();
        mostrarAlertaDB(`✅ Venda registrada! R$ ${total.toFixed(2)} entrou em ${(_ler('fin-caixas')||[]).find(c=>c.id===caixaId)?.nome||'caixa'}. Estoque de "${prod.nome}"${cor ? ' (' + cor + ')' : ''} atualizado.`);
    } catch(e) {
        // o estoque já baixou: avisar para não registrar de novo
        if (btn) { btn.textContent = 'Estoque já baixado'; }
        _msgVrc('O estoque já foi baixado, mas a entrada no caixa falhou. NÃO registre de novo: confira em Movimentações e, se faltar, lance a entrada manualmente.');
    }
}
