// Importar e exportar dados (JSON e CSV)

function importarJSON(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(e) {
        try {
            const backup = JSON.parse(e.target.result);
            const chaves = ['config','lojas','produtos','metricas','vendas','estoque','playbooks','validacoes','metas-lojas','objetivos-lojas','contas-lojas','fin-contas','fin-caixas','fin-movs','fin-compras','fin-obrigacoes'];
            let importados = 0;
            mostrarLoadingDB(true);
            for (const chave of chaves) {
                if (backup[chave] !== undefined) {
                    try {
                        await _salvar(chave, backup[chave]);
                        importados++;
                    } catch(err) {
                        console.warn(`Erro ao importar ${chave}:`, err);
                    }
                }
            }
            mostrarLoadingDB(false);
            alert(`✅ Backup importado com sucesso!\n${importados} coleções salvas no banco de dados.`);
            setTimeout(() => location.reload(), 500);
        } catch(err) {
            mostrarLoadingDB(false);
            alert('❌ Erro ao importar. Verifique se o arquivo é um backup válido do ' + CONFIG.nome + '.');
        }
    };
    reader.readAsText(file);
}
function exportarCSV() {
    const metricas = _ler('metricas') || [];
    const vendas   = (_ler('vendas') || []);
    const produtos = _ler('produtos') || [];

    // Métricas CSV
    let csvMetricas = 'Data,Produto,Tráfego,Impressões,Cliques,Chegada,Parou Saudação,Parou Qualif,Parou Apres,Parou Oferta,Parou Visita,Vendidos\n';
    metricas.forEach(m => {
        csvMetricas += `${m.data},"${m.produto}",${m.trafego},${m.impressoes||0},${m.cliques||0},${(m.etapas||[]).join(',')}\n`;
    });

    // Vendas CSV
    let csvVendas = 'Data,Produto,Cor,Quantidade,Preço Unitário,Desconto,Preço Final,Custo Unitário,Lucro Unitário,Lucro Total,Pagamento,Observação\n';
    vendas.forEach(v => {
        csvVendas += `${v.data},"${v.produtoNome}","${v.cor||''}",${v.quantidade},${v.precoUnitario||0},${v.desconto||0},${v.precoFinal||0},${v.custoUnitario||0},${v.lucroUnitario||0},${v.lucroTotal||0},${v.pagamento},"${v.obs||''}"\n`;
    });

    // Baixar métricas
    const blobM = new Blob([csvMetricas], { type: 'text/csv;charset=utf-8;' });
    const linkM = document.createElement('a');
    linkM.href = URL.createObjectURL(blobM);
    linkM.download = `${CONFIG.id}_metricas_${_hojeLocal()}.csv`;
    linkM.click();

    // Baixar vendas (pequeno delay)
    setTimeout(() => {
        const blobV = new Blob([csvVendas], { type: 'text/csv;charset=utf-8;' });
        const linkV = document.createElement('a');
        linkV.href = URL.createObjectURL(blobV);
        linkV.download = `${CONFIG.id}_vendas_${_hojeLocal()}.csv`;
        linkV.click();
    }, 500);
}
function exportarJSON() {
    const dados = {
        produtos:  _ler('produtos')  || [],
        metricas:  _ler('metricas')  || [],
        vendas:    _ler('vendas')    || [],
        lojas:     _ler('lojas')     || [],
        playbooks: _ler('playbooks') || [],
        config:    _ler('config')    || {},
        estoque:   _ler('estoque')   || {},
        exportadoEm: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${CONFIG.id}_backup_${_hojeLocal()}.json`;
    link.click();
}
