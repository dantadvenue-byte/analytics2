// Aviso de nova versão, janela da conta e instalação como aplicativo (PWA)

// Helper de escape local
function _escVer(s) {
    return String(s || '').replace(/[&<>"']/g, function(c){
        return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
    });
}

(function(){
    // ═══════════════════════════════════════════════════
    // APP_VERSION + verificação de nova versão
    // ═══════════════════════════════════════════════════
    // A versão fica no index.html. Para subir uma nova: node ferramentas/nova-versao.js

    window.forcarAtualizacao = async function() {
        try {
            if ('caches' in window) {
                var chaves = await caches.keys();
                await Promise.all(chaves.filter(function(k){ return k.indexOf(CONFIG.id + '-') === 0; }).map(function(k){ return caches.delete(k); }));
            }
        } catch(_){}
        // reload com cache-busting
        location.href = location.pathname + '?v=' + Date.now();
    };

    // Busca no servidor a versão atual do index.html e compara com a rodando
    window._verificandoVersao = false;
    window._novaVersaoDetectada = null;
    window.verificarNovaVersao = async function() {
        if (window._verificandoVersao) return;
        if (window._novaVersaoDetectada) return; // já detectada
        window._verificandoVersao = true;
        try {
            var url = location.pathname + '?_v=' + Date.now();
            var resp = await fetch(url, { cache: 'no-store' });
            if (!resp.ok) return;
            var texto = await resp.text();
            var m = texto.match(/window\.APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
            if (!m) return;
            var remota = m[1];
            if (remota !== window.APP_VERSION) {
                window._novaVersaoDetectada = remota;
                _mostrarBannerNovaVersao(remota);
            }
        } catch(_){} finally {
            window._verificandoVersao = false;
        }
    };

    function _mostrarBannerNovaVersao(versaoNova) {
        if (document.getElementById('banner-nova-versao')) return;
        var banner = document.createElement('div');
        banner.id = 'banner-nova-versao';
        banner.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:99999;background:linear-gradient(135deg,rgba(139,92,246,0.95),rgba(59,130,246,0.95));border:1px solid rgba(255,255,255,0.20);border-radius:12px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 8px 32px rgba(0,0,0,0.40);backdrop-filter:blur(12px);font-family:inherit;animation:slideDownBanner 0.4s ease-out;';
        banner.innerHTML =
            '<div style="display:flex;align-items:center;gap:8px;">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>' +
                '<div style="color:#fff;font-size:13px;font-weight:700;">Nova versão disponível <span style="opacity:0.7;font-weight:500;">(' + _escVer(versaoNova) + ')</span></div>' +
            '</div>' +
            '<button onclick="forcarAtualizacao()" style="background:#fff;border:none;color:#5b21b6;padding:6px 14px;border-radius:7px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:800;">Atualizar</button>' +
            '<button onclick="document.getElementById(\'banner-nova-versao\').remove()" style="background:rgba(255,255,255,0.15);border:none;color:#fff;width:26px;height:26px;border-radius:7px;cursor:pointer;font-size:14px;">✕</button>';

        // Inserir @keyframes uma vez só
        if (!document.getElementById('css-banner-versao')) {
            var st = document.createElement('style');
            st.id = 'css-banner-versao';
            st.innerHTML = '@keyframes slideDownBanner { from { transform: translate(-50%, -60px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }';
            document.head.appendChild(st);
        }
        document.body.appendChild(banner);
    }

    // Verificar quando aba volta ao foco
    document.addEventListener('visibilitychange', function(){
        if (document.visibilityState === 'visible') {
            setTimeout(function(){ window.verificarNovaVersao(); }, 800);
        }
    });
    // E a cada 5 minutos
    setInterval(function(){ window.verificarNovaVersao(); }, 5 * 60 * 1000);
    // Primeira verificação após 10s (dá tempo do app carregar)
    setTimeout(function(){ window.verificarNovaVersao(); }, 10000);

    // ═══════════════════════════════════════════════════
    // MODAL DE CONTA (versão + forçar atualização + sair)
    // ═══════════════════════════════════════════════════
    window.abrirModalConta = function() {
        var prev = document.getElementById('modal-conta');
        if (prev) { prev.remove(); return; }
        var modal = document.createElement('div');
        modal.id = 'modal-conta';
        modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
        var novaVersao = window._novaVersaoDetectada;
        modal.innerHTML =
            '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:460px;margin:auto;">' +
                '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ CONTA</div>' +
                '<div style="font-size:22px;font-weight:800;color:#fff;margin-bottom:4px;">Conta</div>' +
                '<div style="font-size:12px;color:var(--text-muted);margin-bottom:18px;">' + _escVer((window._SB_AUTH && window._SB_AUTH.email) || '') + '</div>' +

                '<div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:10px 14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;">' +
                    '<span style="color:var(--text-muted);font-size:12px;">Versão do app</span>' +
                    '<span style="color:' + (novaVersao ? '#fbbf24' : '#34d399') + ';font-family:JetBrains Mono,monospace;font-weight:700;font-size:12px;">' + _escVer(window.APP_VERSION) + (novaVersao ? ' → ' + _escVer(novaVersao) : '') + '</span>' +
                '</div>' +

                (novaVersao
                    ? '<div style="background:rgba(251,191,36,0.10);border:1px solid rgba(251,191,36,0.30);border-radius:10px;padding:10px 14px;margin-bottom:10px;color:#fbbf24;font-size:12px;font-weight:600;">🔔 Nova versão disponível — atualize pra pegar as últimas melhorias.</div>'
                    : ''
                ) +

                '<button onclick="forcarAtualizacao()" style="width:100%;background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:12px;border-radius:10px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;margin-bottom:16px;display:flex;align-items:center;justify-content:center;gap:8px;">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>' +
                    'Forçar atualização (limpar cache)' +
                '</button>' +

                '<div style="display:flex;gap:8px;">' +
                    '<button onclick="document.getElementById(\'modal-conta\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Fechar</button>' +
                    '<button onclick="fazerLogout()" style="flex:1;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.40);color:#fca5a5;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Sair da conta</button>' +
                '</div>' +
            '</div>';
        modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
        document.body.appendChild(modal);
    };
})();

if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('service-worker.js')
            .then(function(reg) {
                console.log('[PWA] Service Worker registrado:', reg.scope);
            })
            .catch(function(err) {
                console.warn('[PWA] Falha ao registrar Service Worker:', err);
            });
    });
}
