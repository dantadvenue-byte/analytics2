// Cadastro de cidades e anúncios


// ===== SETUP =====
async function adicionarAnuncio() {
    const nome = document.getElementById('novoAnuncio').value.trim();
    if (!nome) {
        mostrarMensagem('mensagem-anuncio', 'Digite um nome', 'error');
        return;
    }
    const config = _ler('config') || { anuncios: [], cidades: [] };
    if ((config.anuncios||[]).includes(nome)) {
        mostrarMensagem('mensagem-anuncio', 'Já existe', 'error');
        return;
    }
    if (!config.anuncios) config.anuncios = [];
    config.anuncios.push(nome);
    await _salvar('config', config);
    document.getElementById('novoAnuncio').value = '';
    mostrarMensagem('mensagem-anuncio', '✓ Adicionado', 'success');
    atualizarListasConfig();
    atualizarSelects();
}

// O banco copia as cidades do Cadastro para a lista usada nas lojas: aqui só relê
async function _cidadesAtualizar() {
    await _carregarCidadesCRM();
    _lojaPreencherCidades('');
}

async function adicionarCidade() {
    const nome = document.getElementById('novaCidade').value.trim();
    if (!nome) {
        mostrarMensagem('mensagem-cidade', 'Digite um nome', 'error');
        return;
    }
    const config = _ler('config') || { anuncios: [], cidades: [] };
    if ((config.cidades||[]).includes(nome)) {
        mostrarMensagem('mensagem-cidade', 'Já existe', 'error');
        return;
    }
    if (!config.cidades) config.cidades = [];
    config.cidades.push(nome);
    await _salvar('config', config);
    await _cidadesAtualizar();
    document.getElementById('novaCidade').value = '';
    mostrarMensagem('mensagem-cidade', '✓ Adicionado', 'success');
    atualizarListasConfig();
    atualizarSelects();
}

function atualizarListasConfig() {
    let config = _ler('config') || { anuncios: [], cidades: [] };
    document.getElementById('lista-anuncios').innerHTML = (config.anuncios||[]).map(a => 
        `<span style="background: #203864; color: white; padding: 5px 10px; border-radius: 4px; display: inline-block; margin-right: 8px; margin-bottom: 8px;">
                    ${a} <button onclick="removerAnuncio('${a}')" style="background: none; border: none; color: white; cursor: pointer; margin-left: 5px;">✕</button>
                </span>`
    ).join('');
    document.getElementById('lista-cidades').innerHTML = (config.cidades||[]).map(c => 
        `<span style="background: #203864; color: white; padding: 5px 10px; border-radius: 4px; display: inline-block; margin-right: 8px; margin-bottom: 8px;">
                    ${c} <button onclick="removerCidade('${c}')" style="background: none; border: none; color: white; cursor: pointer; margin-left: 5px;">✕</button>
                </span>`
    ).join('');
}

async function removerAnuncio(nome) {
    const config = _ler('config') || { anuncios: [], cidades: [] };
    config.anuncios = (config.anuncios||[]).filter(a => a !== nome);
    await _salvar('config', config);
    atualizarListasConfig();
    atualizarSelects();
}

async function removerCidade(nome) {
    const config = _ler('config') || { anuncios: [], cidades: [] };
    config.cidades = (config.cidades||[]).filter(c => c !== nome);
    await _salvar('config', config);
    await _cidadesAtualizar();
    atualizarListasConfig();
    atualizarSelects();
}
