// Login, sessão e saída

(function(){
    const _SB_URL = CONFIG.supabase.url;
    const _SB_KEY = CONFIG.supabase.chavePublica;

    if (!_SB_URL || !_SB_KEY) {
        // config.js ainda sem os dados do Supabase
        window._SB_AUTH = { token: null, email: null, userId: null };
        window.doLogin = function(ev) {
            ev.preventDefault();
            document.getElementById('login-msg').textContent = 'Banco de dados ainda não conectado (config.js).';
            return false;
        };
        return;
    }

    const _sb = supabase.createClient(_SB_URL, _SB_KEY, {
        auth: {
            persistSession:     true,
            autoRefreshToken:   true,
            storageKey:         'sb-' + CONFIG.id + '-auth',
            detectSessionInUrl: false,
        }
    });
    window._sb = _sb;
    window._SB_AUTH = { token: null, email: null, userId: null };

    function setAuth(session) {
        Marca.usuario(session && session.user);
        if (session && session.access_token) {
            window._SB_AUTH.token  = session.access_token;
            window._SB_AUTH.email  = session.user?.email || null;
            window._SB_AUTH.userId = session.user?.id    || null;
        } else {
            window._SB_AUTH.token  = null;
            window._SB_AUTH.email  = null;
            window._SB_AUTH.userId = null;
        }
    }

    _sb.auth.onAuthStateChange(function(event, session){
        setAuth(session);
        if (event === 'SIGNED_OUT') {
            document.getElementById('login-overlay').style.display = 'flex';
        }
    });

    _sb.auth.getSession().then(function(r){
        const sess = r.data && r.data.session;
        if (sess) {
            setAuth(sess);
            ocultarLoginEIniciar();
        } else {
            setTimeout(function(){
                const inp = document.getElementById('login-password');
                if (inp) inp.focus();
            }, 200);
        }
    });

    window.doLogin = async function(ev) {
        ev.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const senha = document.getElementById('login-password').value;
        const btn   = document.getElementById('login-btn');
        const msg   = document.getElementById('login-msg');
        if (!email || !senha) { msg.textContent = 'Preencha email e senha.'; return false; }
        btn.disabled = true; btn.textContent = 'Entrando...'; msg.textContent = '';
        try {
            const { data, error } = await _sb.auth.signInWithPassword({ email, password: senha });
            if (error) throw error;
            setAuth(data.session);
            msg.style.color = '#10b981';
            msg.textContent = '✓ Autenticado. Carregando...';
            setTimeout(ocultarLoginEIniciar, 200);
        } catch (e) {
            msg.style.color = '#ef4444';
            msg.textContent = (e.message || '').includes('Invalid login')
                ? 'Email ou senha incorretos.'
                : 'Erro: ' + (e.message || 'tente novamente');
            btn.disabled = false; btn.textContent = 'Entrar';
        }
        return false;
    };

    function ocultarLoginEIniciar() {
        const ov = document.getElementById('login-overlay');
        if (ov) ov.style.display = 'none';
        try { window.dispatchEvent(new Event('auth-pronto')); } catch(_){}
    }

    window.fazerLogout = async function() {
        if (!confirm('Tem certeza que deseja sair?')) return;
        try { await _sb.auth.signOut(); } catch(_){}
        try {
            Armazem.limpar(); // apaga só os dados deste sistema
        } catch(_){}
        location.reload();
    };

})();
