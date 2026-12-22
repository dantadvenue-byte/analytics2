// Aplica o nome do sistema (config.js) e os dados do usuário logado na tela
const Marca = {
    _escrever(seletor, texto) {
        document.querySelectorAll(seletor).forEach(el => { el.textContent = texto; });
    },
    aplicar() {
        document.title = CONFIG.nome;
        this._escrever('[data-cfg="nome"]', CONFIG.nome);
    },
    usuario(user) {
        if (!user) return;
        const email = user.email || '';
        const nome = (user.user_metadata && user.user_metadata.name) || email.split('@')[0] || 'Usuário';
        this._escrever('[data-usuario="nome"]', nome);
        this._escrever('[data-usuario="email"]', email);
        this._escrever('[data-usuario="inicial"]', nome.charAt(0).toUpperCase());
    }
};
Marca.aplicar();
