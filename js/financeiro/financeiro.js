// Navegação e início do Financeiro

function mudarSubFin(btn) {
    document.querySelectorAll('[data-fin-sub]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#financeiro .sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(btn.dataset.finSub).style.display = 'block';
    const sub = btn.dataset.finSub;
    if (sub === 'sub-fin-visao')      renderFinVisaoGeral();
    if (sub === 'sub-fin-contas')     { _iniciarSubTabsCC(); mudarSubCC(null, 'cc-contas'); }
    if (sub === 'sub-fin-obrigacoes') { renderPlanoMensal(); }
    if (sub === 'sub-fin-mov')        { atualizarSelectsFinanceiro(); renderHistoricoMovimentacoes(); }
    if (sub === 'sub-fin-dre')        { atualizarSelectsFinanceiro(); renderDRE(); }
    if (sub === 'sub-fin-compras')    { atualizarSelectsFinanceiro(); renderProximasCompras(); setTimeout(() => { if (document.getElementById('compra-itens-container')?.children.length === 0) adicionarItemCompra(); }, 50); }
    if (sub === 'sub-fin-roce')         renderROCE();
    if (sub === 'sub-fin-contas-mes')  iniciarContasMes();
    if (sub === 'sub-fin-analise')     mudarSubAnalise('visao');
    if (sub === 'sub-fin-cartoes')       iniciarCartoes();
    if (sub === 'sub-fin-emprestimos')   renderEmprestimos();
}
// Sub-tabs internas de Contas e Caixas: 🏦 Contas & Caixas | 💸 Movimentações
function _iniciarSubTabsCC() {
    var container = document.getElementById('sub-fin-contas');
    if (!container) return;
    // Injetar o seletor no topo (só uma vez)
    if (!document.getElementById('cc-tab-bar')) {
        var bar = document.createElement('div');
        bar.id = 'cc-tab-bar';
        bar.style.cssText = 'display:flex;gap:4px;margin-bottom:16px;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:6px;';
        bar.innerHTML =
            '<button class="sub-btn active" data-cc-tab="cc-contas" onclick="mudarSubCC(this)"><span style="width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,rgba(139,92,246,0.30),rgba(139,92,246,0.10));border:1px solid rgba(139,92,246,0.30);color:#a78bfa;display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-6px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg></span>Contas &amp; Caixas</button>' +
            '<button class="sub-btn" data-cc-tab="cc-mov" onclick="mudarSubCC(this)"><span style="width:24px;height:24px;border-radius:7px;background:linear-gradient(135deg,rgba(139,92,246,0.30),rgba(139,92,246,0.10));border:1px solid rgba(139,92,246,0.30);color:#a78bfa;display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-6px;"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></span>Movimentações</button>';
        container.insertBefore(bar, container.firstChild);
    }
}
function mudarSubCC(btn, forcarTab) {
    var alvo = forcarTab || (btn ? btn.dataset.ccTab : 'cc-contas');
    // Atualizar botões
    document.querySelectorAll('[data-cc-tab]').forEach(function(b){
        if (b.dataset.ccTab === alvo) b.classList.add('active');
        else b.classList.remove('active');
    });
    // Mostrar/esconder conteúdo
    var contasEl = document.getElementById('sub-fin-contas');
    var movEl = document.getElementById('sub-fin-mov');
    if (!contasEl || !movEl) return;

    // Esconder todos filhos originais de sub-fin-contas exceto a barra
    Array.from(contasEl.children).forEach(function(child){
        if (child.id === 'cc-tab-bar') return;
        if (child.id === 'sub-fin-mov-clone-wrapper') return;
        child.style.display = alvo === 'cc-contas' ? '' : 'none';
    });

    // Criar/mostrar wrapper de movimentações
    var movWrapper = document.getElementById('sub-fin-mov-clone-wrapper');
    if (!movWrapper) {
        movWrapper = document.createElement('div');
        movWrapper.id = 'sub-fin-mov-clone-wrapper';
        // Mover o conteúdo REAL de sub-fin-mov pra cá (mantém IDs internos)
        while (movEl.firstChild) movWrapper.appendChild(movEl.firstChild);
        contasEl.appendChild(movWrapper);
    }
    movWrapper.style.display = alvo === 'cc-mov' ? '' : 'none';

    // Renderizar quando ativa movimentações
    if (alvo === 'cc-mov') {
        atualizarSelectsFinanceiro();
        if (typeof renderHistoricoMovimentacoes === 'function') renderHistoricoMovimentacoes();
    } else if (alvo === 'cc-contas') {
        renderContasList();
        atualizarSelectsFinanceiro();
    }
}
async function iniciarFinanceiro() {
    // Garantir defaults no cache (não sobrescreve dados do Supabase)
    ['fin-contas','fin-caixas','fin-movs','fin-compras','fin-obrigacoes','fin-debitos-reserva'].forEach(k => {
        if (_db[k] === undefined) _db[k] = [];
    });
    await garantirCaixasEspeciais(); // criar/garantir caixas pessoal e reserva
    if (document.getElementById('finMovData'))   document.getElementById('finMovData').valueAsDate = new Date();
    const dreAno = document.getElementById('finDreAno');
    const dreMes = document.getElementById('finDreMes');
    if (dreAno) dreAno.value = new Date().getFullYear();
    if (dreMes) dreMes.value = new Date().getMonth() + 1;
    atualizarSelectsFinanceiro();
    renderFinVisaoGeral();
}
function atualizarSelectsFinanceiro() {
    const caixas   = _ler('fin-caixas')  || [];
    const contas   = _ler('fin-contas')  || [];
    const produtos = _ler('produtos')    || [];
    const lojas    = _ler('lojas')       || [];

    // Caixas de negócio (excluir especiais dos selects de operação)
    const caixasNegocio  = caixas.filter(c => c.tipo !== '_pessoal' && c.tipo !== '_reserva');
    // Todos os caixas (para filtros e DRE)
    const caixasTodos    = caixas;

    const selsCaixa = ['finCaixaConta','finMovCaixa','finMovCaixaDestino','finCompraCaixa','finMovFiltrosCaixa','finDreCaixa'];
    selsCaixa.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const val = el.value;
        const isContaSel   = id === 'finCaixaConta';
        const isFiltroDRE  = id === 'finMovFiltrosCaixa' || id === 'finDreCaixa';
        const isCompra     = id === 'finCompraCaixa';
        if (isContaSel) {
            // Dropdown de "Conta vinculada" no cadastro de caixa
            // Inclui contas cadastradas + contas "fantasma" (contaId em caixas mas sem registro)
            const contasComContaId = [...new Set(caixas.map(c => c.contaId).filter(cid => cid))];
            const contasCadastradas = contas.map(c => String(c.id));
            const contasFantasma = contasComContaId
                .filter(cid => !contasCadastradas.includes(String(cid)))
                .map(cid => ({ id: cid, nome: 'Conta #' + cid + ' (não cadastrada)' }));
            const listaContas = [...contas, ...contasFantasma];
            if (listaContas.length === 0) {
                el.innerHTML = '<option value="">-- Nenhuma conta cadastrada --</option>' +
                               '<option value="__nova__">➕ Criar conta bancária primeiro</option>';
            } else {
                el.innerHTML = '<option value="">-- Selecione a conta --</option>' +
                               listaContas.map(c => `<option value="${c.id}">${c.nome || ('Conta #' + c.id)}</option>`).join('') +
                               '<option value="__nova__">➕ Criar nova conta bancária</option>';
            }
            if (val) el.value = val;
            // Handler pra abrir form de conta se escolher "__nova__"
            if (!el._novaContaHandler) {
                el.addEventListener('change', function(e){
                    if (e.target.value === '__nova__') {
                        e.target.value = '';
                        toggleFormFin('form-nova-conta');
                        setTimeout(function(){ document.getElementById('finContaNome')?.focus(); }, 100);
                    }
                });
                el._novaContaHandler = true;
            }
        } else {
            // Filtros, DRE e compras mostram todos; outros selects operacionais só negócio
            const lista = (isFiltroDRE || isCompra) ? caixasTodos : caixasNegocio;
            el.innerHTML = '<option value="">-- Selecione um caixa --</option>' + lista.map(c=>`<option value="${c.id}">${c.nome}</option>`).join('');
            if (val) el.value = val;
        }
    });

    // Select de loja no caixa
    const selLoja = document.getElementById('finCaixaLoja');
    if (selLoja) {
        const val = selLoja.value;
        selLoja.innerHTML = '<option value="">-- Nenhuma --</option>' + lojas.map(l=>`<option value="${l.id}">${l.nome}</option>`).join('');
        if (val) selLoja.value = val;
    }

    // Select de loja na próxima compra
    const selLojaCompra = document.getElementById('finCompraLoja');
    if (selLojaCompra) {
        const val = selLojaCompra.value;
        selLojaCompra.innerHTML = '<option value="">— sem loja específica —</option>' + lojas.map(l=>`<option value="${l.id}">${l.nome}</option>`).join('');
        if (val) selLojaCompra.value = val;
    }

    // Select de loja na movimentação (saída)
    const selLojaMov = document.getElementById('finMovLoja');
    if (selLojaMov) {
        const val = selLojaMov.value;
        const configEmp = _ler('emp-config') || {};
        const nomeEmp = configEmp.nomeNegocio || 'Empréstimos';
        selLojaMov.innerHTML = '<option value="">— não atribuído —</option>' + lojas.map(l=>`<option value="${l.id}">${l.nome}</option>`).join('') + `<option value="_emprestimos">🤝 ${nomeEmp}</option>`;
        if (val) selLojaMov.value = val;
    }

    // Select de produto para próximas compras
    const selProd = document.getElementById('finCompraProduto');
    if (selProd) {
        const val = selProd.value;
        selProd.innerHTML = '<option value="">-- Selecione --</option>' + produtos.map(p=>`<option value="${p.id}">${p.nome}</option>`).join('');
        if (val) selProd.value = val;
    }
}
function mudarSubAnalise(sub) {
    // Atualizar botões
    ['visao','dre','roce'].forEach(function(s) {
        var btn = document.getElementById('analise-btn-' + s);
        if (!btn) return;
        if (s === sub) {
            btn.style.background = 'var(--purple-light)';
            btn.style.borderColor = 'var(--purple-light)';
            btn.style.color = '#fff';
        } else {
            btn.style.background = 'var(--bg-surface)';
            btn.style.borderColor = 'var(--border)';
            btn.style.color = 'var(--text-muted)';
        }
    });
    // Mostrar/ocultar painéis
    var paineis = {visao:'analise-visao', dre:'analise-dre', roce:'analise-roce'};
    Object.entries(paineis).forEach(function(e){
        var el = document.getElementById(e[1]);
        if (el) el.style.display = e[0]===sub ? 'block' : 'none';
    });
    // Inicializar
    if (sub === 'visao') {
        // Copiar conteúdo da visão geral do financeiro
        var wrap = document.getElementById('fin-visao-geral-wrap');
        var orig = document.getElementById('sub-fin-visao');
        if (wrap && orig && !wrap._populado) {
            wrap.innerHTML = orig.innerHTML;
            wrap._populado = true;
            if (typeof renderVisaoGeral === 'function') renderVisaoGeral();
        }
    }
    if (sub === 'dre') { if (typeof renderDRE === 'function') renderDRE(); }
    if (sub === 'roce') { if (typeof renderROCE === 'function') renderROCE(); }
}
