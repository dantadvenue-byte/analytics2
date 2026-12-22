// Lojas em Operações

// ═══════════════════════════════════════════════════
// OPERAÇÕES (aba unificada)
// ═══════════════════════════════════════════════════

// Sub-abas de Operações: cada uma aponta para a aba original que já existe no DOM
// CORREÇÃO ARQUITETURA: Não mover DOM, não chamar ativarAba (que desativa #operacoes).
// Apenas controlar visibilidade das abas reais via display:block/none.
// ═══════════════════════════════════════════════════════════════
// NOVAS SUB-ABAS DE OPERAÇÕES — placeholders (implementação em blocos futuros)
// ═══════════════════════════════════════════════════════════════
function _opRenderChecklists() {
    var el = document.getElementById('op-checklists-tab');
    if (!el) return;
    // Mover o container real de checklists (gs-checklists) pra dentro do wrap novo
    var orig = document.getElementById('gs-checklists');
    if (orig && orig.parentElement !== el) {
        el.appendChild(orig);
    }
    if (orig) orig.style.display = 'block';
    if (typeof renderGsChecklists === 'function') renderGsChecklists();
}
// ═══════════════════════════════════════════════════════════════
// OPERAÇÕES → LOJAS (visão consolidada com produtos + metas)
// ═══════════════════════════════════════════════════════════════
var _opLojasExpandido = {}; // { lojaId: bool } — mostrar todos produtos ou só 3
var _opLojasVerArquivados = {}; // { lojaId: bool } — mostrar arquivados no lugar dos ativos
var _opLojasVerEstoque = {}; // { lojaId: bool } — mostrar detalhamento do estoque
// Helper: lê quantidade do estoque tolerante a id string OU int
function _opQtdEstoque(estoque, prodId) {
    if (!estoque) return 0;
    var entry = estoque[prodId] || estoque[String(prodId)] || estoque[parseInt(prodId)];
    return (entry && entry.quantidade) || 0;
}
function _opRenderLojas() {
    var el = document.getElementById('op-lojas-tab');
    if (!el) return;

    var lojas    = _ler('lojas')       || [];
    var produtos = _ler('produtos')    || [];
    var estoque  = _ler('estoque')     || {};
    var metas    = _ler('metas-lojas') || {};
    var vendas   = _ler('vendas')      || [];
    var caixas   = _ler('fin-caixas')  || [];

    // Auto-arquivar produtos ATIVOS com estoque 0 (silencioso)
    // MAS não arquivar produtos criados nas últimas 24h (evita arquivar recém-criados que ainda não têm estoque preenchido)
    var auto_arquivados = false;
    var agora = Date.now();
    var UM_DIA_MS = 24 * 60 * 60 * 1000;
    produtos.forEach(function(p){
        if (p.arquivado) return;
        var qtd = _opQtdEstoque(estoque, p.id);
        if (qtd > 0) return;

        // Se foi criado nas últimas 24h, dá tempo pro usuário preencher
        var criadoEm = p.data ? new Date(p.data + 'T12:00:00').getTime() : (p.id && p.id > 1000000000000 ? p.id : 0);
        if (criadoEm && (agora - criadoEm) < UM_DIA_MS) return;

        p.arquivado = true;
        p.arquivadoEm = new Date().toISOString();
        p.arquivadoAuto = true;
        auto_arquivados = true;
    });
    if (auto_arquivados) {
        _salvar('produtos', produtos).catch(function(e){ console.warn('Auto-arquivar falhou:', e); });
    }

    var listaLojas = Object.values(lojas);
    if (listaLojas.length === 0) {
        el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-muted);"><div style="font-size:14px;margin-bottom:8px;">🏪 Nenhuma loja cadastrada</div><div style="font-size:12px;">Vá em Financeiro → Contas e Caixas pra criar sua primeira loja.</div></div>';
        return;
    }

    // Mês atual
    var hj = new Date();
    var mesKey = hj.getFullYear() + '-' + String(hj.getMonth()+1).padStart(2,'0');
    var diasNoMes = new Date(hj.getFullYear(), hj.getMonth()+1, 0).getDate();
    var diasRestantes = diasNoMes - hj.getDate();

    var html =
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:18px;">' +
            '<div>' +
                '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.20em;font-weight:700;margin-bottom:6px;">◆ OPERAÇÕES · LOJAS</div>' +
                '<div style="font-size:22px;font-weight:800;color:var(--text-main);letter-spacing:-0.03em;">Minhas lojas</div>' +
            '</div>' +
            '<div style="font-size:11px;color:var(--text-muted);">' + listaLojas.length + ' loja' + (listaLojas.length > 1 ? 's' : '') + ' · Meta ' + _opLojasMesLabel(mesKey) + '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:14px;">';

    listaLojas.forEach(function(loja){
        var lid = String(loja.id);
        var todosProdsLoja = produtos.filter(function(p){ return String(p.loja) === lid || (loja.nome && p.loja === loja.nome); });
        var mostrarArquivados = !!_opLojasVerArquivados[lid];
        var prodsAtivos    = todosProdsLoja.filter(function(p){ return !p.arquivado; });
        var prodsArquivados = todosProdsLoja.filter(function(p){ return p.arquivado; });
        var prodsLoja = mostrarArquivados ? prodsArquivados : prodsAtivos;
        var meta = metas[lid] || { unidades: 0, faturamento: 0, lucro: 0 };

        // Mapa auxiliar produto→loja e caixa→loja
        var mapaProdLoja = {};
        produtos.forEach(function(p){ mapaProdLoja[String(p.id)] = String(p.loja || ''); });
        var mapaCaixaLoja = {};
        caixas.forEach(function(c){ mapaCaixaLoja[String(c.id)] = String(c.lojaId || ''); });

        // Vendas do mês DESSA loja — infere loja de várias formas
        var vendasMes = vendas.filter(function(v){
            if (!v.data) return false;
            var d = new Date(v.data + 'T12:00:00');
            if (isNaN(d.getTime())) return false;
            if (d.getFullYear() !== hj.getFullYear() || d.getMonth() !== hj.getMonth()) return false;

            // Tenta identificar loja da venda por múltiplas formas
            var lojaVenda = String(v.lojaId || v.loja || '');
            if (!lojaVenda && v.produtoId) {
                lojaVenda = mapaProdLoja[String(v.produtoId)] || '';
            }
            if (!lojaVenda && v.caixaId) {
                lojaVenda = mapaCaixaLoja[String(v.caixaId)] || '';
            }
            return lojaVenda === lid;
        });
        var totalVendasMes = vendasMes.reduce(function(s,v){ return s + (parseInt(v.quantidade) || 1); }, 0);

        // Saldo total dos caixas dessa loja
        var saldoTotal = caixas.filter(function(c){ return String(c.lojaId) === lid; })
            .reduce(function(s,c){ return s + (calcularSaldoCaixa(c.id).saldo || 0); }, 0);

        var pctMeta = meta.unidades > 0 ? Math.min(100, (totalVendasMes / meta.unidades) * 100) : 0;
        var corBarra = pctMeta >= 80 ? '#34d399' : (pctMeta >= 50 ? '#fbbf24' : '#ef4444');
        var faltamVendas = Math.max(0, meta.unidades - totalVendasMes);

        var expandido = !!_opLojasExpandido[lid];
        var prodsMostrar = expandido ? prodsLoja : prodsLoja.slice(0, 3);

        // Valor total em estoque (a preço de venda) — apenas ativos
        var valorEstoque = prodsAtivos.reduce(function(s, p){
            var qtd = _opQtdEstoque(estoque, p.id);
            var venda = parseFloat(p.precoVenda) || 0;
            return s + (qtd * venda);
        }, 0);

        html += '<div style="background:linear-gradient(180deg,rgba(255,255,255,0.02),rgba(255,255,255,0.01));border:1px solid var(--border);border-radius:12px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,0.15);backdrop-filter:blur(20px);">' +
            // Header
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.05);gap:8px;">' +
                '<div style="min-width:0;flex:1;">' +
                    '<div style="font-size:15px;font-weight:800;color:var(--text-main);">🏪 ' + _esc(loja.nome) + '</div>' +
                    '<div style="font-size:10px;color:var(--text-dim);margin-top:2px;">' + prodsAtivos.length + ' produto' + (prodsAtivos.length !== 1 ? 's' : '') + (meta.unidades ? ' · Meta ' + meta.unidades + '/mês' : ' · Sem meta') + '</div>' +
                '</div>' +
                '<div style="text-align:right;display:flex;gap:14px;flex-shrink:0;">' +
                    '<div>' +
                        '<div style="font-size:9px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Saldo</div>' +
                        '<div style="font-size:14px;font-weight:800;color:#34d399;font-family:JetBrains Mono,monospace;">R$ ' + _opLojasFmt(saldoTotal) + '</div>' +
                    '</div>' +
                    '<div onclick="_opLojasToggleVerEstoque(\'' + lid + '\')" style="cursor:pointer;" title="Ver detalhamento do estoque">' +
                        '<div style="font-size:9px;color:#fbbf24;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">Estoque ' + (_opLojasVerEstoque[lid] ? '▾' : '▸') + '</div>' +
                        '<div style="font-size:14px;font-weight:800;color:#fbbf24;font-family:JetBrains Mono,monospace;">R$ ' + _opLojasFmt(valorEstoque) + '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';

        // Detalhamento do estoque (se expandido)
        if (_opLojasVerEstoque[lid] && prodsAtivos.length > 0) {
            var itensEstoque = prodsAtivos.map(function(p){
                var qtdItem = _opQtdEstoque(estoque, p.id);
                var vendaItem = parseFloat(p.precoVenda) || 0;
                var _eI = _estLinha(p.id);
                var _cidI = '';
                return { nome: p.nome + (_cidI ? ' — ' + _cidI : ''), qtd: qtdItem, venda: vendaItem, total: qtdItem * vendaItem };
            }).filter(function(x){ return x.qtd > 0; })
              .sort(function(a,b){ return b.total - a.total; });

            html += '<div style="background:rgba(251,191,36,0.05);border:1px solid rgba(251,191,36,0.20);border-radius:8px;padding:8px 12px;margin-bottom:12px;">' +
                '<div style="font-size:9px;color:#fbbf24;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:6px;">📊 Composição do estoque</div>' +
                itensEstoque.map(function(it){
                    return '<div style="display:grid;grid-template-columns:1fr auto auto auto;gap:8px;font-size:11px;padding:3px 0;">' +
                        '<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-main);">' + _esc(it.nome) + '</div>' +
                        '<div style="font-family:JetBrains Mono,monospace;color:var(--text-dim);">' + it.qtd + 'un</div>' +
                        '<div style="font-family:JetBrains Mono,monospace;color:var(--text-dim);">×R$' + _opLojasFmt(it.venda) + '</div>' +
                        '<div style="font-family:JetBrains Mono,monospace;color:#fbbf24;font-weight:700;text-align:right;min-width:75px;">R$' + _opLojasFmt(it.total) + '</div>' +
                    '</div>';
                }).join('') +
                '<div style="border-top:1px dashed rgba(251,191,36,0.20);margin-top:6px;padding-top:6px;display:flex;justify-content:space-between;font-size:11px;font-weight:800;">' +
                    '<span style="color:#fbbf24;">Total</span>' +
                    '<span style="font-family:JetBrains Mono,monospace;color:#fbbf24;">R$ ' + _opLojasFmt(valorEstoque) + '</span>' +
                '</div>' +
            '</div>';
        }

        html += '' +

            // Bloco produtos
            '<div style="margin-bottom:12px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                    '<div style="font-size:10px;color:' + (mostrarArquivados ? '#7a7a96' : '#a78bfa') + ';text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">' + (mostrarArquivados ? '🗄️ Arquivados (' + prodsArquivados.length + ')' : '📦 Produtos (' + prodsAtivos.length + ')') + '</div>' +
                    (mostrarArquivados
                        ? '<button onclick="_opLojasToggleArquivados(\'' + lid + '\')" style="background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:3px 10px;border-radius:6px;font-family:inherit;font-size:10px;font-weight:700;cursor:pointer;">← Voltar</button>'
                        : '<button onclick="_opLojasAbrirModalProduto(null,\'' + lid + '\')" style="background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:3px 10px;border-radius:6px;font-family:inherit;font-size:10px;font-weight:700;cursor:pointer;">+ Novo</button>'
                    ) +
                '</div>';

        if (prodsLoja.length === 0) {
            html += '<div style="font-size:11px;color:var(--text-dim);font-style:italic;padding:8px;text-align:center;">' + (mostrarArquivados ? 'Sem produtos arquivados' : 'Sem produtos cadastrados') + '</div>';
        } else {
            // Cabeçalho de colunas
            html += '<div style="display:grid;grid-template-columns:1fr 62px 62px 62px 46px 24px 24px;gap:4px;padding:0 8px 4px;font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;font-weight:700;">' +
                '<div>Produto</div>' +
                '<div style="text-align:right;">Custo</div>' +
                '<div style="text-align:right;">Venda</div>' +
                '<div style="text-align:right;">Lucro</div>' +
                '<div style="text-align:right;">Mrg</div>' +
                '<div></div>' +
                '<div></div>' +
            '</div>';
            prodsMostrar.forEach(function(p){
                var qtd = _opQtdEstoque(estoque, p.id);
                var custoCompra = parseFloat(p.precoCusto) || 0;
                // Custos adicionais: podem ser objeto {nome:valor} ou array
                var custosAdic = 0;
                if (p.custos) {
                    if (Array.isArray(p.custos)) {
                        custosAdic = p.custos.reduce(function(s,c){ return s + (parseFloat(c.valor) || 0); }, 0);
                    } else {
                        custosAdic = Object.values(p.custos).reduce(function(s,v){ return s + (parseFloat(v) || 0); }, 0);
                    }
                }
                var custoReal = custoCompra + custosAdic;
                var venda = parseFloat(p.precoVenda) || 0;
                var lucro = venda - custoReal;
                var margem = venda > 0 ? (lucro / venda * 100) : 0;
                var corMrg = margem >= 30 ? '#34d399' : (margem >= 15 ? '#fbbf24' : '#ef4444');
                var corLuc = lucro >= 0 ? '#34d399' : '#ef4444';

                html += '<div style="display:grid;grid-template-columns:1fr 62px 62px 62px 46px 24px 24px;gap:4px;align-items:center;padding:6px 8px;background:rgba(255,255,255,0.015);border:1px solid rgba(255,255,255,0.03);border-radius:6px;font-size:11px;margin-bottom:3px;' + (p.arquivado ? 'opacity:0.55;' : '') + '">' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;">' + _esc(p.nome) + (qtd > 0 ? ' <span style="color:var(--text-dim);font-size:10px;">(' + qtd + 'un)</span>' : '') + '</div>' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="text-align:right;font-family:JetBrains Mono,monospace;color:#f97316;cursor:pointer;" title="Custo real (compra + custos adicionais)">R$' + _opLojasFmt(custoReal) + '</div>' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="text-align:right;font-family:JetBrains Mono,monospace;color:#3b82f6;font-weight:700;cursor:pointer;" title="Preço de venda">R$' + _opLojasFmt(venda) + '</div>' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="text-align:right;font-family:JetBrains Mono,monospace;color:' + corLuc + ';font-weight:800;cursor:pointer;" title="Lucro por unidade">R$' + _opLojasFmt(lucro) + '</div>' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="text-align:right;font-family:JetBrains Mono,monospace;color:' + corMrg + ';font-weight:700;font-size:10px;cursor:pointer;" title="Margem">' + margem.toFixed(0) + '%</div>' +
                    '<div onclick="abrirModalEdicao(' + p.id + ')" style="text-align:center;color:var(--text-dim);font-size:12px;cursor:pointer;" title="Editar">✏️</div>' +
                    (p.arquivado
                        ? '<div onclick="_opLojasRestaurarProduto(' + p.id + ')" style="text-align:center;color:#34d399;font-size:12px;cursor:pointer;" title="Restaurar">↺</div>'
                        : '<div onclick="_opLojasArquivarProduto(' + p.id + ')" style="text-align:center;color:var(--text-dim);font-size:12px;cursor:pointer;" title="Arquivar">🗑️</div>'
                    ) +
                '</div>';
                html += _opLinhaVariacoes(p.id);
            });

            if (prodsLoja.length > 3) {
                html += '<div style="text-align:center;margin-top:4px;">' +
                    '<button onclick="_opLojasToggleExpandir(\'' + lid + '\')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;padding:4px 10px;">' +
                    (expandido ? '▾ Recolher' : '▸ Ver mais ' + (prodsLoja.length - 3)) +
                    '</button>' +
                '</div>';
            }
        }

        // Link para ver arquivados (só mostra se não está em modo arquivados E existe algum arquivado)
        if (!mostrarArquivados && prodsArquivados.length > 0) {
            html += '<div style="text-align:center;margin-top:6px;padding-top:6px;border-top:1px dashed rgba(255,255,255,0.05);">' +
                '<button onclick="_opLojasToggleArquivados(\'' + lid + '\')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;padding:2px 8px;">🗄️ Ver ' + prodsArquivados.length + ' arquivado' + (prodsArquivados.length > 1 ? 's' : '') + '</button>' +
            '</div>';
        }

        html += '</div>'; // fim produtos

        // Bloco meta
        html += '<div>' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
                    '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">🎯 Meta do mês</div>' +
                    '<button onclick="_opLojasAbrirModalMeta(\'' + lid + '\')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;padding:0;">✏️ editar</button>' +
                '</div>';

        if (!meta.unidades) {
            html += '<div style="font-size:11px;color:var(--text-dim);font-style:italic;padding:8px;text-align:center;">Nenhuma meta definida <button onclick="_opLojasAbrirModalMeta(\'' + lid + '\')" style="background:none;border:none;color:#a78bfa;cursor:pointer;font-family:inherit;font-size:11px;font-weight:600;text-decoration:underline;padding:0;">definir</button></div>';
        } else {
            html += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">' +
                    '<div style="flex:1;height:6px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                        '<div style="height:100%;background:' + corBarra + ';border-radius:99px;width:' + pctMeta + '%;transition:width 0.3s;box-shadow:0 0 12px ' + corBarra + '80;"></div>' +
                    '</div>' +
                    '<div style="font-size:11px;color:' + corBarra + ';font-family:JetBrains Mono,monospace;font-weight:800;min-width:36px;text-align:right;">' + pctMeta.toFixed(0) + '%</div>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;font-size:10px;color:var(--text-muted);font-family:JetBrains Mono,monospace;">' +
                    '<span>' + totalVendasMes + ' de ' + meta.unidades + ' vendas</span>' +
                    (faltamVendas > 0
                        ? '<span>Falta: ' + faltamVendas + ' · ' + diasRestantes + ' dias</span>'
                        : '<span style="color:#34d399;font-weight:700;">✓ Meta atingida</span>'
                    ) +
                '</div>';
        }
        html += '</div>'; // fim meta

        // ═════ BLOCO PRÓXIMA COMPRA ═════
        var proximasCompras = _ler('proximas-compras') || {};
        var pc = proximasCompras[lid];

        // Somar vendas totais da loja no mês corrente (para "acumulado")
        var faturamentoMes = vendasMes.reduce(function(s, v){
            var preco = parseFloat(v.precoFinal) || 0;
            var q = parseInt(v.quantidade) || 1;
            return s + (preco * q);
        }, 0);

        html += '<div style="margin-top:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.05);">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
                '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;">🛍️ Próxima compra</div>' +
                (pc
                    ? '<button onclick="_opLojasAbrirModalCompra(\'' + lid + '\')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;padding:0;">✏️ editar</button>'
                    : '<button onclick="_opLojasAbrirModalCompra(\'' + lid + '\')" style="background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:3px 10px;border-radius:6px;font-family:inherit;font-size:10px;font-weight:700;cursor:pointer;">+ Programar</button>'
                ) +
            '</div>';

        if (!pc) {
            html += '<div style="font-size:11px;color:var(--text-dim);font-style:italic;padding:6px 0;text-align:center;">Nenhuma compra programada</div>';
        } else {
            var custoAlvo = parseFloat(pc.custoTotal) || 0;
            var tenho = saldoTotal; // já tem = saldo em caixa
            var pctCompra = custoAlvo > 0 ? Math.min(100, (tenho / custoAlvo) * 100) : 0;
            var podeComprar = tenho >= custoAlvo;
            var falta = Math.max(0, custoAlvo - tenho);
            var corBarra2 = podeComprar ? '#34d399' : (pctCompra >= 50 ? '#fbbf24' : '#a78bfa');

            html += '<div style="background:rgba(139,92,246,0.05);border:1px solid rgba(139,92,246,0.20);border-radius:8px;padding:10px 12px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:11px;">' +
                    '<div style="color:var(--text-main);font-weight:700;">' + _esc(pc.produto || 'Compra') + (pc.unidades ? ' · ' + pc.unidades + 'un' : '') + '</div>' +
                    (pc.fornecedor ? '<div style="color:var(--text-dim);font-size:10px;">' + _esc(pc.fornecedor) + '</div>' : '') +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;">' +
                    '<div style="flex:1;height:6px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                        '<div style="height:100%;background:' + corBarra2 + ';border-radius:99px;width:' + pctCompra + '%;transition:width 0.3s;box-shadow:0 0 12px ' + corBarra2 + '80;"></div>' +
                    '</div>' +
                    '<div style="font-size:11px;color:' + corBarra2 + ';font-family:JetBrains Mono,monospace;font-weight:800;min-width:36px;text-align:right;">' + pctCompra.toFixed(0) + '%</div>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;font-size:10px;font-family:JetBrains Mono,monospace;">' +
                    '<span style="color:var(--text-muted);">Preciso: <strong style="color:#f97316;">R$ ' + _opLojasFmt(custoAlvo) + '</strong></span>' +
                    '<span style="color:var(--text-muted);">Tenho: <strong style="color:#34d399;">R$ ' + _opLojasFmt(tenho) + '</strong></span>' +
                '</div>' +
                (podeComprar
                    ? '<div style="text-align:center;margin-top:6px;padding:6px;background:rgba(52,211,153,0.10);border:1px solid rgba(52,211,153,0.30);border-radius:6px;color:#34d399;font-size:11px;font-weight:800;">✅ Pode comprar!</div>'
                    : '<div style="text-align:center;margin-top:6px;padding:6px;color:#a78bfa;font-size:11px;font-weight:700;">Falta R$ ' + _opLojasFmt(falta) + '</div>'
                ) +
            '</div>';
        }

        html += '</div>'; // fim próxima compra

        html += '</div>'; // fim card
    });
    html += '</div>';

    el.innerHTML = html;
}
// Estoque unificado: cores/variações e cidades embaixo do produto no card da loja
function _opLinhaVariacoes(prodId) {
    var e = _estLinha(prodId);
    if (!e || !e.gerenciado) return '';
    var partes = [];
    var cores = e.cores || {};
    var nomes = Object.keys(cores);
    if (nomes.length) {
        nomes.forEach(function(n){
            var c = cores[n] || {};
            var cid = '';
            partes.push('<span style="display:inline-flex;align-items:center;gap:4px;margin:2px 8px 0 0;"><span style="width:8px;height:8px;border-radius:50%;background:' + (c.hex || '#94a3b8') + ';display:inline-block;"></span>' +
                _esc(n) + ' <strong style="color:var(--text-main);">' + (c.quantidade || 0) + '</strong>' + (cid ? ' <span style="color:var(--text-dim);">(' + _esc(cid) + ')</span>' : '') + '</span>');
        });
    } else {
        if ((parseInt(e.quantidade) || 0) > 0) partes.push('<span style="margin:2px 8px 0 0;">Sem cor <strong style="color:var(--text-main);">' + (parseInt(e.quantidade) || 0) + '</strong></span>');
    }
    if (!partes.length) return '';
    return '<div style="font-size:10px;color:var(--text-muted);padding:0 8px 6px 12px;margin-top:-1px;display:flex;flex-wrap:wrap;">' + partes.join('') + '</div>';
}
function _opLojasToggleExpandir(lid) {
    _opLojasExpandido[lid] = !_opLojasExpandido[lid];
    _opRenderLojas();
}
function _opLojasToggleArquivados(lid) {
    _opLojasVerArquivados[lid] = !_opLojasVerArquivados[lid];
    _opLojasExpandido[lid] = false; // reset expandido
    _opRenderLojas();
}
function _opLojasToggleVerEstoque(lid) {
    _opLojasVerEstoque[lid] = !_opLojasVerEstoque[lid];
    _opRenderLojas();
}
async function _opLojasArquivarProduto(prodId) {
    if (!confirm('Arquivar este produto? Ele some da lista mas o histórico fica preservado. Você pode restaurar depois em "Ver arquivados".')) return;
    var produtos = _ler('produtos') || [];
    var p = produtos.find(function(x){ return x.id === prodId; });
    if (!p) return;
    p.arquivado = true;
    p.arquivadoEm = new Date().toISOString();
    try {
        await _salvar('produtos', produtos);
        _opRenderLojas();
    } catch(err) { alert('Erro: ' + err.message); }
}
async function _opLojasRestaurarProduto(prodId) {
    if (!confirm('Restaurar este produto? Ele voltará à lista ativa.')) return;
    var produtos = _ler('produtos') || [];
    var p = produtos.find(function(x){ return x.id === prodId; });
    if (!p) return;
    delete p.arquivado;
    delete p.arquivadoEm;
    try {
        await _salvar('produtos', produtos);
        _opRenderLojas();
    } catch(err) { alert('Erro: ' + err.message); }
}
function _opLojasFmt(v) {
    return (parseFloat(v) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
}
function _opLojasMesLabel(mesKey) {
    var meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    var p = mesKey.split('-');
    return meses[parseInt(p[1]) - 1] + '/' + p[0].slice(2);
}
// ─── Modal Novo Produto (completo) ───
// Reusa exatamente a estrutura do modal de edição (ep-*) mas para criar novo
function _opLojasAbrirModalProduto(prodId, lojaIdPreset) {
    // Se é edição: chama o modal de edição já existente (completo)
    if (prodId) {
        if (typeof abrirModalEdicao === 'function') abrirModalEdicao(prodId);
        return;
    }

    // Novo produto: cria produto placeholder e abre modal de edição
    var lojas = _ler('lojas') || [];
    var produtos = _ler('produtos') || [];
    var estoque = { ...(_ler('estoque') || {}) };

    var lid = String(lojaIdPreset || (lojas[0] && lojas[0].id) || '');
    var novoId = Date.now() + Math.floor(Math.random() * 1000);
    var novoProduto = {
        id: novoId,
        nome: 'Novo produto',
        loja: lid,
        data: _hojeLocal(),
        quantidade: 0,
        precoCusto: 0,
        precoVenda: 0,
        comissao: 0, desconto: 0, playbook: '',
        sociedade: 'solo', nomeSocio: '', percentualSocio: 50,
        meuEstoquePct: 100, meuLucroPct: 100,
        custos: {}, cores: [], foto: null
    };
    produtos.push(novoProduto);
    estoque[novoId] = { quantidade: 0, historico: [] };

    _salvar('produtos', produtos).then(function(){
        _salvar('estoque', estoque);
        // Abre modal completo pra editar/preencher
        if (typeof abrirModalEdicao === 'function') abrirModalEdicao(novoId);
    }).catch(function(err){ alert('Erro ao criar produto: ' + err.message); });
}
// ─── Modal Meta ───
function _opLojasAbrirModalMeta(lojaId) {
    var metas = _ler('metas-lojas') || {};
    var meta = metas[lojaId] || { unidades: 0, faturamento: 0, lucro: 0 };
    var lojas = _ler('lojas') || [];
    var lojaNome = lojas[lojaId] ? lojas[lojaId].nome : '';

    var prev = document.getElementById('op-meta-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'op-meta-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:420px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ META · ' + _esc(lojaNome).toUpperCase() + '</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">Meta mensal</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'op-meta-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +
            '<div class="form-group" style="margin-bottom:14px;"><label>Meta de vendas por mês *</label>' +
                '<input type="number" id="op-meta-unidades" value="' + (meta.unidades || '') + '" min="0" step="1" placeholder="Ex: 15" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;width:100%;font-weight:700;font-size:16px;text-align:center;">' +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'op-meta-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_opLojasSalvarMeta(\'' + lojaId + '\')" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('op-meta-unidades')?.focus(); }, 100);
}
async function _opLojasSalvarMeta(lojaId) {
    var unidades = parseInt(document.getElementById('op-meta-unidades').value) || 0;
    var metas = { ...(_ler('metas-lojas') || {}) };
    metas[lojaId] = { ...(metas[lojaId] || {}), unidades: unidades };
    try {
        await _salvar('metas-lojas', metas);
        document.getElementById('op-meta-modal')?.remove();
        _opRenderLojas();
    } catch(err) { alert('Erro ao salvar: ' + err.message); }
}
// ─── Modal Próxima Compra ───
function _opLojasAbrirModalCompra(lojaId) {
    var proximasCompras = _ler('proximas-compras') || {};
    var pc = proximasCompras[lojaId] || {};
    var lojas = _ler('lojas') || [];
    var lojaNome = lojas[lojaId] ? lojas[lojaId].nome : '';

    var prev = document.getElementById('op-compra-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'op-compra-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:460px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ PRÓXIMA COMPRA · ' + _esc(lojaNome).toUpperCase() + '</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">' + (pc.produto ? 'Editar' : 'Programar compra') + '</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'op-compra-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:10px;"><label>Produto/Descrição *</label>' +
                '<input type="text" id="op-compra-produto" value="' + _esc(pc.produto || '') + '" placeholder="Ex: 5x Scooter A16" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
                '<div class="form-group" style="margin:0;"><label>Unidades</label>' +
                    '<input type="number" id="op-compra-un" value="' + (pc.unidades || '') + '" min="1" step="1" placeholder="0" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;width:100%;font-weight:700;"></div>' +
                '<div class="form-group" style="margin:0;"><label>Custo total (R$) *</label>' +
                    '<input type="number" id="op-compra-custo" value="' + (pc.custoTotal || '') + '" step="0.01" min="0" placeholder="0" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;width:100%;font-weight:700;"></div>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:16px;"><label>Fornecedor (opcional)</label>' +
                '<input type="text" id="op-compra-forn" value="' + _esc(pc.fornecedor || '') + '" placeholder="Ex: Fornecedor X" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                (pc.produto ? '<button onclick="_opLojasExcluirCompra(\'' + lojaId + '\')" style="background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.30);color:#ef4444;padding:11px 14px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;">Excluir</button>' : '') +
                '<button onclick="document.getElementById(\'op-compra-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_opLojasSalvarCompra(\'' + lojaId + '\')" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('op-compra-produto')?.focus(); }, 100);
}
async function _opLojasSalvarCompra(lojaId) {
    var produto = document.getElementById('op-compra-produto').value.trim();
    var unidades = parseInt(document.getElementById('op-compra-un').value) || 0;
    var custoTotal = parseFloat(document.getElementById('op-compra-custo').value) || 0;
    var fornecedor = document.getElementById('op-compra-forn').value.trim();

    if (!produto) { alert('Informe o produto/descrição'); return; }
    if (custoTotal <= 0) { alert('Informe o custo total'); return; }

    var proximasCompras = { ...(_ler('proximas-compras') || {}) };
    proximasCompras[lojaId] = {
        produto: produto,
        unidades: unidades,
        custoTotal: custoTotal,
        fornecedor: fornecedor,
        atualizadoEm: new Date().toISOString()
    };
    try {
        await _salvar('proximas-compras', proximasCompras);
        document.getElementById('op-compra-modal')?.remove();
        _opRenderLojas();
    } catch(err) { alert('Erro ao salvar: ' + err.message); }
}
async function _opLojasExcluirCompra(lojaId) {
    if (!confirm('Remover essa compra programada?')) return;
    var proximasCompras = { ...(_ler('proximas-compras') || {}) };
    delete proximasCompras[lojaId];
    try {
        await _salvar('proximas-compras', proximasCompras);
        document.getElementById('op-compra-modal')?.remove();
        _opRenderLojas();
    } catch(err) { alert('Erro: ' + err.message); }
}
