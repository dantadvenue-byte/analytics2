// Sub-abas de Operações e Gestão

var _OP_TAB = {
    'op-vendas':    'vendas',
    'op-cadastro':  'cadastro',
    'op-estoque':   'estoque',
    'op-compras':   null,
    'op-simulador': 'simulador',
    // Novas abas: '__self__' = conteúdo dentro do próprio container op-*-tab
    'op-checklists-tab':  '__self__',
    'op-lojas-tab':       '__self__',
    'op-laboratorio-tab': '__self__',
    'op-notas-tab':       '__self__',
};
var _OP_INIT = {
    'op-vendas':    function(){ if (typeof atualizarSelects === 'function') atualizarSelects(); },
    'op-cadastro':  function(){ if (typeof atualizarListaProdutos === 'function') atualizarListaProdutos(); if (typeof atualizarSelects === 'function') atualizarSelects(); },
    'op-estoque':   function(){ if (typeof atualizarEstoque === 'function') atualizarEstoque(); },
    'op-compras':   function(){ vpRenderComprasOp(); },
    'op-simulador': function(){ if (typeof calcularSimulador === 'function') calcularSimulador(); if (typeof renderEvolucao === 'function') renderEvolucao(); if (typeof renderComparativoLojas === 'function') renderComparativoLojas(); },
    // Novas
    'op-checklists-tab':  function(){ _opRenderChecklists(); },
    'op-lojas-tab':       function(){ _opRenderLojas(); },
    'op-laboratorio-tab': function(){ _opRenderLaboratorio(); },
    'op-notas-tab':       function(){ _opRenderNotas(); },
};
var _GS_TAB = {
    'gs-tarefas':      'tarefas',
    'gs-projetos':     'projetos',
    'gs-fornecedores': 'fornecedores',
    'gs-proximas-compras': 'proximas-compras',
    'gs-lojas':        'lojas-gestao',
    'gs-metricas':     'metricas',
    'gs-equipe':       'tarefas',     // equipe reusa container de tarefas
    'gs-validacao':    'validacao',
};
var _GS_INIT = {
    'gs-tarefas':      function(){ if (typeof iniciarTarefas === 'function') iniciarTarefas(); if (typeof renderTarefasMinhas === 'function') renderTarefasMinhas(); },
    'gs-projetos':     function(){ if (typeof renderProjetos === 'function') renderProjetos(); },
    'gs-fornecedores': function(){ if (typeof renderFornecedores === 'function') renderFornecedores(); },
    'gs-proximas-compras': function(){ _iniciarProximasComprasEmGestao(); },
    'gs-lojas':        function(){ if (typeof renderLojasGestao === 'function') renderLojasGestao(); },
    'gs-metas':        function(){ if (typeof renderGsMetas === 'function') renderGsMetas(); },
    'gs-checklists':   function(){ if (typeof renderGsChecklists === 'function') renderGsChecklists(); },
    'gs-metricas':     function(){ if (typeof atualizarSelects === 'function') atualizarSelects(); if (typeof renderMetricasLista === 'function') renderMetricasLista(); },
    'gs-equipe':       function(){ if (typeof renderEquipe === 'function') renderEquipe(); },
    'gs-validacao':    function(){ if (typeof renderValidacao === 'function') renderValidacao(); },
};
// Mover conteúdo de sub-fin-compras pra dentro de gs-proximas-compras
function _iniciarProximasComprasEmGestao() {
    var destino = document.getElementById('gs-proximas-compras');
    var origem  = document.getElementById('sub-fin-compras');
    if (!destino) return;

    // Se já foi movido, apenas re-renderiza
    if (destino.dataset.movido === '1') {
        if (typeof atualizarSelectsFinanceiro === 'function') atualizarSelectsFinanceiro();
        if (typeof renderProximasCompras === 'function') renderProximasCompras();
        return;
    }

    // Move todos os filhos de sub-fin-compras pra dentro de gs-proximas-compras
    if (origem) {
        while (origem.firstChild) destino.appendChild(origem.firstChild);
        destino.dataset.movido = '1';
    }

    if (typeof atualizarSelectsFinanceiro === 'function') atualizarSelectsFinanceiro();
    if (typeof renderProximasCompras === 'function') renderProximasCompras();
    setTimeout(function(){
        var container = document.getElementById('compra-itens-container');
        if (container && container.children.length === 0 && typeof adicionarItemCompra === 'function') adicionarItemCompra();
    }, 50);
}
// (Listas _SUBABAS_OP, _SUBABAS_GS, _SUBABAS_TODAS declaradas no topo do script.)

