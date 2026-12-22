// Caixa pessoal e fundo de reserva

// ═══════════════════════════════════════════════════
// CAIXAS ESPECIAIS — Pessoal & Fundo de Reserva
// ═══════════════════════════════════════════════════

async function garantirCaixasEspeciais() {
    const contas  = [...(_ler('fin-contas') || [])];
    const caixas  = [...(_ler('fin-caixas') || [])];
    let mudouContas = false, mudouCaixas = false;

    let contaPessoal = contas.find(c => c.tipo === '_pessoal');
    if (!contaPessoal) {
        contaPessoal = { id: 900000001, nome: 'Conta Pessoal', tipo: '_pessoal', saldoInicial: 0, criadoEm: new Date().toLocaleDateString('pt-BR') };
        contas.push(contaPessoal);
        mudouContas = true;
    }
    if (!caixas.find(c => c.tipo === '_pessoal')) {
        caixas.push({ id: 900000002, nome: '💜 Caixa Pessoal', contaId: contaPessoal.id, tipo: '_pessoal', saldoInicial: 0, saldoMinimo: 0, criadoEm: new Date().toLocaleDateString('pt-BR') });
        mudouCaixas = true;
    }
    if (!caixas.find(c => c.tipo === '_reserva')) {
        caixas.push({ id: 900000003, nome: '🛡️ Fundo de Reserva', contaId: contaPessoal.id, tipo: '_reserva', saldoInicial: 0, saldoMinimo: 0, metaReserva: 10000, criadoEm: new Date().toLocaleDateString('pt-BR') });
        mudouCaixas = true;
    }
    if (mudouContas) await _salvar('fin-contas', contas);
    if (mudouCaixas) await _salvar('fin-caixas', caixas);
    return {
        caixaPessoal: caixas.find(c => c.tipo === '_pessoal'),
        caixaReserva: caixas.find(c => c.tipo === '_reserva'),
    };
}
async function sacarPessoal() {
    const { caixaPessoal } = await garantirCaixasEspeciais();
    if (!caixaPessoal) return;
    const s = calcularSaldoCaixa(caixaPessoal.id);

    const categorias = ['🍔 Alimentação','🚗 Transporte','🏠 Moradia','🎮 Lazer','👕 Roupas','💊 Saúde','📚 Educação','🛍️ Compra wishlist','📝 Outro'];
    const catStr = categorias.map((c,i) => `${i+1}. ${c}`).join('\n');
    const valStr = prompt(`💜 Caixa Pessoal — Saldo: R$ ${s.saldo.toFixed(2)}\n\nValor do saque:`);
    if (!valStr) return;
    const val = parseFloat(valStr);
    if (isNaN(val) || val <= 0) return;
    if (val > s.saldo) { alert(`Saldo insuficiente. Disponível: R$ ${s.saldo.toFixed(2)}`); return; }

    const catIdx = prompt(`Categoria do gasto:\n${catStr}\n\nDigite o número:`);
    const cat = categorias[parseInt(catIdx)-1] || '📝 Outro';
    const desc = prompt('Descrição (opcional):') || cat;

    const movs = [...(_ler('fin-movs') || [])];
    movs.push({ id: Date.now(), tipo:'saida', caixaId: caixaPessoal.id, valor: val, categoria:'pessoal_'+cat.split(' ')[1]?.toLowerCase(), data: _hojeLocal(), descricao:`${cat} — ${desc}`, criadoEm: new Date().toISOString() });
    await _salvar('fin-movs', movs);
    renderContasList();
    mostrarMensagem('msg-fin-caixa', `✓ Saque de R$ ${val} registrado em ${cat}`, 'success');
}
async function definirMetaReserva() {
    const { caixaReserva } = await garantirCaixasEspeciais();
    if (!caixaReserva) return;
    const novaStr = prompt(`🛡️ Fundo de Reserva\nMeta atual: R$ ${(caixaReserva.metaReserva||0).toFixed(2)}\n\nNova meta (R$):`);
    if (!novaStr) return;
    const nova = parseFloat(novaStr);
    if (isNaN(nova)) return;
    const caixas = [...(_ler('fin-caixas') || [])];
    const idx = caixas.findIndex(c => c.id === caixaReserva.id);
    if (idx !== -1) { caixas[idx].metaReserva = nova; await _salvar('fin-caixas', caixas); }
    renderContasList();
}
// ─── Aporte e edição dos caixas especiais ────────────
async function aportarCaixaEspecial(tipo) {
    const caixas      = _ler('fin-caixas') || [];
    const caixaEsp    = caixas.find(c => c.tipo === (tipo === 'pessoal' ? '_pessoal' : '_reserva'));
    if (!caixaEsp) return;

    const nomeLabel = tipo === 'pessoal' ? 'Caixa Pessoal' : 'Fundo de Reserva';
    const sAtual    = calcularSaldoCaixa(caixaEsp.id);

    const valStr = prompt(`➕ Adicionar dinheiro ao ${nomeLabel}\nSaldo atual: R$ ${sAtual.saldo.toFixed(2)}\n\nValor a adicionar (R$):`);
    if (!valStr) return;
    const val = parseFloat(valStr.replace(',', '.'));
    if (isNaN(val) || val <= 0) { alert('Valor inválido'); return; }

    const descStr = prompt(`Descrição do aporte:`, tipo === 'pessoal' ? 'Aporte pessoal' : 'Aporte ao fundo de reserva');
    if (descStr === null) return;

    const movs = [...(_ler('fin-movs') || [])];
    movs.push({
        id:         Date.now(),
        tipo:       'entrada',
        caixaId:    caixaEsp.id,
        valor:      val,
        categoria:  tipo === 'pessoal' ? 'aporte_pessoal' : 'aporte_reserva',
        data:       _hojeLocal(),
        descricao:  descStr || (tipo === 'pessoal' ? 'Aporte pessoal' : 'Aporte ao fundo'),
        criadoEm:   new Date().toISOString()
    });

    await _salvar('fin-movs', movs);
    renderContasList();
    mostrarMensagem('msg-fin-caixa', `✅ R$ ${val.toFixed(2)} adicionado ao ${nomeLabel}!`, 'success');
}
async function editarCaixaEspecial(tipo) {
    const caixas   = [...(_ler('fin-caixas') || [])];
    const idx      = caixas.findIndex(c => c.tipo === (tipo === 'pessoal' ? '_pessoal' : '_reserva'));
    if (idx === -1) return;

    const nomeAtual = caixas[idx].nome;
    const novoNome  = prompt('Novo nome:', nomeAtual);
    if (!novoNome || novoNome === nomeAtual) {
        // Se for o fundo, oferecer editar a meta também
        if (tipo === 'reserva') definirMetaReserva();
        return;
    }
    caixas[idx].nome = novoNome;

    if (tipo === 'reserva') {
        const metaAtual = caixas[idx].metaReserva || 10000;
        const metaStr   = prompt(`Meta do fundo (R$):`, metaAtual);
        if (metaStr !== null) {
            const meta = parseFloat(metaStr.replace(',', '.'));
            if (!isNaN(meta) && meta > 0) caixas[idx].metaReserva = meta;
        }
    }

    await _salvar('fin-caixas', caixas);
    renderContasList();
    mostrarMensagem('msg-fin-caixa', '✅ Atualizado!', 'success');
}
// ── Render contas pessoais no Caixa Pessoal ──────
function renderContasPessoaisCard(caixaId, saldo) {
    const el = document.getElementById('pessoal-contas-wrap');
    if (!el) return;
    const mesAtual = new Date().toISOString().slice(0, 7);
    const hoje     = new Date(); hoje.setHours(0,0,0,0);

    const contasMes = (_ler('contas-mes') || []).filter(c =>
        c.tipo === 'pessoal' && c.mes === mesAtual && !c.paga
    );
    const obrigPes  = (_ler('fin-obrigacoes') || []).filter(o =>
        o.pessoaTipo === 'fisica' && o.status !== 'quitado' &&
        (o.vencimento || '').slice(0,7) === mesAtual
    );
    const pendentes = [...contasMes, ...obrigPes]
        .sort((a,b) => new Date(a.vencimento||'') - new Date(b.vencimento||''));

    const entradasProg = (_ler('fin-entradas-programadas') || [])
        .filter(e => !e.recebida && e.caixaId == caixaId)
        .sort((a,b) => new Date(a.data||'') - new Date(b.data||''));

    // Parcelas de cartão do mês vinculadas ao caixa pessoal
    const parcelasCartaoPes = (_ler('fin-parcelas') || []).filter(function(p) {
        return p.caixaId == caixaId && p.mesParcela === mesAtual && !p.paga;
    });

    if (!pendentes.length && !entradasProg.length && !parcelasCartaoPes.length) { el.innerHTML = ''; return; }

    const totalDev = pendentes.reduce((s,c) => s + Math.max((c.valor||0)-(c.pago||0), 0), 0);
    const totalCartoesPes = parcelasCartaoPes.reduce(function(s,p){ return s+(p.valor||0); }, 0);
    const totalGeral = totalDev + totalCartoesPes;
    const pct      = saldo >= totalGeral ? 100 : Math.max(saldo / totalGeral * 100, 0);
    const cor      = pct >= 100 ? 'var(--green)' : pct >= 50 ? '#ffc107' : 'var(--red)';
    const totalEnt = entradasProg.reduce((s,e) => s+(e.valor||0), 0);

    const elDiv = document.createElement('div');

    if (pendentes.length) {
        const box = document.createElement('div');
        box.style.cssText = 'background:var(--bg-hover);border:1px solid rgba(124,58,237,0.15);border-radius:10px;padding:12px;margin-bottom:10px;';
        box.innerHTML = '<div style="font-size:10px;font-weight:700;color:var(--purple-light);text-transform:uppercase;margin-bottom:8px;">📋 Contas Pessoais a Pagar (' + pendentes.length + ')</div>';

        pendentes.forEach(c => {
            const vc   = new Date((c.vencimento || _hojeLocal()) + 'T00:00:00');
            const dias = Math.ceil((vc - hoje) / 86400000);
            const corD = dias < 0 ? 'var(--red)' : dias <= 3 ? '#ffc107' : 'var(--text-dim)';
            const val  = Math.max((c.valor||0)-(c.pago||0), 0);
            const isCM = c.mes !== undefined;
            const row  = document.createElement('div');
            row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);';
            const info = document.createElement('div');
            info.style.cssText = 'min-width:0;flex:1;';
            info.innerHTML = '<div style="font-size:12px;color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + (c.descricao||c.nome) + '</div>'
                + '<div style="font-size:10px;color:' + corD + ';">' + (dias < 0 ? Math.abs(dias)+'d atraso' : dias === 0 ? 'Hoje' : dias+'d') + ' · R$ ' + val.toFixed(0) + '</div>';
            const btn = document.createElement('button');
            btn.textContent = '✓ Pagar';
            btn.style.cssText = 'margin-left:8px;background:var(--green-bg);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:3px 8px;border-radius:6px;cursor:pointer;font-size:10px;font-weight:700;font-family:inherit;flex-shrink:0;';
            btn.onclick = () => pagarContaPessoal(isCM ? 'cm' : 'ob', c.id, caixaId);
            row.appendChild(info);
            row.appendChild(btn);
            box.appendChild(row);
        });

        const sumEl = document.createElement('div');
        sumEl.style.marginTop = '8px';
        sumEl.innerHTML = '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">'
            + '<span style="color:var(--text-muted);">Total: <strong>R$ ' + totalDev.toFixed(0) + '</strong></span>'
            + '<span style="color:' + cor + ';font-weight:700;">' + pct.toFixed(0) + '% coberto</span></div>'
            + '<div style="background:var(--bg-surface);border-radius:4px;height:6px;"><div style="width:' + Math.min(pct,100).toFixed(0) + '%;background:' + cor + ';height:100%;border-radius:4px;transition:width 0.4s;"></div></div>'
            + (pct < 100 ? '<div style="font-size:10px;color:var(--red);margin-top:3px;">Faltam R$ ' + Math.max(totalDev-saldo,0).toFixed(0) + ' para cobrir tudo</div>' : '<div style="font-size:10px;color:var(--green);margin-top:3px;">✅ Saldo suficiente</div>');
        box.appendChild(sumEl);
        elDiv.appendChild(box);
    }

    // Bloco de parcelas de cartão
    if (parcelasCartaoPes.length) {
        const cartoes = _ler('fin-cartoes') || [];
        // Agrupar por cartão
        const porCartao = {};
        parcelasCartaoPes.forEach(function(p) {
            if (!porCartao[p.cartaoId]) porCartao[p.cartaoId] = { parcelas: [], total: 0 };
            porCartao[p.cartaoId].parcelas.push(p);
            porCartao[p.cartaoId].total += (p.valor||0);
        });
        const boxCC = document.createElement('div');
        boxCC.style.cssText = 'background:rgba(167,139,250,0.06);border:1px solid rgba(167,139,250,0.2);border-radius:10px;padding:12px;margin-bottom:10px;';
        boxCC.innerHTML = '<div style="font-size:10px;font-weight:700;color:#a78bfa;text-transform:uppercase;margin-bottom:8px;">💳 Cartões de Crédito — ' + mesAtual + '</div>';

        Object.entries(porCartao).forEach(function(entry) {
            var ctId = parseInt(entry[0]);
            var dados = entry[1];
            var ct   = cartoes.find(function(c){ return c.id === ctId; });
            var nomeCC = ct ? ct.nome : 'Cartão';
            var bandeiras = {visa:'💙',mastercard:'🔴',elo:'🟡',amex:'🟢',hipercard:'🔶',picpay:'🟩',nubank:'🟣',outro:'💳'};
            var ico = ct ? (bandeiras[ct.bandeira]||'💳') : '💳';

            var rowCC = document.createElement('div');
            rowCC.style.cssText = 'padding:8px 0;border-bottom:1px solid rgba(167,139,250,0.1);';

            // Header do cartão com total + botões pagar
            var headerCC = document.createElement('div');
            headerCC.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
            headerCC.innerHTML =
                '<div style="font-size:12px;font-weight:700;color:var(--text-main);">' + ico + ' ' + nomeCC + '</div>' +
                '<div style="display:flex;gap:5px;align-items:center;">' +
                    '<span style="font-size:12px;font-weight:800;color:#a78bfa;">R$ ' + dados.total.toFixed(0) + '</span>' +
                    '<button onclick="pagarFaturaCartaoCaixa(' + caixaId + ',' + ctId + ',false);setTimeout(function(){renderContasList();},300)" style="background:rgba(16,185,129,0.12);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:3px 7px;border-radius:5px;cursor:pointer;font-size:10px;font-weight:700;font-family:inherit;">✅ Pagar</button>' +
                    '<button onclick="pagarFaturaCartaoCaixa(' + caixaId + ',' + ctId + ',true);setTimeout(function(){renderContasList();},300)" style="background:rgba(255,193,7,0.1);border:1px solid rgba(255,193,7,0.3);color:#ffc107;padding:3px 7px;border-radius:5px;cursor:pointer;font-size:10px;font-weight:700;font-family:inherit;">Parcial</button>' +
                '</div>';
            rowCC.appendChild(headerCC);

            // Lista de parcelas
            dados.parcelas.forEach(function(p) {
                var linhaP = document.createElement('div');
                linhaP.style.cssText = 'display:flex;justify-content:space-between;font-size:11px;color:var(--text-dim);padding:2px 0 2px 8px;';
                linhaP.innerHTML = '<span>' + (p.descricao||'—') + ' · ' + (p.categoria||'') + ' · ' + p.parcelaAtual + '/' + p.totalParcelas + '</span>' +
                                   '<span style="color:#a78bfa;">R$ ' + (p.valor||0).toFixed(0) + '</span>';
                rowCC.appendChild(linhaP);
            });
            boxCC.appendChild(rowCC);
        });

        elDiv.appendChild(boxCC);
    }

    if (entradasProg.length) {
        const box2 = document.createElement('div');
        box2.style.cssText = 'background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);border-radius:10px;padding:12px;';
        box2.innerHTML = '<div style="font-size:10px;font-weight:700;color:var(--blue);text-transform:uppercase;margin-bottom:8px;">📅 Entradas Programadas · R$ ' + totalEnt.toFixed(0) + '</div>';
        entradasProg.forEach(e => {
            const de   = new Date((e.data||'') + 'T00:00:00');
            const dias = Math.ceil((de - hoje) / 86400000);
            const row  = document.createElement('div');
            row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid rgba(59,130,246,0.1);';
            const info = document.createElement('div');
            info.innerHTML = '<div style="font-size:12px;color:var(--text-main);">' + (e.descricao||'Entrada') + '</div>'
                + '<div style="font-size:10px;color:var(--text-dim);">' + (dias <= 0 ? 'Hoje/Atrasada' : 'em ' + dias + 'd') + '</div>';
            const right = document.createElement('div');
            right.style.cssText = 'display:flex;align-items:center;gap:6px;';
            const valEl = document.createElement('span');
            valEl.style.cssText = 'font-weight:700;color:var(--blue);';
            valEl.textContent = 'R$ ' + (e.valor||0).toFixed(0);
            const btn = document.createElement('button');
            btn.textContent = '✓ Receber';
            btn.style.cssText = 'background:var(--blue-bg);border:1px solid rgba(59,130,246,0.3);color:var(--blue);padding:3px 8px;border-radius:6px;cursor:pointer;font-size:10px;font-weight:700;font-family:inherit;';
            btn.onclick = () => receberEntradaProgramada(e.id, caixaId);
            right.appendChild(valEl);
            right.appendChild(btn);
            row.appendChild(info);
            row.appendChild(right);
            box2.appendChild(row);
        });
        elDiv.appendChild(box2);
    }

    el.innerHTML = '';
    el.appendChild(elDiv);
}
function renderEmprestimosReserva() {
    const el = document.getElementById('reserva-emprestimos-wrap');
    if (!el) return;
    const debitos = _ler('fin-debitos-reserva') || [];
    const caixas  = _ler('fin-caixas') || [];
    const reserva = caixas.find(c => c.tipo === '_reserva');
    if (!reserva) { el.innerHTML = ''; return; }

    const aReceber = debitos.filter(d => d.caixaCredorId == reserva.id && !d.quitado);
    const quitados = debitos.filter(d => d.caixaCredorId == reserva.id && d.quitado);

    const div = document.createElement('div');
    div.style.marginTop = '10px';

    // ── A receber ──
    const totalRec = aReceber.reduce((s,d) => s + Math.max((d.valor||0)-(d.valorPago||0),0), 0);
    const box = document.createElement('div');
    box.style.cssText = 'background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:10px;padding:12px;';
    box.innerHTML = '<div style="font-size:10px;font-weight:700;color:var(--green);text-transform:uppercase;margin-bottom:8px;">💰 A Receber'
        + (aReceber.length ? ' (' + aReceber.length + ')' : '') + '</div>';

    if (!aReceber.length) {
        box.innerHTML += '<div style="font-size:11px;color:var(--text-dim);text-align:center;padding:4px 0;">Nenhum empréstimo pendente.</div>';
    } else {
        aReceber.forEach(d => {
            const restante = Math.max((d.valor||0)-(d.valorPago||0), 0);
            const pct      = d.valor > 0 ? Math.min((d.valorPago||0)/d.valor*100, 100) : 0;
            const row      = document.createElement('div');
            row.style.cssText = 'background:rgba(16,185,129,0.06);border-radius:8px;padding:10px;margin-bottom:6px;';

            const header = document.createElement('div');
            header.style.cssText = 'display:flex;justify-content:space-between;align-items:start;margin-bottom:6px;';
            const info = document.createElement('div');
            info.innerHTML = '<div style="font-size:12px;font-weight:700;color:var(--text-main);">🏦 ' + (d.nomeDevedor||'Devedor') + '</div>'
                + '<div style="font-size:10px;color:var(--text-dim);">' + (d.data||'') + (d.obs ? ' · ' + d.obs : '') + '</div>'
                + (d.valorPago > 0 ? '<div style="font-size:10px;color:var(--green);">Já pagou R$ ' + d.valorPago.toFixed(0) + '</div>' : '');
            const valDiv = document.createElement('div');
            valDiv.style.textAlign = 'right';
            valDiv.innerHTML = '<div style="font-size:15px;font-weight:800;color:var(--green);">R$ ' + restante.toFixed(0) + '</div>'
                + '<div style="font-size:9px;color:var(--text-dim);">de R$ ' + (d.valor||0).toFixed(0) + '</div>';
            header.appendChild(info);
            header.appendChild(valDiv);
            row.appendChild(header);

            // Barra progresso
            const barWrap = document.createElement('div');
            barWrap.style.cssText = 'background:var(--bg-hover);border-radius:3px;height:5px;margin-bottom:4px;';
            const bar = document.createElement('div');
            bar.style.cssText = 'width:' + pct.toFixed(0) + '%;background:var(--green);height:100%;border-radius:3px;';
            barWrap.appendChild(bar);
            row.appendChild(barWrap);

            // Botão quitar
            const acoes = document.createElement('div');
            acoes.style.cssText = 'display:flex;gap:5px;margin-top:6px;';
            const btnQuitar = document.createElement('button');
            btnQuitar.textContent = '✓ Registrar recebimento';
            btnQuitar.style.cssText = 'flex:1;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:5px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;font-family:inherit;';
            btnQuitar.onclick = () => quitarEmprestimoCaixa(d.id);
            const btnEditar = document.createElement('button');
            btnEditar.textContent = '✏️';
            btnEditar.title = 'Editar';
            btnEditar.style.cssText = 'background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:5px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;';
            btnEditar.onclick = () => editarEmprestimoReserva(d.id);
            const btnDel = document.createElement('button');
            btnDel.textContent = '🗑️';
            btnDel.title = 'Excluir';
            btnDel.style.cssText = 'background:rgba(255,77,77,0.1);border:1px solid rgba(255,77,77,0.3);color:var(--red);padding:5px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;';
            btnDel.onclick = () => excluirEmprestimoReserva(d.id);
            acoes.appendChild(btnQuitar);
            acoes.appendChild(btnEditar);
            acoes.appendChild(btnDel);
            row.appendChild(acoes);
            box.appendChild(row);
        });

        // Total
        const totalEl = document.createElement('div');
        totalEl.style.cssText = 'border-top:1px solid rgba(16,185,129,0.2);padding-top:8px;margin-top:4px;display:flex;justify-content:space-between;font-size:12px;font-weight:700;';
        totalEl.innerHTML = '<span style="color:var(--text-muted);">Total a receber</span><span style="color:var(--green);">R$ ' + totalRec.toFixed(0) + '</span>';
        box.appendChild(totalEl);
    }

    // Botão registrar novo
    const btnNovo = document.createElement('button');
    btnNovo.textContent = '➕ Registrar empréstimo do fundo';
    btnNovo.style.cssText = 'width:100%;margin-top:8px;background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:7px;border-radius:8px;cursor:pointer;font-size:11px;font-weight:700;font-family:inherit;';
    btnNovo.onclick = abrirRegistroEmprestimoReserva;
    box.appendChild(btnNovo);
    div.appendChild(box);

    // ── Quitados (histórico) ──
    if (quitados.length) {
        const hist = document.createElement('div');
        hist.style.cssText = 'background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:10px;margin-top:8px;';
        hist.innerHTML = '<div style="font-size:10px;font-weight:700;color:var(--text-dim);text-transform:uppercase;margin-bottom:6px;">✅ Quitados (' + quitados.length + ')</div>';
        quitados.forEach(d => {
            hist.innerHTML += '<div style="display:flex;justify-content:space-between;font-size:11px;padding:3px 0;border-bottom:1px solid var(--border);color:var(--text-dim);">'
                + '<span>' + (d.nomeDevedor||'') + (d.data ? ' · ' + d.data : '') + '</span>'
                + '<span style="color:var(--green);">R$ ' + (d.valor||0).toFixed(0) + ' ✓</span></div>';
        });
        div.appendChild(hist);
    }

    el.innerHTML = '';
    el.appendChild(div);
}
function abrirRegistroEmprestimoReserva() {
    const caixas  = _ler('fin-caixas') || [];
    const reserva = caixas.find(c => c.tipo === '_reserva');
    if (!reserva) return;
    const outros  = caixas.filter(c => c.tipo !== '_reserva');

    document.getElementById('modal-emp-reserva')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-emp-reserva';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:480px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                    <div style="font-size:15px;font-weight:800;color:var(--green);">💰 Registrar Empréstimo do Fundo</div>
                    <button onclick="document.getElementById('modal-emp-reserva').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>
                </div>
                <div class="form-group" style="margin-bottom:12px;"><label>Devedor (quem recebeu o dinheiro) *</label>
                    <select id="emp-res-devedor" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        <option value="">— Selecione —</option>
                        ${outros.map(c=>`<option value="${c.id}">${c.nome}</option>`).join('')}
                        <option value="personalizado">✏️ Nome personalizado (caixa externo, pessoa, empresa...)</option>
                    </select>
                </div>
                <div id="emp-res-externo-group" style="display:none;margin-bottom:12px;">
                    <div class="form-group"><label>Nome do devedor *</label>
                        <input type="text" id="emp-res-nome-ext" placeholder="Ex: João Silva, Empresa ABC, Caixa Parceiro..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>
                <div class="form-grid">
                    <div class="form-group"><label>Valor emprestado (R$) *</label>
                        <input type="number" id="emp-res-valor" placeholder="0,00" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Data do empréstimo</label>
                        <input type="date" id="emp-res-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Já recebeu de volta (R$)</label>
                        <input type="number" id="emp-res-pago" value="0" step="0.01" min="0" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                    <div class="form-group"><label>Observação</label>
                        <input type="text" id="emp-res-obs" placeholder="Ex: Capital de giro para loja X" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">
                    </div>
                </div>
                <div style="display:flex;gap:8px;margin-top:8px;">
                    <button onclick="salvarEmprestimoReserva()" class="btn-success" style="flex:1;padding:10px;">💾 Registrar</button>
                    <button onclick="document.getElementById('modal-emp-reserva').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>
                </div>
            </div>`;
    document.body.appendChild(m);
    document.getElementById('emp-res-data').value = _hojeLocal();
    document.getElementById('emp-res-devedor').onchange = function() {
        document.getElementById('emp-res-externo-group').style.display = this.value === 'personalizado' ? 'block' : 'none';
    };
}
async function salvarEmprestimoReserva() {
    const devedorId  = document.getElementById('emp-res-devedor')?.value;
    const valor      = parseFloat(document.getElementById('emp-res-valor')?.value);
    const valorPago  = parseFloat(document.getElementById('emp-res-pago')?.value) || 0;
    const data       = document.getElementById('emp-res-data')?.value;
    const obs        = document.getElementById('emp-res-obs')?.value.trim() || 'Empréstimo do fundo de reserva';
    if (!devedorId || !valor || valor <= 0) { alert('Preencha o devedor e o valor'); return; }

    const caixas   = _ler('fin-caixas') || [];
    const reserva  = caixas.find(c => c.tipo === '_reserva');
    const devedor  = devedorId === 'personalizado'
        ? { id: 'ext_' + Date.now(), nome: document.getElementById('emp-res-nome-ext')?.value.trim() || 'Devedor externo' }
        : caixas.find(c => c.id == devedorId);
    if (!devedor) return;

    const debitos = [...(_ler('fin-debitos-reserva') || [])];
    debitos.push({
        id:            Date.now(),
        caixaDevedorId:devedor.id,
        caixaCredorId: reserva.id,
        nomeDevedor:   devedor.nome,
        nomeCredor:    reserva.nome || 'Fundo de Reserva',
        valor,
        valorPago,
        data,
        obs,
        quitado:       valorPago >= valor,
        criadoEm:      new Date().toISOString()
    });

    await _salvar('fin-debitos-reserva', debitos);
    document.getElementById('modal-emp-reserva')?.remove();
    renderContasList();
}
async function pagarContaPessoal(tipo, id, caixaId) {
    if (!confirm('Marcar como paga e debitar do Caixa Pessoal?')) return;
    const movs = [...(_ler('fin-movs') || [])];
    let valor = 0;
    let _nomeContaPaga = 'Conta pessoal paga';
    if (tipo === 'cm') {
        const contas = [...(_ler('contas-mes') || [])];
        const idx    = contas.findIndex(c => c.id === id);
        if (idx === -1) return;
        valor = contas[idx].valor || 0;
        _nomeContaPaga = contas[idx].descricao || contas[idx].nome || 'Conta pessoal';
        contas[idx].paga    = true;
        contas[idx].paga_em = new Date().toLocaleDateString('pt-BR');
        await _salvar('contas-mes', contas);
    } else {
        const obs = [...(_ler('fin-obrigacoes') || [])];
        const idx = obs.findIndex(o => o.id === id);
        if (idx === -1) return;
        valor = Math.max((obs[idx].valor||0) - (obs[idx].pago||0), 0);
        _nomeContaPaga = obs[idx].descricao || obs[idx].nome || 'Conta pessoal';
        obs[idx].status = 'quitado';
        obs[idx].pago   = obs[idx].valor;
        await _salvar('fin-obrigacoes', obs);
    }
    if (valor > 0) {
        var catCP = _categoriaSaida(caixaId, valor);
        movs.push({ id: Date.now(), tipo: 'saida', caixaId, valor, categoria: catCP, deducao: catCP === 'saida_lucro' ? 'lucro' : 'faturamento', data: _hojeLocal(), descricao: _nomeContaPaga, criadoEm: new Date().toISOString() });
        await _salvar('fin-movs', movs);
    }
    renderContasList();
}
// ── Entrada programada futura ─────────────────────
function abrirEntradaProgramadaPessoal(caixaId) {
    document.getElementById('modal-entrada-prog')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-entrada-prog';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    const d30 = new Date(); d30.setDate(d30.getDate()+30);
    const d30str = _hojeLocal(d30);
    m.innerHTML = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:440px;">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">'
        + '<div style="font-size:15px;font-weight:800;color:var(--blue);">📅 Entrada Programada</div>'
        + '<button onclick="document.getElementById(\'modal-entrada-prog\').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>'
        + '</div>'
        + '<div class="form-group" style="margin-bottom:12px;"><label>Descrição *</label>'
        + '<input type="text" id="ep-desc" placeholder="Ex: Salário, Pró-labore, Freela..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-grid">'
        + '<div class="form-group"><label>Valor (R$) *</label><input type="number" id="ep-valor" placeholder="0,00" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Data prevista *</label><input type="date" id="ep-data" value="' + d30str + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Recorrência</label><select id="ep-recorr" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;"><option value="unica">Única</option><option value="mensal">🔁 Mensal</option></select></div>'
        + '<div class="form-group"><label>Categoria</label><select id="ep-cat" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;"><option value="salario">💼 Salário/Pró-labore</option><option value="freela">💻 Freela/Serviço</option><option value="investimento">📈 Rendimento</option><option value="outros">📝 Outros</option></select></div>'
        + '</div>'
        + '<div style="display:flex;gap:8px;margin-top:8px;">'
        + '<button onclick="salvarEntradaProgramada(' + caixaId + ')" class="btn-success" style="flex:1;padding:10px;">💾 Salvar</button>'
        + '<button onclick="document.getElementById(\'modal-entrada-prog\').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
        + '</div></div>';
    document.body.appendChild(m);
}
async function salvarEntradaProgramada(caixaId) {
    const desc  = document.getElementById('ep-desc')?.value.trim();
    const valor = parseFloat(document.getElementById('ep-valor')?.value);
    const data  = document.getElementById('ep-data')?.value;
    if (!desc || !valor || valor <= 0 || !data) { alert('Preencha descrição, valor e data'); return; }
    const entradas = [...(_ler('fin-entradas-programadas') || [])];
    entradas.push({ id: Date.now(), caixaId, descricao: desc, valor, data, categoria: document.getElementById('ep-cat')?.value || 'outros', recorrencia: document.getElementById('ep-recorr')?.value || 'unica', recebida: false, criadoEm: new Date().toISOString() });
    await _salvar('fin-entradas-programadas', entradas);
    document.getElementById('modal-entrada-prog')?.remove();
    renderContasList();
}
async function receberEntradaProgramada(entradaId, caixaId) {
    if (!confirm('Marcar como recebida e creditar no Caixa Pessoal?')) return;
    const entradas = [...(_ler('fin-entradas-programadas') || [])];
    const idx      = entradas.findIndex(e => e.id === entradaId);
    if (idx === -1) return;
    const e    = entradas[idx];
    const movs = [...(_ler('fin-movs') || [])];
    movs.push({ id: Date.now(), tipo: 'entrada', caixaId, valor: e.valor, categoria: e.categoria || 'entrada_programada', data: _hojeLocal(), descricao: e.descricao, criadoEm: new Date().toISOString() });
    if (e.recorrencia === 'mensal') {
        const proxData = new Date(e.data + 'T00:00:00');
        proxData.setMonth(proxData.getMonth() + 1);
        entradas.push({ ...e, id: Date.now()+1, data: proxData.toISOString().slice(0,10), recebida: false, criadoEm: new Date().toISOString() });
    }
    entradas[idx].recebida = true;
    await Promise.all([_salvar('fin-movs', movs), _salvar('fin-entradas-programadas', entradas)]);
    renderContasList();
    renderFinVisaoGeral();
}
// Helpers para acessar caixas especiais pelo tipo
function _idCaixaPessoal() {
    return (_ler('fin-caixas')||[]).find(c=>c.tipo==='_pessoal')?.id || 900000002;
}
function abrirMovRapidaPessoal(tipo) {
    const id = _idCaixaPessoal();
    abrirMovRapida(id, tipo);
}
function saidaFundoReserva() {
    const caixas  = _ler('fin-caixas') || [];
    const reserva = caixas.find(c => c.tipo === '_reserva');
    const pessoal = caixas.find(c => c.tipo === '_pessoal');
    if (!reserva) return;
    const saldo   = calcularSaldoCaixa(reserva.id).saldo;
    const outros  = caixas.filter(c => c.tipo !== '_reserva');

    document.getElementById('modal-saida-reserva')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-saida-reserva';
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">'
        + '<div><div style="font-size:15px;font-weight:800;color:var(--red);">↗️ Saída do Fundo de Reserva</div>'
        + '<div style="font-size:12px;color:var(--text-muted);">Saldo disponível: R$ ' + saldo.toFixed(2) + '</div></div>'
        + '<button onclick="document.getElementById(\'modal-saida-reserva\').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>'
        + '</div>'
        + '<div class="form-group" style="margin-bottom:12px;"><label>Tipo de saída</label>'
        + '<select id="sr-tipo" onchange="toggleSaidaReservaExtras()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">'
        + '<option value="emprestimo">🔄 Empréstimo para outro caixa</option>'
        + '<option value="investimento">📈 Investimento</option>'
        + '<option value="saque_pessoal">💜 Saque para Caixa Pessoal</option>'
        + '<option value="personalizado">📝 Personalizado</option>'
        + '</select></div>'
        + '<div id="sr-emprestimo-dest" style="display:none;margin-bottom:12px;">'
        + '<div class="form-group"><label>Caixa de destino</label>'
        + '<select id="sr-caixa-dest" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">'
        + '<option value="">— Selecione —</option>'
        + outros.map(c => '<option value="' + c.id + '">' + c.nome + '</option>').join('')
        + '</select></div></div>'
        + '<div class="form-grid">'
        + '<div class="form-group"><label>Valor (R$) *</label><input type="number" id="sr-valor" placeholder="0,00" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Data</label><input type="date" id="sr-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '</div>'
        + '<div class="form-group" style="margin-bottom:16px;"><label>Descrição</label><input type="text" id="sr-desc" placeholder="Ex: Empréstimo loja X, Investimento CDB..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div style="display:flex;gap:8px;">'
        + '<button onclick="confirmarSaidaReserva()" class="btn-danger" style="flex:1;padding:10px;font-weight:700;">↗️ Confirmar Saída</button>'
        + '<button onclick="document.getElementById(\'modal-saida-reserva\').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
        + '</div></div>';
    document.body.appendChild(m);
    document.getElementById('sr-data').value = _hojeLocal();
}
function toggleSaidaReservaExtras() {
    const tipo = document.getElementById('sr-tipo')?.value;
    const el   = document.getElementById('sr-emprestimo-dest');
    if (el) el.style.display = tipo === 'emprestimo' ? 'block' : 'none';
}
async function confirmarSaidaReserva() {
    const tipo  = document.getElementById('sr-tipo')?.value;
    const valor = parseFloat(document.getElementById('sr-valor')?.value);
    const data  = document.getElementById('sr-data')?.value || _hojeLocal();
    const desc  = document.getElementById('sr-desc')?.value.trim();
    if (!valor || valor <= 0) { alert('Informe o valor'); return; }

    const caixas  = _ler('fin-caixas') || [];
    const reserva = caixas.find(c => c.tipo === '_reserva');
    const pessoal = caixas.find(c => c.tipo === '_pessoal');
    if (!reserva) return;
    const movs = [...(_ler('fin-movs') || [])];
    const ts   = new Date().toISOString();

    if (tipo === 'emprestimo') {
        const destId = parseInt(document.getElementById('sr-caixa-dest')?.value);
        if (!destId) { alert('Selecione o caixa de destino'); return; }
        const dest = caixas.find(c => c.id === destId);
        const descFinal = desc || 'Empréstimo do fundo para ' + (dest ? dest.nome : 'caixa');
        movs.push({ id: Date.now(),   tipo:'saida',   caixaId: reserva.id, valor, categoria:'emprestimo_saida',   data, descricao: descFinal, criadoEm: ts });
        movs.push({ id: Date.now()+1, tipo:'entrada', caixaId: destId,      valor, categoria:'emprestimo_entrada', data, descricao: 'Empréstimo do Fundo de Reserva', criadoEm: ts });
        const debitos = [...(_ler('fin-debitos-reserva')||[])];
        debitos.push({ id: Date.now()+2, caixaDevedorId: destId, caixaCredorId: reserva.id, nomeDevedor: dest ? dest.nome : '', nomeCredor: reserva.nome || 'Fundo', valor, valorPago: 0, data, obs: descFinal, quitado: false, criadoEm: ts });
        await _salvar('fin-debitos-reserva', debitos);
    } else if (tipo === 'saque_pessoal' && pessoal) {
        const descFinal = desc || 'Saque do fundo para Caixa Pessoal';
        movs.push({ id: Date.now(),   tipo:'saida',   caixaId: reserva.id, valor, categoria:'saque_reserva', data, descricao: descFinal, criadoEm: ts });
        movs.push({ id: Date.now()+1, tipo:'entrada', caixaId: pessoal.id, valor, categoria:'aporte_pessoal', data, descricao: 'Recebido do Fundo de Reserva', criadoEm: ts });
    } else {
        const cat = tipo === 'investimento' ? 'investimento' : 'outros';
        const descFinal = desc || (tipo === 'investimento' ? 'Investimento' : 'Saída do fundo');
        movs.push({ id: Date.now(), tipo:'saida', caixaId: reserva.id, valor, categoria: cat, data, descricao: descFinal, criadoEm: ts });
    }

    await _salvar('fin-movs', movs);
    document.getElementById('modal-saida-reserva')?.remove();
    renderContasList();
    renderFinVisaoGeral();
}
// ── Editar/Excluir empréstimo do fundo ───────────
function editarEmprestimoReserva(debitoId) {
    const debitos = _ler('fin-debitos-reserva') || [];
    const d = debitos.find(x => x.id === debitoId);
    if (!d) return;
    const caixas = _ler('fin-caixas') || [];
    const outros = caixas.filter(c => c.tipo !== '_reserva');

    document.getElementById('modal-edit-emp-reserva')?.remove();
    const m = document.createElement('div');
    m.id = 'modal-edit-emp-reserva';
    m.style.cssText = 'position:fixed;inset:0;z-index:10001;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:480px;">'
        + '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">'
        + '<div style="font-size:15px;font-weight:800;color:var(--blue);">✏️ Editar Empréstimo</div>'
        + '<button onclick="document.getElementById(\'modal-edit-emp-reserva\').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>'
        + '</div>'
        + '<div class="form-group" style="margin-bottom:12px;"><label>Devedor</label>'
        + '<select id="eer-devedor" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">'
        + outros.map(c => '<option value="' + c.id + '" ' + (d.caixaDevedorId==c.id?'selected':'') + '>' + c.nome + '</option>').join('')
        + '<option value="personalizado" ' + (d.caixaDevedorId && isNaN(d.caixaDevedorId)?'selected':'') + '>✏️ Nome personalizado</option>'
        + '</select></div>'
        + '<div class="form-group" style="margin-bottom:12px;"><label>Nome personalizado (se aplicável)</label>'
        + '<input type="text" id="eer-nome-ext" value="' + (isNaN(d.caixaDevedorId)?d.nomeDevedor:'') + '" placeholder="Ex: João Silva..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-grid">'
        + '<div class="form-group"><label>Valor total (R$)</label><input type="number" id="eer-valor" value="' + (d.valor||0) + '" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Já recebeu (R$)</label><input type="number" id="eer-pago" value="' + (d.valorPago||0) + '" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Data</label><input type="date" id="eer-data" value="' + (d.data||'') + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '<div class="form-group"><label>Descrição</label><input type="text" id="eer-obs" value="' + (d.obs||'') + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>'
        + '</div>'
        + '<div style="display:flex;gap:8px;margin-top:8px;">'
        + '<button onclick="salvarEdicaoEmprestimoReserva(' + debitoId + ')" class="btn-success" style="flex:1;padding:10px;">💾 Salvar</button>'
        + '<button onclick="document.getElementById(\'modal-edit-emp-reserva\').remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
        + '</div></div>';
    document.body.appendChild(m);
}
async function salvarEdicaoEmprestimoReserva(debitoId) {
    const debitos = [...(_ler('fin-debitos-reserva') || [])];
    const idx     = debitos.findIndex(d => d.id === debitoId);
    if (idx === -1) return;
    const caixas  = _ler('fin-caixas') || [];
    const devedorSel = document.getElementById('eer-devedor')?.value;
    const nomeExt    = document.getElementById('eer-nome-ext')?.value.trim();
    const valor      = parseFloat(document.getElementById('eer-valor')?.value) || 0;
    const valorPago  = parseFloat(document.getElementById('eer-pago')?.value)  || 0;
    let nomeDevedor  = nomeExt;
    let caixaDevedorId = devedorSel === 'personalizado' ? ('ext_'+debitoId) : parseInt(devedorSel);
    if (devedorSel !== 'personalizado') {
        nomeDevedor = caixas.find(c=>c.id==devedorSel)?.nome || nomeExt;
        caixaDevedorId = parseInt(devedorSel);
    }
    debitos[idx] = { ...debitos[idx],
        caixaDevedorId,
        nomeDevedor,
        valor,
        valorPago,
        quitado: valorPago >= valor,
        data:    document.getElementById('eer-data')?.value  || debitos[idx].data,
        obs:     document.getElementById('eer-obs')?.value.trim() || debitos[idx].obs,
    };
    await _salvar('fin-debitos-reserva', debitos);
    document.getElementById('modal-edit-emp-reserva')?.remove();
    renderEmprestimosReserva();
    renderContasList();
}
async function excluirEmprestimoReserva(debitoId) {
    if (!confirm('Excluir este empréstimo? Essa ação não pode ser desfeita.')) return;
    const debitos = (_ler('fin-debitos-reserva') || []).filter(d => d.id !== debitoId);
    await _salvar('fin-debitos-reserva', debitos);
    renderEmprestimosReserva();
    renderContasList();
}
