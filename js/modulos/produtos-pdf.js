// PDF de produtos

// ═══════════════════════════════════════════════════
// PDF DE PRODUTO(S) — single ou múltiplos
// ═══════════════════════════════════════════════════

// Logo SVG inline (mesma da sidebar) — usada no cabeçalho do PDF
function _pdfLogoSVG() {
    return '<svg width="44" height="44" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M9 7 L9 33 M9 7 C9 7 24 7 24 7 C31 7 35 11 35 17 C35 23 31 24 24 24 L9 24" ' +
        'stroke="url(#pGrad)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' +
        '<defs><linearGradient id="pGrad" x1="9" y1="7" x2="35" y2="33" gradientUnits="userSpaceOnUse">' +
        '<stop offset="0%" stop-color="#60a5fa"/>' +
        '<stop offset="50%" stop-color="#818cf8"/>' +
        '<stop offset="100%" stop-color="#a855f7"/>' +
        '</linearGradient></defs></svg>';
}
// Gera o HTML de UM produto (sem head/body wrapper). Usado por single + bulk.
function _pdfHtmlProduto(p, lojas, vendas, isFirst) {
    var custoBase = parseFloat(p.precoCusto || p.custoDireto) || 0;
    var custosAdic = Object.entries(p.custos || {});
    var totalCustosAdic = custosAdic.reduce(function(s,e){ return s + (parseFloat(e[1])||0); }, 0);
    var comissao = parseFloat(p.comissao) || 0;
    var custoTotal = custoBase + totalCustosAdic + comissao;
    var venda = parseFloat(p.precoVenda) || 0;
    var lucro = venda - custoTotal;
    var margem = venda > 0 ? (lucro/venda*100) : 0;
    var qtd = parseInt(p.quantidade) || 1;
    var lucroTotal = lucro * qtd;
    var soc = p.sociedade || 'solo';
    var meuLucPct = (p.meuLucroPct != null ? p.meuLucroPct : 100);
    var socioPct = 100 - meuLucPct;
    var meuLucro = lucroTotal * (meuLucPct / 100);
    var lucroSocio = lucroTotal - meuLucro;
    var nomeSocio = p.nomeSocio || 'Sócio';
    var foto = p.foto || p.imagem || null;
    var loja = (lojas || []).find(function(l){ return String(l.id) === String(p.loja || p.lojaId); });
    var nomeLoja = loja ? loja.nome : '—';

    var socLabel = {
        solo: '100% meu',
        socio_lucro: 'Sócio só no lucro (' + meuLucPct + '%/' + socioPct + '%)',
        meio_a_meio: '50/50 com ' + nomeSocio,
        personalizado: 'Personalizado (' + meuLucPct + '%/' + socioPct + '%)'
    };

    // Histórico de vendas deste produto
    var vendasProd = (vendas || []).filter(function(v){
        return String(v.produto) === String(p.nome) || String(v.produtoId) === String(p.id);
    });
    var totalUnVendidas = vendasProd.reduce(function(s,v){ return s + (parseInt(v.quantidade)||0); }, 0);
    var receitaRealizada = vendasProd.reduce(function(s,v){ return s + ((parseFloat(v.precoFinal)||0) * (parseInt(v.quantidade)||0)); }, 0);
    var lucroRealizado = vendasProd.reduce(function(s,v){ return s + (parseFloat(v.lucroTotal)||0); }, 0);

    var html = '';
    // Quebra de página antes (exceto no primeiro)
    if (!isFirst) html += '<div class="page-break"></div>';

    html += '<div class="produto-bloco">';

    // Cabeçalho com logo + nome + meta
    html += '<div class="header">' +
        '<div class="logo">' + _pdfLogoSVG() + '</div>' +
        '<div class="header-text">' +
            '<div class="brand">' + CONFIG.nome + '</div>' +
            '<h1>' + (p.nome || '—') + '</h1>' +
            '<div class="sub">Loja: <strong>' + nomeLoja + '</strong> · ' +
                'Quantidade: <strong>' + qtd + ' un</strong> · ' +
                'Gerado em ' + new Date().toLocaleDateString('pt-BR') +
            '</div>' +
        '</div>' +
    '</div>';

    // Foto (se houver) + bloco de resumo lado a lado
    if (foto) {
        html += '<div class="foto-wrap"><img src="' + foto + '" alt="Foto do produto" class="produto-foto"></div>';
    }

    // Custos detalhados
    html += '<div class="secao">💰 Custos Detalhados (por unidade)</div>' +
        '<table>' +
        '<tr><th>Item</th><th style="text-align:right">Valor</th></tr>' +
        '<tr><td>Preço de Compra</td><td style="text-align:right">R$ ' + custoBase.toFixed(2) + '</td></tr>' +
        custosAdic.map(function(e){
            return '<tr><td>' + e[0] + '</td><td style="text-align:right">R$ ' + (parseFloat(e[1])||0).toFixed(2) + '</td></tr>';
        }).join('') +
        (comissao > 0 ? '<tr><td>Comissão</td><td style="text-align:right">R$ ' + comissao.toFixed(2) + '</td></tr>' : '') +
        '<tr class="destaque"><td class="total">Custo Total Unitário</td><td style="text-align:right" class="total azul">R$ ' + custoTotal.toFixed(2) + '</td></tr>' +
        '<tr><td class="total">Preço de Venda</td><td style="text-align:right" class="total">R$ ' + venda.toFixed(2) + '</td></tr>' +
        '</table>';

    // Margem e lucro
    html += '<div class="secao">📈 Análise de Margem e Lucro</div>' +
        '<table>' +
        '<tr><td>Lucro por unidade</td><td style="text-align:right" class="verde">R$ ' + lucro.toFixed(2) + '</td></tr>' +
        '<tr><td>Margem de lucro</td><td style="text-align:right" class="verde">' + margem.toFixed(1) + '%</td></tr>' +
        '<tr class="destaque"><td class="total">Lucro Total (' + qtd + ' un)</td><td style="text-align:right" class="total verde">R$ ' + lucroTotal.toFixed(2) + '</td></tr>' +
        '</table>';

    // Sociedade (só mostra se não for solo)
    if (soc !== 'solo') {
        html += '<div class="secao">🤝 Divisão do Lucro</div>' +
            '<table>' +
            '<tr><td>Tipo de sociedade</td><td style="text-align:right">' + (socLabel[soc] || soc) + '</td></tr>' +
            '<tr><td>Sua parte (' + meuLucPct + '%)</td><td style="text-align:right" class="verde">R$ ' + meuLucro.toFixed(2) + '</td></tr>' +
            '<tr><td>Parte de ' + nomeSocio + ' (' + socioPct + '%)</td><td style="text-align:right" class="roxo">R$ ' + lucroSocio.toFixed(2) + '</td></tr>' +
            '</table>';
    }

    // Histórico de vendas
    html += '<div class="secao">📊 Histórico de Vendas Realizadas</div>';
    if (vendasProd.length === 0) {
        html += '<div class="vazio">Nenhuma venda registrada para este produto até o momento.</div>';
    } else {
        html += '<table>' +
            '<tr>' +
                '<td>Pedidos realizados</td><td style="text-align:right"><strong>' + vendasProd.length + '</strong></td>' +
            '</tr>' +
            '<tr>' +
                '<td>Unidades vendidas</td><td style="text-align:right"><strong>' + totalUnVendidas + '</strong></td>' +
            '</tr>' +
            '<tr>' +
                '<td>Receita realizada</td><td style="text-align:right" class="azul">R$ ' + receitaRealizada.toFixed(2) + '</td>' +
            '</tr>' +
            '<tr class="destaque">' +
                '<td class="total">Lucro realizado</td><td style="text-align:right" class="total verde">R$ ' + lucroRealizado.toFixed(2) + '</td>' +
            '</tr>' +
            '</table>';

        // Últimas 10 vendas em detalhe
        var ultimas = vendasProd.slice().sort(function(a,b){
            return String(b.data || b.criadoEm || '').localeCompare(String(a.data || a.criadoEm || ''));
        }).slice(0, 10);
        html += '<table style="margin-top:8px;">' +
            '<tr><th>Data</th><th style="text-align:center">Qtd</th><th style="text-align:right">Preço</th><th style="text-align:right">Lucro</th></tr>' +
            ultimas.map(function(v){
                var dt = v.data ? new Date(v.data + 'T00:00:00').toLocaleDateString('pt-BR') : '—';
                return '<tr>' +
                    '<td>' + dt + '</td>' +
                    '<td style="text-align:center">' + (v.quantidade || 1) + '</td>' +
                    '<td style="text-align:right">R$ ' + (parseFloat(v.precoFinal)||0).toFixed(2) + '</td>' +
                    '<td style="text-align:right" class="verde">R$ ' + (parseFloat(v.lucroTotal)||0).toFixed(2) + '</td>' +
                '</tr>';
            }).join('') +
            '</table>';
        if (vendasProd.length > 10) {
            html += '<div class="nota">Exibindo as 10 vendas mais recentes de ' + vendasProd.length + ' totais.</div>';
        }
    }

    html += '</div>'; // fim produto-bloco
    return html;
}
// Estilo compartilhado do PDF
function _pdfStyle() {
    return '<style>' +
        'body{font-family:Arial,Helvetica,sans-serif;max-width:760px;margin:0 auto;padding:28px;color:#1a1a2e;background:#fff;}' +
        '.produto-bloco{padding-bottom:16px;}' +
        '.page-break{page-break-before:always;height:0;}' +
        '.header{display:flex;align-items:center;gap:14px;border-bottom:3px solid #7c3aed;padding-bottom:14px;margin-bottom:18px;}' +
        '.logo{flex-shrink:0;}' +
        '.header-text{flex:1;}' +
        '.brand{font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:1px;}' +
        'h1{font-size:22px;margin:2px 0 4px;color:#1a1a2e;}' +
        '.sub{font-size:12px;color:#666;}' +
        '.foto-wrap{text-align:center;margin:0 0 18px;}' +
        '.produto-foto{max-width:220px;max-height:220px;border-radius:10px;border:1px solid #e5e7eb;object-fit:cover;}' +
        'table{width:100%;border-collapse:collapse;margin-bottom:14px;}' +
        'th{background:#f3f4f6;padding:7px 11px;text-align:left;font-size:11px;text-transform:uppercase;color:#555;letter-spacing:0.4px;}' +
        'td{padding:7px 11px;border-bottom:1px solid #eee;font-size:13px;}' +
        '.total{font-weight:700;font-size:14px;}' +
        '.destaque{background:#fafafa;}' +
        '.verde{color:#16a34a;font-weight:700;}' +
        '.azul{color:#2563eb;font-weight:700;}' +
        '.roxo{color:#7c3aed;font-weight:700;}' +
        '.secao{font-size:12px;font-weight:700;color:#444;text-transform:uppercase;margin:18px 0 6px;border-bottom:2px solid #eee;padding-bottom:4px;letter-spacing:0.5px;}' +
        '.vazio{font-size:12px;color:#999;padding:10px 12px;background:#fafafa;border-radius:6px;font-style:italic;}' +
        '.nota{font-size:10px;color:#999;text-align:center;margin-top:4px;}' +
        '.rodape{margin-top:24px;font-size:10px;color:#aaa;text-align:center;border-top:1px solid #eee;padding-top:8px;}' +
        '@media print{.header{break-inside:avoid;}table{break-inside:avoid;}}' +
        '</style>';
}
// Gera PDF de um único produto
function gerarPDFProduto(prodId) {
    var produtos = _ler('produtos') || [];
    var p = produtos.find(function(x){ return String(x.id) === String(prodId); });
    if (!p) { alert('Produto não encontrado.'); return; }
    _abrirJanelaPDF([p], 'Produto — ' + p.nome);
}
// Gera PDF de múltiplos produtos selecionados
function bulkGerarPDF() {
    var ids = Array.from(document.querySelectorAll('.prod-bulk-check:checked')).map(function(cb){ return cb.dataset.prodId; });
    if (!ids.length) { alert('Selecione pelo menos um produto.'); return; }
    var produtos = _ler('produtos') || [];
    var selecionados = produtos.filter(function(p){ return ids.some(function(id){ return String(id) === String(p.id); }); });
    if (!selecionados.length) { alert('Produtos selecionados não encontrados.'); return; }
    var titulo = selecionados.length === 1
        ? 'Produto — ' + selecionados[0].nome
        : 'Relatório de ' + selecionados.length + ' produtos';
    _abrirJanelaPDF(selecionados, titulo);
}
// Abre janela de impressão com os produtos passados
function _abrirJanelaPDF(produtos, titulo) {
    var lojas  = _ler('lojas')  || [];
    var vendas = _ler('vendas') || [];
    var corpo = produtos.map(function(p, i){
        return _pdfHtmlProduto(p, lojas, vendas, i === 0);
    }).join('');

    var html = '<!doctype html><html lang="pt-BR"><head>' +
        '<meta charset="UTF-8">' +
        '<title>' + (titulo || 'Relatório') + '</title>' +
        _pdfStyle() +
        '</head><body>' +
        corpo +
        '<div class="rodape">' + CONFIG.nome + ' · Documento gerado em ' + new Date().toLocaleString('pt-BR') + '</div>' +
        '</body></html>';

    var win = window.open('', '_blank');
    if (!win) { alert('Bloqueador de pop-up impediu abrir o PDF. Permita pop-ups para este site.'); return; }
    win.document.write(html);
    win.document.close();
    // Aguardar imagens (foto) carregarem antes de chamar print
    setTimeout(function(){
        try { win.focus(); win.print(); } catch(e) { console.warn('print falhou:', e); }
    }, 700);
}