// Esconder TODAS as sub-abas de Operações e Gestão (sem mexer em .active).
// Usado quando o usuário sai de Operações/Gestão.
function _ocultarTodasSubAbasOpGs() {
    _SUBABAS_TODAS.forEach(function(id) {
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });
}
function vpRenderComprasOp() {
    var el = document.getElementById('op-compras');
    if (!el) return;
    if (!el._populado) {
        // Clonar o conteúdo de sub-fin-compras
        var src = document.getElementById('sub-fin-compras');
        if (src) {
            el.innerHTML = src.innerHTML;
            // Renomear IDs para não conflitar
            var renomear = ['finCompraCaixa','finCompraPrazo','finCompraSociedade','finCompraSocioGroup','finCompraSocioPct','finCompraObs','compra-itens-container','fin-compra-preview','msg-fin-compra','fin-compras-lista','compra-tab-catalogo','compra-tab-validacao','compra-tab-personalizado'];
            renomear.forEach(function(id){
                var orig = el.querySelector('#'+id);
                if (orig) orig.id = id + '-op';
            });
        }
        el._populado = true;
    }
    if (typeof atualizarSelectsFinanceiro === 'function') atualizarSelectsFinanceiro();
    if (typeof renderProximasCompras === 'function') renderProximasCompras();
    setTimeout(function(){
        var c = document.getElementById('compra-itens-container');
        if (c && c.children.length === 0 && typeof adicionarItemCompra === 'function') adicionarItemCompra();
    }, 50);
}
function iniciarOperacoes() {
    var btn = document.querySelector('[data-op-sub="op-checklists-tab"]');
    if (btn) mudarSubOp(btn);
}
function iniciarGestao() {
    var btn = document.querySelector('[data-gs-sub="gs-tarefas"]');
    if (btn) mudarSubGs(btn);
}
function mudarSubOp(btn) {
    if (!btn) return;
    var sub = btn.dataset.opSub;
    // Atualizar visual dos botões
    document.querySelectorAll('[data-op-sub]').forEach(function(b){ b.classList.remove('active'); });
    btn.classList.add('active');
    // Esconder TODOS os containers op-* e sub-abas reais de Operações e Gestão
    document.querySelectorAll('.sub-content-op').forEach(function(el){ el.style.display='none'; });
    _ocultarTodasSubAbasOpGs();
    // Mostrar o que precisa
    var tabReal = _OP_TAB[sub];
    if (tabReal === '__self__') {
        // Nova aba: conteúdo está no próprio container op-*-tab
        var container = document.getElementById(sub);
        if (container) container.style.display = 'block';
    } else if (tabReal) {
        // Sub-aba mapeada pra tab-content externa
        var real = document.getElementById(tabReal);
        if (real) {
            // mostra dentro de Operações, embaixo da barra de sub-abas
            var _opEl = document.getElementById('operacoes');
            if (_opEl && real.parentNode !== _opEl) _opEl.appendChild(real);
            real.style.display = 'block';
        }
    } else {
        // op-compras (conteúdo próprio dentro do container)
        var elContainer = document.getElementById(sub);
        if (elContainer) elContainer.style.display = 'block';
    }
    var fn = _OP_INIT[sub];
    if (fn) try { fn(); } catch(e) { console.warn('[Op]', sub, e); }
}
function mudarSubGs(btn) {
    if (!btn) return;
    var sub = btn.dataset.gsSub;
    // Atualizar visual dos botões
    document.querySelectorAll('[data-gs-sub]').forEach(function(b){ b.classList.remove('active'); });
    btn.classList.add('active');
    // Esconder TODOS os containers gs-* e sub-abas reais de Operações e Gestão
    document.querySelectorAll('.sub-content-gs').forEach(function(el){ el.style.display='none'; });
    _ocultarTodasSubAbasOpGs();
    // Mostrar a aba real correspondente
    var tabReal = _GS_TAB[sub];
    if (tabReal) {
        var real = document.getElementById(tabReal);
        if (real) real.style.display = 'block';
    } else {
        // Fallback: mostrar o próprio container gs-* (pra sub-abas auto-contidas como gs-metas)
        var proprio = document.getElementById(sub);
        if (proprio) proprio.style.display = 'block';
    }
    var fn = _GS_INIT[sub];
    if (fn) try { fn(); } catch(e) { console.warn('[Gs]', sub, e); }
}
