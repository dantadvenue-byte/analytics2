// Carrega o HTML de cada tela (pasta telas/) nos lugares marcados com data-tela no index.html
const Telas = {
    async carregar() {
        const lugares = [...document.querySelectorAll('[data-tela]')];
        const textos = await Promise.all(lugares.map(async el => {
            const url = 'telas/' + el.dataset.tela + '.html?v=' + window.APP_VERSION;
            const resp = await fetch(url);
            if (!resp.ok) throw new Error('Tela não carregada: ' + url + ' (' + resp.status + ')');
            return resp.text();
        }));
        lugares.forEach((el, i) => { el.outerHTML = textos[i]; });
    }
};
