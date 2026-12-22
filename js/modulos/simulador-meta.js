// Simulador de meta por produto

// ── Pagar conta pessoal ───────────────────────────
// ═══════════════════════════════════════════════════════
// SIMULADOR DE META DE VENDAS (aba Pessoal)
// ═══════════════════════════════════════════════════════

function abrirSimuladorMeta() {
    const mesAtual  = new Date().toISOString().slice(0, 7);
    const caixas    = _ler('fin-caixas') || [];
    const pessoal   = caixas.find(function(c) { return c.tipo === '_pessoal'; });
    const produtos  = _ler('produtos')  || [];
    const estoque   = _ler('estoque')   || {};
    const lojas     = _ler('lojas')     || [];
    const lojaMap   = {};
    lojas.forEach(function(l){ lojaMap[l.id] = l.nome; });

    // Calcular totais automáticos
    const contasMesPend  = (_ler('contas-mes') || []).filter(function(c){ return c.tipo==='pessoal' && c.mes===mesAtual && !c.paga; });
    const obrigPend      = (_ler('fin-obrigacoes') || []).filter(function(o){ return o.pessoaTipo==='fisica' && o.status!=='quitado' && (o.vencimento||'').slice(0,7)===mesAtual; });
    const parcelasPend   = pessoal ? (_ler('fin-parcelas') || []).filter(function(p){ return p.caixaId==pessoal.id && p.mesParcela===mesAtual && !p.paga; }) : [];
    const totalContasAuto= contasMesPend.reduce(function(s,c){ return s+(c.valor||0); },0)
                         + obrigPend.reduce(function(s,o){ return s+Math.max((o.valor||0)-(o.pago||0),0); },0)
                         + parcelasPend.reduce(function(s,p){ return s+(p.valor||0); },0);
    const saldoAutoAtual = pessoal ? calcularSaldoCaixa(pessoal.id).saldo : 0;

    // Produtos com estoque
    const prodComEstoque = produtos.filter(function(p){
        return ((estoque[String(p.id)] || estoque[p.id] || {}).quantidade || 0) > 0 && (p.precoVenda||0) > 0;
    });

    // HTML do modal
    var m = document.getElementById('modal-simulador');
    if (m) m.remove();
    m = document.createElement('div');
    m.id = 'modal-simulador';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.75);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;';

    var htmlProds = prodComEstoque.length ? prodComEstoque.map(function(p) {
        var qtdEst   = (estoque[String(p.id)] || estoque[p.id] || {}).quantidade || 0;
        var lucroU      = (p.precoVenda||0) - (p.precoCusto||0)
                     - Object.values(p.custos||{}).reduce(function(s,v){ return s+(parseFloat(v)||0); },0)
                     - (parseFloat(p.comissao)||0);
        var meuLucPct   = parseFloat(p.meuLucroPct ?? 100) / 100;
        var meuLucroU   = lucroU * meuLucPct;
        var plU         = Math.max(meuLucroU * 0.30, 0);
        var loja     = lojaMap[p.loja||p.lojaId] || '';
        return '<div class="sim-row" style="display:flex;align-items:center;gap:8px;padding:9px 10px;background:var(--bg-hover);border-radius:9px;margin-bottom:5px;">' +
            '<div style="flex:1;min-width:0;">' +
                '<div style="font-size:12px;font-weight:700;color:var(--text-main);">' + p.nome + (loja ? ' <span style="font-size:10px;color:var(--text-dim);font-weight:400;">· ' + loja + '</span>' : '') + '</div>' +
                '<div style="font-size:10px;color:#ffc107;font-weight:600;margin-top:1px;">💰 R$ ' + plU.toFixed(0) + ' pró-lab/un &nbsp;·&nbsp; <span style="color:var(--text-dim);">est. ' + qtdEst + '</span></div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">' +
                '<button onclick="simAjustarQty(this,-1,' + qtdEst + ')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:16px;font-family:inherit;">−</button>' +
                '<input type="number" class="sim-qty" data-id="' + p.id + '" data-pl="' + plU.toFixed(4) + '" data-est="' + qtdEst + '" data-nome="' + p.nome.replace(/"/g,"&quot;") + '" value="0" min="0" max="' + qtdEst + '" oninput="simAtualizar()" style="width:44px;text-align:center;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:4px;border-radius:6px;font-family:inherit;font-size:13px;font-weight:700;">' +
                '<button onclick="simAjustarQty(this,+1,' + qtdEst + ')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:16px;font-family:inherit;">+</button>' +
            '</div>' +
        '</div>';
    }).join('') : '<div style="text-align:center;color:var(--text-dim);padding:20px 0;font-size:12px;">Nenhum produto com estoque disponível</div>';

    m.innerHTML =
        '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:20px;width:100%;max-width:520px;margin:auto;">' +
            // Header
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
                '<div style="font-size:15px;font-weight:800;color:var(--purple-light);">🎯 Simulador de Meta de Vendas</div>' +
                '<button onclick="document.getElementById(\x27modal-simulador\x27).remove()" style="background:none;border:none;color:var(--text-dim);font-size:20px;cursor:pointer;line-height:1;">✕</button>' +
            '</div>' +
            // Configuração: total contas / já tenho / falta
            '<div style="background:rgba(124,58,237,0.07);border:1px solid rgba(124,58,237,0.2);border-radius:10px;padding:12px;margin-bottom:14px;">' +
                '<div style="font-size:10px;color:var(--purple-light);font-weight:700;text-transform:uppercase;margin-bottom:10px;">⚙️ Configure os valores</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px;">' +
                    '<div>' +
                        '<div style="font-size:10px;color:var(--text-dim);margin-bottom:4px;">Total de contas</div>' +
                        '<div style="display:flex;align-items:center;gap:4px;">' +
                            '<span style="font-size:11px;color:var(--text-dim);">R$</span>' +
                            '<input type="number" id="sim-total-contas" value="' + totalContasAuto.toFixed(0) + '" min="0" step="10" oninput="simAtualizar()" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px 8px;border-radius:7px;font-family:inherit;font-size:14px;font-weight:700;">' +
                        '</div>' +
                        '<div style="font-size:9px;color:var(--text-dim);margin-top:2px;">auto: R$ ' + totalContasAuto.toFixed(0) + ' · <button onclick="document.getElementById(\x27sim-total-contas\x27).value=' + totalContasAuto.toFixed(0) + ';simAtualizar()" style="background:none;border:none;color:var(--purple-light);cursor:pointer;font-size:9px;font-family:inherit;padding:0;">usar auto</button></div>' +
                    '</div>' +
                    '<div>' +
                        '<div style="font-size:10px;color:var(--text-dim);margin-bottom:4px;">Já tenho disponível</div>' +
                        '<div style="display:flex;align-items:center;gap:4px;">' +
                            '<span style="font-size:11px;color:var(--text-dim);">R$</span>' +
                            '<input type="number" id="sim-ja-tenho" value="' + Math.max(saldoAutoAtual,0).toFixed(0) + '" min="0" step="10" oninput="simAtualizar()" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px 8px;border-radius:7px;font-family:inherit;font-size:14px;font-weight:700;">' +
                        '</div>' +
                        '<div style="font-size:9px;color:var(--text-dim);margin-top:2px;">saldo atual: R$ ' + Math.max(saldoAutoAtual,0).toFixed(0) + ' · <button onclick="document.getElementById(\x27sim-ja-tenho\x27).value=' + Math.max(saldoAutoAtual,0).toFixed(0) + ';simAtualizar()" style="background:none;border:none;color:var(--purple-light);cursor:pointer;font-size:9px;font-family:inherit;padding:0;">usar saldo</button></div>' +
                    '</div>' +
                '</div>' +
                // Barra de falta
                '<div id="sim-falta-wrap" style="background:var(--bg-surface);border-radius:8px;padding:8px;text-align:center;">' +
                    '<div style="font-size:10px;color:var(--text-dim);">Falta gerar de pró-labore</div>' +
                    '<div id="sim-falta-valor" style="font-size:22px;font-weight:900;color:var(--red);font-family:JetBrains Mono,monospace;">R$ 0</div>' +
                '</div>' +
            '</div>' +
            // Lista de produtos
            '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;font-weight:700;margin-bottom:8px;">📦 Selecione produtos e quantidades</div>' +
            '<div style="max-height:280px;overflow-y:auto;margin-bottom:12px;">' + htmlProds + '</div>' +
            // Termômetro em tempo real
            '<div id="sim-termometro" style="display:none;">' +
                '<div style="height:1px;background:var(--border);margin-bottom:10px;"></div>' +
                '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;font-weight:700;margin-bottom:6px;">📊 Progresso da meta</div>' +
                '<div style="background:var(--bg-hover);border-radius:8px;height:12px;overflow:hidden;margin-bottom:6px;">' +
                    '<div id="sim-barra" style="height:100%;border-radius:8px;background:var(--green);transition:width 0.3s,background 0.3s;width:0%;"></div>' +
                '</div>' +
                '<div id="sim-linhas" style="margin-bottom:8px;"></div>' +
                '<div id="sim-total-box" style="background:rgba(124,58,237,0.08);border:1px solid rgba(124,58,237,0.2);border-radius:8px;padding:10px;display:grid;grid-template-columns:1fr 1fr;gap:8px;text-align:center;">' +
                    '<div><div style="font-size:9px;color:var(--text-dim);">Pró-labore simulado</div><div id="sim-pl-total" style="font-size:18px;font-weight:800;color:#ffc107;">R$ 0</div></div>' +
                    '<div><div id="sim-falta-label" style="font-size:9px;color:var(--text-dim);">Ainda falta</div><div id="sim-falta-restante" style="font-size:18px;font-weight:800;color:var(--red);">R$ 0</div></div>' +
                '</div>' +
                '<div id="sim-msg-meta" style="display:none;text-align:center;font-size:12px;font-weight:700;color:var(--green);margin-top:6px;"></div>' +
            '</div>' +
        '</div>';

    document.body.appendChild(m);
    simAtualizar();
}
function simAjustarQty(btn, delta, max) {
    var input = btn.parentElement.querySelector('.sim-qty');
    if (!input) return;
    var val = (parseInt(input.value) || 0) + delta;
    input.value = Math.max(0, Math.min(max, val));
    simAtualizar();
}
function simAtualizar() {
    var totalContas = parseFloat(document.getElementById('sim-total-contas')?.value) || 0;
    var jaTenho     = parseFloat(document.getElementById('sim-ja-tenho')?.value)     || 0;
    var faltaBase   = Math.max(totalContas - jaTenho, 0);

    // Atualizar bloco "falta gerar"
    var elFalta = document.getElementById('sim-falta-valor');
    if (elFalta) {
        elFalta.textContent = 'R$ ' + faltaBase.toFixed(0);
        elFalta.style.color = faltaBase <= 0 ? 'var(--green)' : 'var(--red)';
    }

    // Calcular pró-labore total simulado
    var totalPL   = 0;
    var linhas    = [];
    var semEstoque= false;
    document.querySelectorAll('#modal-simulador .sim-qty').forEach(function(inp) {
        var qty = parseInt(inp.value) || 0;
        if (qty <= 0) return;
        var pl   = parseFloat(inp.dataset.pl)   || 0;
        var est  = parseInt(inp.dataset.est)    || 0;
        var nome = inp.dataset.nome             || 'Produto';
        if (qty > est) semEstoque = true;
        var plT  = pl * qty;
        totalPL += plT;
        linhas.push({ nome, qty, pl, plT, est });
    });

    var termometro = document.getElementById('sim-termometro');
    if (!termometro) return;

    if (!linhas.length) {
        termometro.style.display = 'none';
        return;
    }
    termometro.style.display = 'block';

    var faltaRestante = Math.max(faltaBase - totalPL, 0);
    var sobra         = Math.max(totalPL - faltaBase, 0);
    var pct           = faltaBase > 0 ? Math.min((totalPL / faltaBase) * 100, 100) : 100;
    var corBarra      = pct >= 100 ? 'var(--green)' : pct >= 60 ? '#ffc107' : 'var(--red)';

    // Barra
    var barra = document.getElementById('sim-barra');
    if (barra) { barra.style.width = pct.toFixed(0) + '%'; barra.style.background = corBarra; }

    // Linhas por produto
    var elLinhas = document.getElementById('sim-linhas');
    if (elLinhas) {
        elLinhas.innerHTML = linhas.map(function(l) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;padding:4px 6px;background:var(--bg-hover);border-radius:6px;margin-bottom:3px;">' +
                '<span style="color:var(--text-main);font-weight:600;">' + l.qty + 'x ' + l.nome + (l.qty > l.est ? ' <span style="color:var(--red);">⚠️ acima estoque</span>' : '') + '</span>' +
                '<span style="color:#ffc107;font-weight:700;">+R$ ' + l.plT.toFixed(0) + '</span>' +
            '</div>';
        }).join('');
    }

    // Totais
    var elPLTotal = document.getElementById('sim-pl-total');
    if (elPLTotal) elPLTotal.textContent = 'R$ ' + totalPL.toFixed(0);

    var elFaltaLabel = document.getElementById('sim-falta-label');
    var elFaltaRest  = document.getElementById('sim-falta-restante');
    if (faltaRestante <= 0) {
        if (elFaltaLabel) elFaltaLabel.textContent = '✅ Sobra';
        if (elFaltaRest) { elFaltaRest.textContent = 'R$ ' + sobra.toFixed(0); elFaltaRest.style.color = 'var(--green)'; }
    } else {
        if (elFaltaLabel) elFaltaLabel.textContent = 'Ainda falta';
        if (elFaltaRest) { elFaltaRest.textContent = 'R$ ' + faltaRestante.toFixed(0); elFaltaRest.style.color = 'var(--red)'; }
    }

    // Mensagem de meta
    var elMsg = document.getElementById('sim-msg-meta');
    if (elMsg) {
        if (faltaRestante <= 0) {
            elMsg.style.display = 'block';
            elMsg.innerHTML = '🎉 Meta atingida! ' + (sobra > 0 ? 'Sobra R$ ' + sobra.toFixed(0) + ' no bolso.' : 'Exato!') + (semEstoque ? '<br><span style="color:var(--red);font-size:10px;">⚠️ Verifique o estoque — algum produto está acima do disponível</span>' : '');
        } else {
            elMsg.style.display = semEstoque ? 'block' : 'none';
            elMsg.innerHTML = semEstoque ? '<span style="color:var(--red);">⚠️ Quantidade acima do estoque em algum produto</span>' : '';
        }
    }
}
