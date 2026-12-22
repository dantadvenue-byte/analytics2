// Troca de abas, menu lateral e barra do celular


// ===== TABS =====
function mudarSub(btn) {
    const subId = btn.dataset.sub;
    // Esconder apenas as sub-abas do Cadastro, não de outras abas
    const parent = btn.closest('.tab-content') || document.getElementById('cadastro');
    parent.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
    parent.querySelectorAll('.sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(subId).style.display = 'block';

    if (subId === 'sub-playbooks') atualizarListaPlaybooks();
    if (subId === 'sub-produtos')  { atualizarListaProdutos(); atualizarSelects(); }
    if (subId === 'sub-lojas')     atualizarListaLojas();
}
// Função central de navegação
function ativarAba(tab) {
    // Atualizar botões
    document.querySelectorAll('.nav-btn').forEach(function(b){
        b.classList.toggle('active', b.dataset.tab === tab);
    });
    // Atualizar conteúdo: tirar .active de todas E limpar style.display inline
    // (sub-abas de Operações/Gestão podem ter display:block setado inline por mudarSubOp/Gs)
    document.querySelectorAll('.tab-content').forEach(function(t){
        t.classList.remove('active');
        if (_SUBABAS_TODAS.indexOf(t.id) !== -1) {
            t.style.display = '';
        }
    });
    var tabEl = document.getElementById(tab);
    if (tabEl) {
        tabEl.classList.add('active');
        // Se a aba tinha display:none inline (sub-aba de op/gs), remover
        if (tabEl.style.display === 'none') tabEl.style.display = '';
    }

    // Topbar labels
    var labels = {
        dashboard:     ['Dashboard',   'Aqui está o seu panorama de vendas hoje.'],
        financeiro:    ['Financeiro',  'Contas, caixas, movimentações e análise'],
        operacoes:     ['Operações',   'Checklists, lojas, laboratório e notas'],
        gestao:        ['Gestão',      'Tarefas, projetos, equipe e métricas'],
        'mapa-fontes': ['Mapa de Fontes','Visão 3D dos seus fluxos de renda'],
        'assistente':  ['Central de Inteligência','Uma equipe de agentes de IA trabalhando por você'],
        agenda:        ['Agenda',      'Calendário de eventos e compromissos'],
    };
    if (labels[tab]) {
        var t = document.getElementById('topbar-title');
        var s = document.getElementById('topbar-subtitle');
        if (t) t.textContent = labels[tab][0];
        if (s) s.textContent = labels[tab][1];
    }

    // Inicializar a aba (try/catch para não travar a UI se algum render falhar)
    try {
        if (tab === 'dashboard')    renderDashboard();
        if (tab === 'financeiro')   iniciarFinanceiro();
        if (tab === 'operacoes')    iniciarOperacoes();
        if (tab === 'gestao')       iniciarGestao();
        if (tab === 'mapa-fontes')  { if (typeof renderMapaFontes === 'function') renderMapaFontes(); }
        if (tab === 'assistente')   { if (typeof renderAssistente === 'function') renderAssistente(); }
        if (tab === 'agenda')       iniciarAgenda();
    } catch (e) {
        console.warn('[ativarAba] erro ao inicializar aba "' + tab + '":', e);
    }
}
function abrirSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-overlay').classList.add('open');
    document.body.style.overflow = 'hidden';
}
function fecharSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.remove('open');
    document.body.style.overflow = '';
}
function navegarMobile(btn) {
    const tab = btn.dataset.tab;
    if (tab === 'menu-mais') { abrirSidebar(); return; }
    const navBtn = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
    if (navBtn) navBtn.click();
    else if (tab === 'estoque' || tab === 'vendas') {
        // Estoque e Vendas ficam dentro de Operações
        ativarAba('operacoes');
        const sub = document.querySelector('[data-op-sub="op-' + tab + '"]');
        if (sub) setTimeout(function(){ mudarSubOp(sub); }, 50);
    }
    document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
}
