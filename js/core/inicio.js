// Valores iniciais de cada coleção e monitor de conexão

// Lista de TODAS as sub-abas reais usadas em Operações ou Gestão.
// Declarada no topo para garantir disponibilidade em ativarAba antes
// mesmo de qualquer ação do usuário.
var _SUBABAS_OP    = ['vendas','cadastro','estoque','simulador'];
var _SUBABAS_GS    = ['tarefas','projetos','fornecedores','lojas-gestao','metricas','validacao'];
var _SUBABAS_TODAS = _SUBABAS_OP.concat(_SUBABAS_GS);
function inicializarDados() {
    // Garantir defaults no cache (não sobrescreve dados vindos do Supabase)
    const defaults = {
        'config':          { anuncios: [], cidades: [] },
        'lojas':           [], 'produtos':        [], 'metricas':   [],
        'vendas':          [], 'playbooks':       [], 'estoque':    {},
        'metas-lojas':     {}, 'acoes-lojas':    {}, 'acoes-check':    {},
        'contas-lojas':    {}, 'objetivos-lojas': {},
        'validacoes':      [], 'fin-contas':      [], 'fin-caixas': [],
        'fin-movs':        [], 'fin-compras':     [], 'fin-obrigacoes': [],
    'fin-cartoes':     [], 'fin-parcelas':    [], 'fin-cc-metas':   [], 'fin-emprestimos': [], 'emp-config': {}, 'checklists': [], 'mapa-fontes': {}, 'prospeccoes': [],
        'fin-debitos-reserva': [],
        'tarefas':         [],
        'projetos':        [], 'fornecedores':    [],
        'agenda-eventos':  [], 'tar-membros':     [],
        'contas-mes':      [], 'fin-entradas-programadas': []
    };
    for (const [k, v] of Object.entries(defaults)) {
        if (_db[k] === undefined && !Armazem.getItem(k)) {
            _db[k] = v;
        }
    }

    // Normalizar estoque — garantir que todos os produtos têm entrada
    // (operação local, não persiste no Supabase aqui)
    (function normalizarEstoque() {
        const produtos = _ler('produtos') || [];
        const estoque  = { ...(_ler('estoque') || {}) };
        let atualizado = false;
        produtos.forEach(prod => {
            const chave = Object.keys(estoque).find(k => String(k) === String(prod.id));
            if (!chave) {
                estoque[String(prod.id)] = { quantidade: prod.quantidade || 0, historico: [] };
                try { if (_snap['estoque']) _snapPut('estoque', String(prod.id), estoque[String(prod.id)]); } catch(e) {}
                atualizado = true;
            }
        });
        if (atualizado) { _db['estoque'] = estoque; }
    })();
    
    document.getElementById('prodData').valueAsDate = new Date();
    document.getElementById('metricaData').valueAsDate = new Date();
    if (document.getElementById('vendaData')) document.getElementById('vendaData').valueAsDate = new Date();
    
    atualizarSelects();
    atualizarListasConfig();
    atualizarListaLojas();
    atualizarListaProdutos();
    atualizarListaPlaybooks();
    adicionarCusto();
    // garantir que sub-lojas está visível por padrão — escopo apenas no cadastro
    const cadastroEl = document.getElementById('cadastro');
    if (cadastroEl) {
        cadastroEl.querySelectorAll('.sub-content').forEach(s => s.style.display = 'none');
        const primeiroSub = document.getElementById('sub-lojas');
        if (primeiroSub) primeiroSub.style.display = 'block';
    }
}
// ═══════════════════════════════════════════════════
// MONITOR DE CONEXÃO
// Atualiza o indicador da topbar e mostra banner quando perde/recupera internet
// ═══════════════════════════════════════════════════
var _conexaoEstado = 'desconhecido';   // 'online' | 'offline'
var _conexaoBannerTimer = null;
function atualizarStatusConexao(forcaEstado) {
    var online = (forcaEstado !== undefined)
        ? forcaEstado
        : (typeof navigator !== 'undefined' && navigator.onLine);
    var novoEstado = online ? 'online' : 'offline';
    var mudou = (novoEstado !== _conexaoEstado);
    _conexaoEstado = novoEstado;

    // Indicador na topbar
    var dot   = document.getElementById('status-conexao-dot');
    var txt   = document.getElementById('status-conexao-txt');
    var badge = document.getElementById('status-conexao');
    if (dot && txt && badge) {
        if (online) {
            dot.style.background  = 'var(--green)';
            dot.style.boxShadow   = '0 0 8px var(--green)';
            txt.textContent       = 'online';
            badge.style.borderColor = 'rgba(16,185,129,0.25)';
            badge.title           = 'Conectado ao Supabase';
        } else {
            dot.style.background  = 'var(--red)';
            dot.style.boxShadow   = '0 0 8px var(--red)';
            txt.textContent       = 'offline';
            badge.style.borderColor = 'rgba(239,68,68,0.35)';
            badge.title           = 'Sem conexão — alterações em cache local';
        }
    }

    // Banner (mostra só nas mudanças de estado)
    if (mudou) {
        var banner = document.getElementById('banner-conexao');
        var icone  = document.getElementById('banner-conexao-icone');
        var msg    = document.getElementById('banner-conexao-msg');
        if (!banner) return;
        if (_conexaoBannerTimer) { clearTimeout(_conexaoBannerTimer); _conexaoBannerTimer = null; }
        if (online) {
            banner.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            if (icone) icone.textContent = '✓';
            if (msg)   msg.textContent   = ' Conexão restaurada. Sincronizando...';
            banner.style.display = 'block';
            // Some sozinho após 3s
            _conexaoBannerTimer = setTimeout(function(){
                banner.style.display = 'none';
            }, 3000);
        } else {
            banner.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
            if (icone) icone.textContent = '⚠️';
            if (msg)   msg.textContent   = ' Sem conexão — suas alterações ficam salvas localmente e sincronizam quando voltar.';
            banner.style.display = 'block';
            // Banner de offline FICA até voltar a conexão
        }
    }
}
// Listeners do navegador (mudam quando ganha/perde Wi-Fi/4G)
window.addEventListener('online',  function(){ atualizarStatusConexao(true);  });
window.addEventListener('offline', function(){ atualizarStatusConexao(false); });
// Verifica logo no boot
setTimeout(function(){ atualizarStatusConexao(); }, 100);
// Re-verifica a cada 30s (caso o sistema operacional não dispare os eventos)
setInterval(function(){ atualizarStatusConexao(); }, 30000);
