// Liga o sistema: carrega as telas, prepara os dados e abre o painel.
// É o último arquivo. Tudo o que roda na abertura fica aqui.
(function () {
    function sincronizarBarraMobile() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (window.innerWidth <= 768) fecharSidebar();
                const tab = btn.dataset.tab;
                document.querySelectorAll('.mobile-nav-btn').forEach(b => {
                    b.classList.toggle('active', b.dataset.tab === tab);
                });
            });
        });
    }

    // Usuário criado no Supabase mas ainda sem papel em crm_usuarios não enxerga nada
    async function avisarSemAcesso() {
        const papel = await _lojaPapel();
        if (papel && papel !== 'admin' && papel !== 'gestor_comercial') {
            alert('Seu usuário ainda não tem acesso ao sistema. Peça ao administrador para liberar.');
        }
    }

    function carregarBanco() {
        carregarTudoDoSupabase()
            .then(() => {
                inicializarDados(); // re-normaliza com os dados do servidor
                setTimeout(() => renderDashboard(), 200);
                avisarSemAcesso();
            })
            .catch(() => {
                console.warn('[App] Supabase indisponível, usando dados locais.');
                setTimeout(() => renderDashboard(), 200);
            });
    }

    async function iniciar() {
        await Telas.carregar();
        Marca.aplicar(); // de novo, agora com as telas na página
        sincronizarBarraMobile();
        inicializarDados();
        // Só busca no banco depois do login
        if (window._SB_AUTH && window._SB_AUTH.token) {
            carregarBanco();
        } else {
            window.addEventListener('auth-pronto', carregarBanco, { once: true });
            setTimeout(() => renderDashboard(), 200);
        }
    }

    iniciar().catch(erro => {
        console.error('[App] Falha ao abrir:', erro);
        const msg = 'Não foi possível abrir o sistema. Verifique a internet e recarregue a página.';
        const login = document.getElementById('login-msg');
        if (login) login.textContent = msg;
        mostrarAlertaDB(msg);
    });
})();
