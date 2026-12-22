// Memória do navegador, separada por sistema.
// O GitHub Pages usa o mesmo endereço-base para todos os projetos da conta. Sem o
// prefixo, dois sistemas abertos no mesmo navegador leriam os dados um do outro.
const Armazem = {
    _prefixo: CONFIG.id + ':',
    getItem(chave) { return localStorage.getItem(this._prefixo + chave); },
    setItem(chave, valor) { localStorage.setItem(this._prefixo + chave, valor); },
    removeItem(chave) { localStorage.removeItem(this._prefixo + chave); },
    limpar() {
        Object.keys(localStorage)
            .filter(k => k.startsWith(this._prefixo))
            .forEach(k => localStorage.removeItem(k));
    }
};
