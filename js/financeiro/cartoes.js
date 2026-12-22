// Cartões, faturas e parcelas

// ═══════════════════════════════════════════════════════
// CARTÕES DE CRÉDITO
// ═══════════════════════════════════════════════════════

function iniciarCartoes() {
    const el = document.getElementById('ccMes');
    if (el && !el.value) el.value = new Date().toISOString().slice(0, 7);
    renderCartoes();
}
// ═══════════════════════════════════════════════════════════════
// IMPORTAR FATURA (PDF OU TEXTO)
// ═══════════════════════════════════════════════════════════════
var _impLinhas = []; // linhas detectadas pra preview
function abrirImportarFatura() {
    var cartoes = _ler('fin-cartoes') || [];
    if (cartoes.length === 0) {
        alert('Cadastre um cartão primeiro pra poder importar fatura.');
        return;
    }
    _impLinhas = [];
    var prev = document.getElementById('imp-fatura-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'imp-fatura-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';

    var cartoesOpts = cartoes.map(function(c){
        return '<option value="' + c.id + '">' + _esc(c.nome) + '</option>';
    }).join('');

    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:720px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ IMPORTAR FATURA</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">PDF ou texto colado</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'imp-fatura-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            // Cartão + Mês de destino
            '<div style="display:grid;grid-template-columns:1fr 160px;gap:8px;margin-bottom:14px;">' +
                '<div class="form-group" style="margin:0;"><label>Cartão *</label>' +
                    '<select id="imp-cartao" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' + cartoesOpts + '</select>' +
                '</div>' +
                '<div class="form-group" style="margin:0;"><label>Fatura do mês</label>' +
                    '<input type="month" id="imp-mes" value="' + new Date().toISOString().slice(0,7) + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
                '</div>' +
            '</div>' +

            // Zona de upload / colar
            '<div style="background:rgba(255,255,255,0.02);border:2px dashed rgba(139,92,246,0.30);border-radius:12px;padding:20px;text-align:center;margin-bottom:14px;" id="imp-drop-zone">' +
                '<div style="font-size:13px;color:var(--text-muted);margin-bottom:10px;">Arraste o PDF aqui ou clique pra escolher</div>' +
                '<input type="file" id="imp-file-input" accept=".pdf" style="display:none;" onchange="_impProcessarPDF(this.files[0])">' +
                '<button onclick="document.getElementById(\'imp-file-input\').click()" style="background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:10px 20px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;">Escolher PDF</button>' +
                '<div style="font-size:11px;color:var(--text-dim);margin:10px 0 6px;">OU cole o texto abaixo:</div>' +
                '<textarea id="imp-texto" placeholder="Abre o PDF, seleciona tudo (Cmd+A), copia (Cmd+C) e cola aqui..." style="width:100%;min-height:100px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;font-size:11px;resize:vertical;text-align:left;"></textarea>' +
                '<button onclick="_impProcessarTexto()" style="margin-top:8px;background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:6px 14px;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;">Analisar texto colado</button>' +
            '</div>' +

            // Preview + importar
            '<div id="imp-preview" style="max-height:340px;overflow-y:auto;margin-bottom:14px;"></div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'imp-fatura-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button id="imp-btn-importar" onclick="_impConfirmarImportacao()" disabled style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:not-allowed;font-family:inherit;font-size:13px;font-weight:700;opacity:0.5;">Importar</button>' +
            '</div>' +
        '</div>';

    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);

    // Drag & drop
    var dropZone = document.getElementById('imp-drop-zone');
    if (dropZone) {
        dropZone.addEventListener('dragover', function(e){
            e.preventDefault();
            dropZone.style.borderColor = 'rgba(139,92,246,0.80)';
            dropZone.style.background = 'rgba(139,92,246,0.05)';
        });
        dropZone.addEventListener('dragleave', function(e){
            e.preventDefault();
            dropZone.style.borderColor = 'rgba(139,92,246,0.30)';
            dropZone.style.background = 'rgba(255,255,255,0.02)';
        });
        dropZone.addEventListener('drop', function(e){
            e.preventDefault();
            dropZone.style.borderColor = 'rgba(139,92,246,0.30)';
            dropZone.style.background = 'rgba(255,255,255,0.02)';
            var f = e.dataTransfer.files[0];
            if (f && f.type === 'application/pdf') _impProcessarPDF(f);
            else alert('Solte um arquivo PDF');
        });
    }
}
async function _impProcessarPDF(file) {
    if (!file) return;
    var preview = document.getElementById('imp-preview');
    if (preview) preview.innerHTML = '<div style="text-align:center;padding:20px;color:var(--text-muted);">Lendo PDF...</div>';

    if (!window.pdfjsLib) {
        alert('PDF.js não carregou. Recarregue a página.');
        return;
    }
    try {
        var arrayBuffer = await file.arrayBuffer();
        var pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        var textoTotal = '';
        for (var i = 1; i <= pdf.numPages; i++) {
            var page = await pdf.getPage(i);
            var content = await page.getTextContent();
            var textoPagina = content.items.map(function(item){ return item.str; }).join(' ');
            textoTotal += textoPagina + '\n';
        }
        _impParseTexto(textoTotal);
    } catch(err) {
        if (preview) preview.innerHTML = '<div style="padding:14px;color:#ef4444;font-size:12px;">Erro ao ler PDF: ' + _esc(err.message) + '</div>';
    }
}
function _impProcessarTexto() {
    var texto = document.getElementById('imp-texto')?.value || '';
    if (!texto.trim()) { alert('Cole o texto antes'); return; }
    _impParseTexto(texto);
}
// Parser: detecta linhas de gasto no formato PicPay/genérico
function _impParseTexto(texto) {
    var linhas = [];
    // Normaliza espaços múltiplos
    var linhasBrutas = texto.split(/\r?\n|(?=\d{2}\/\d{2})/); // quebra por newline OU por data DD/MM
    linhasBrutas.forEach(function(linha){
        linha = linha.replace(/\s+/g, ' ').trim();
        if (!linha) return;

        // Regex flexível: DATA (DD/MM ou DD/MM/AA) + DESCRIÇÃO + VALOR (R$ opcional, com , ou .)
        var m = linha.match(/(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\s+(.+?)\s+(?:R\$\s*)?(-?[\d.]+,\d{2})/);
        if (!m) return;

        var data = m[1];
        var desc = m[2].trim();
        var valorStr = m[3];
        // Converte "1.234,56" → 1234.56
        var valor = parseFloat(valorStr.replace(/\./g, '').replace(',', '.'));
        if (isNaN(valor) || valor === 0) return;

        // Detecta parcela (ex "Parcela 3/12" ou "3/12")
        var parcInfo = { atual: 1, total: 1 };
        var parcMatch = desc.match(/(\d+)\s*\/\s*(\d+)/);
        if (parcMatch) {
            parcInfo.atual = parseInt(parcMatch[1]);
            parcInfo.total = parseInt(parcMatch[2]);
            desc = desc.replace(parcMatch[0], '').replace(/parcela/i, '').trim();
        }

        // Ignora linhas que parecem "TOTAL", "PAGAMENTO", "IOF", etc
        if (/^(total|pagamento efetu|pgto|iof|encargos|saldo anterior|resumo|multa|juros)/i.test(desc)) return;

        linhas.push({
            data: data,
            descricao: desc,
            valor: Math.abs(valor),
            isCredito: valor < 0, // pagamento/estorno
            parcelaAtual: parcInfo.atual,
            totalParcelas: parcInfo.total,
            incluir: true, // por padrão vem marcado
            categoria: 'Outros'
        });
    });

    _impLinhas = linhas;
    _impRenderPreview();
}
function _impRenderPreview() {
    var preview = document.getElementById('imp-preview');
    var btnImp = document.getElementById('imp-btn-importar');
    if (!preview) return;

    if (_impLinhas.length === 0) {
        preview.innerHTML = '<div style="padding:14px;text-align:center;color:var(--text-dim);font-size:12px;font-style:italic;">Nenhum gasto detectado. Confirme se o texto tem linhas no formato "DD/MM Descrição R$ 12,34"</div>';
        if (btnImp) { btnImp.disabled = true; btnImp.style.opacity = 0.5; btnImp.style.cursor = 'not-allowed'; }
        return;
    }

    var categorias = ['Alimentação','Transporte','Lazer','Assinaturas','Mercado','Saúde','Vestuário','Outros'];

    var total = _impLinhas.filter(function(l){ return l.incluir; }).reduce(function(s,l){ return s + (l.isCredito ? -l.valor : l.valor); }, 0);
    var qtdMarcados = _impLinhas.filter(function(l){ return l.incluir; }).length;

    var html = '<div style="background:rgba(139,92,246,0.05);border:1px solid rgba(139,92,246,0.20);border-radius:8px;padding:8px 12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;font-size:12px;">' +
        '<span style="color:var(--text-main);font-weight:700;">' + qtdMarcados + ' de ' + _impLinhas.length + ' selecionados</span>' +
        '<span style="font-family:JetBrains Mono,monospace;font-weight:800;color:#a78bfa;">Total: R$ ' + total.toFixed(2).replace('.', ',') + '</span>' +
    '</div>';

    html += '<div style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:10px;overflow:hidden;">';

    _impLinhas.forEach(function(l, i){
        var catOpts = categorias.map(function(c){
            return '<option value="' + c + '"' + (c === l.categoria ? ' selected' : '') + '>' + c + '</option>';
        }).join('');
        html += '<div style="display:grid;grid-template-columns:24px 60px 1fr 80px 100px;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid rgba(255,255,255,0.04);font-size:11px;' + (l.incluir ? '' : 'opacity:0.4;') + '">' +
            '<input type="checkbox" ' + (l.incluir ? 'checked' : '') + ' onchange="_impLinhas[' + i + '].incluir=this.checked;_impRenderPreview()" style="accent-color:#8b5cf6;cursor:pointer;">' +
            '<div style="color:var(--text-dim);font-family:JetBrains Mono,monospace;">' + _esc(l.data) + '</div>' +
            '<div style="color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(l.descricao) + (l.totalParcelas > 1 ? ' <span style="color:var(--text-dim);">(' + l.parcelaAtual + '/' + l.totalParcelas + ')</span>' : '') + '</div>' +
            '<div style="text-align:right;font-family:JetBrains Mono,monospace;font-weight:700;color:' + (l.isCredito ? '#34d399' : '#f97316') + ';">' + (l.isCredito ? '-' : '') + 'R$' + l.valor.toFixed(2).replace('.', ',') + '</div>' +
            '<select onchange="_impLinhas[' + i + '].categoria=this.value" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:2px 4px;border-radius:5px;font-family:inherit;font-size:10px;">' + catOpts + '</select>' +
        '</div>';
    });
    html += '</div>';

    preview.innerHTML = html;
    if (btnImp) {
        var podeImportar = qtdMarcados > 0;
        btnImp.disabled = !podeImportar;
        btnImp.style.opacity = podeImportar ? 1 : 0.5;
        btnImp.style.cursor = podeImportar ? 'pointer' : 'not-allowed';
        btnImp.textContent = 'Importar ' + qtdMarcados + ' gasto' + (qtdMarcados !== 1 ? 's' : '');
    }
}
async function _impConfirmarImportacao() {
    var cartaoId = parseInt(document.getElementById('imp-cartao').value);
    var mesFatura = document.getElementById('imp-mes').value; // YYYY-MM
    if (!cartaoId || !mesFatura) { alert('Selecione cartão e mês'); return; }

    var marcados = _impLinhas.filter(function(l){ return l.incluir; });
    if (marcados.length === 0) { alert('Nenhum item marcado'); return; }

    if (!confirm('Importar ' + marcados.length + ' gastos pra este cartão?')) return;

    var parcelas = _ler('fin-parcelas') || [];
    var anoBase = parseInt(mesFatura.split('-')[0]);
    var mesBase = parseInt(mesFatura.split('-')[1]) - 1; // 0-indexed

    marcados.forEach(function(l){
        var totalP = l.totalParcelas || 1;
        var parcelaAtualBase = l.parcelaAtual || 1;
        // Se for parcelado, cria da parcela atual até a última, cada uma no mês seguinte
        for (var p = parcelaAtualBase; p <= totalP; p++) {
            var offset = p - parcelaAtualBase;
            var d = new Date(anoBase, mesBase + offset, 1);
            var mesP = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
            parcelas.push({
                id: Date.now() + Math.floor(Math.random() * 100000) + p,
                cartaoId: cartaoId,
                descricao: l.descricao,
                valor: l.valor,
                categoria: l.categoria,
                parcelaAtual: p,
                totalParcelas: totalP,
                mesParcela: mesP,
                dataCompra: l.data,
                paga: false,
                importado: true
            });
        }
    });

    try {
        await _salvar('fin-parcelas', parcelas);
        document.getElementById('imp-fatura-modal')?.remove();
        if (typeof renderCartoes === 'function') renderCartoes();
        alert('✓ ' + marcados.length + ' gastos importados!');
    } catch(err) {
        alert('Erro ao importar: ' + err.message);
    }
}
function renderCartoes() {
    const cartoes  = _ler('fin-cartoes')  || [];
    const parcelas = _ler('fin-parcelas') || [];
    const metas    = _ler('fin-cc-metas') || [];
    const mes      = document.getElementById('ccMes')?.value || new Date().toISOString().slice(0, 7);
    const lista    = document.getElementById('cc-lista');
    if (!lista) return;

    if (!cartoes.length) {
        lista.innerHTML = '<div class="no-data" style="padding:40px;text-align:center;"><div style="font-size:40px;margin-bottom:12px;">💳</div><div style="color:var(--text-muted);">Nenhum cartão cadastrado</div><button onclick="abrirFormCartao()" class="btn-primary" style="margin-top:16px;">+ Adicionar Cartão</button></div>';
        return;
    }

    lista.innerHTML = cartoes.map(function(c) {
        // Parcelas deste cartão no mês selecionado
        const parcelasMes = parcelas.filter(function(p) {
            return p.cartaoId === c.id && p.mesParcela === mes;
        });
        const totalMes    = parcelasMes.reduce(function(s, p) { return s + (p.valor || 0); }, 0);
        const totalPago   = parcelasMes.filter(function(p) { return p.paga; }).reduce(function(s, p) { return s + (p.valor || 0); }, 0);
        const pctLimite   = c.limite > 0 ? Math.min((totalMes / c.limite) * 100, 100) : 0;
        const corLimite   = pctLimite > 85 ? 'var(--red)' : pctLimite > 60 ? '#ffc107' : 'var(--green)';

        // Gastos por categoria no mês
        const porCat = {};
        parcelasMes.forEach(function(p) {
            var cat = p.categoria || 'Outros';
            if (!porCat[cat]) porCat[cat] = 0;
            porCat[cat] += p.valor || 0;
        });

        // Metas deste cartão
        const metasCartao = metas.filter(function(m) { return m.cartaoId === c.id; });

        const bandeiras = { visa:'💙 Visa', mastercard:'🔴 Mastercard', elo:'🟡 Elo', amex:'🟢 Amex', hipercard:'🔶 Hipercard', picpay:'🟩 PicPay', nubank:'🟣 Nubank', outro:'💳 Outro' };
        const nomeBand  = bandeiras[c.bandeira] || c.bandeira || '💳';

        const htmlParcelas = parcelasMes.length ? parcelasMes.map(function(p) {
            const caixas = _ler('fin-caixas') || [];
            const cx     = caixas.find(function(x) { return x.id === p.caixaId; });
            return '<div class="cc-parcela' + (p.paga ? ' paga' : '') + '">' +
                '<div style="flex:1;min-width:0;">' +
                    '<div style="font-weight:600;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + (p.descricao || '—') + '</div>' +
                    '<div style="font-size:10px;color:var(--text-dim);">' + (p.categoria || '') + (cx ? ' · ' + cx.nome : '') + ' · ' + p.parcelaAtual + '/' + p.totalParcelas + '</div>' +
                '</div>' +
                '<div style="text-align:right;flex-shrink:0;">' +
                    '<div style="font-weight:700;color:var(--blue);">R$ ' + (p.valor || 0).toFixed(0) + '</div>' +
                '</div>' +
                (p.paga
                    ? '<span style="font-size:10px;color:var(--green);font-weight:700;flex-shrink:0;">✅ Paga</span>'
                    : '<button onclick="pagarParcela(' + p.id + ')" style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:4px 8px;border-radius:6px;cursor:pointer;font-size:10px;font-weight:700;font-family:inherit;flex-shrink:0;">Marcar paga</button>') +
                '<button onclick="deletarParcela(' + p.id + ')" style="background:rgba(244,63,94,0.08);border:1px solid rgba(244,63,94,0.2);color:var(--red);padding:4px 7px;border-radius:6px;cursor:pointer;font-size:10px;font-family:inherit;flex-shrink:0;">🗑️</button>' +
            '</div>';
        }).join('') : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:12px 0;">Sem lançamentos neste mês</div>';

        const htmlMetas = metasCartao.length ? '<div style="margin-top:10px;">' +
            '<div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;font-weight:700;margin-bottom:6px;">🎯 Metas de gasto</div>' +
            metasCartao.map(function(m) {
                const gasto   = porCat[m.categoria] || 0;
                const pct     = m.limite > 0 ? Math.min((gasto / m.limite) * 100, 100) : 0;
                const cor     = pct > 90 ? 'var(--red)' : pct > 70 ? '#ffc107' : 'var(--green)';
                return '<div style="margin-bottom:8px;">' +
                    '<div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;">' +
                        '<span style="color:var(--text-main);font-weight:600;">' + m.categoria + '</span>' +
                        '<span style="color:' + cor + ';font-weight:700;">R$ ' + gasto.toFixed(0) + ' / R$ ' + m.limite.toFixed(0) + '</span>' +
                    '</div>' +
                    '<div class="cc-meta-bar"><div class="cc-meta-fill" style="width:' + pct + '%;background:' + cor + ';"></div></div>' +
                '</div>';
            }).join('') +
            '<button onclick="abrirFormMeta(' + c.id + ')" style="font-size:11px;color:var(--purple);background:none;border:1px dashed var(--purple);padding:4px 10px;border-radius:6px;cursor:pointer;font-family:inherit;margin-top:4px;">+ Nova meta</button>' +
        '</div>' : '<button onclick="abrirFormMeta(' + c.id + ')" style="margin-top:8px;font-size:11px;color:var(--purple);background:none;border:1px dashed var(--purple);padding:4px 10px;border-radius:6px;cursor:pointer;font-family:inherit;">+ Definir metas de gasto</button>';

        return '<div class="cc-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">' +
                '<div>' +
                    '<div style="font-size:15px;font-weight:800;color:var(--text-main);">' + c.nome + '</div>' +
                    '<div style="font-size:11px;color:var(--text-muted);">' + nomeBand + ' · Vence dia ' + c.diaVencimento + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:6px;">' +
                    '<button onclick="abrirLancamento(' + c.id + ')" class="btn-primary" style="font-size:11px;padding:5px 10px;">+ Lançar</button>' +
                    '<button onclick="abrirFormCartao(' + c.id + ')" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:5px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;">✏️</button>' +
                    '<button onclick="deletarCartao(' + c.id + ')" style="background:none;border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:5px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-family:inherit;">🗑️</button>' +
                '</div>' +
            '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">' +
                '<span style="color:var(--text-muted);">Fatura ' + mes + '</span>' +
                '<span style="font-weight:800;color:' + corLimite + ';">R$ ' + totalMes.toFixed(0) + ' <span style="color:var(--text-dim);font-weight:400;">/ R$ ' + c.limite.toFixed(0) + '</span></span>' +
            '</div>' +
            '<div class="cc-limit-bar"><div class="cc-limit-fill" style="width:' + pctLimite + '%;background:' + corLimite + ';"></div></div>' +
            (totalPago > 0 ? '<div style="font-size:10px;color:var(--green);margin-top:4px;">✅ Pago: R$ ' + totalPago.toFixed(0) + ' · Pendente: R$ ' + (totalMes - totalPago).toFixed(0) + '</div>' : '') +
            htmlMetas +
            '<div style="margin-top:12px;">' +
                '<div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;font-weight:700;margin-bottom:6px;">📄 Parcelas do mês</div>' +
                htmlParcelas +
            '</div>' +
        '</div>';
    }).join('');
}
// ── Formulário: Cartão ──
function abrirFormCartao(editId) {
    const cartoes = _ler('fin-cartoes') || [];
    const c       = editId ? cartoes.find(function(x) { return x.id === editId; }) : null;
    const bandeiras = ['visa','mastercard','elo','amex','hipercard','picpay','nubank','outro'];
    const bLabels   = { visa:'💙 Visa', mastercard:'🔴 Mastercard', elo:'🟡 Elo', amex:'🟢 Amex', hipercard:'🔶 Hipercard', picpay:'🟩 PicPay', nubank:'🟣 Nubank', outro:'💳 Outro' };

    _modalBase('modal-cartao', (c ? '✏️ Editar' : '💳 Novo') + ' Cartão',
        '<div class="form-group"><label>Nome do cartão *</label>' +
        '<input type="text" id="cc-nome" value="' + (c ? c.nome : '') + '" placeholder="Ex: Nubank Pessoal" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Bandeira</label>' +
        '<select id="cc-band" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        bandeiras.map(function(b) { return '<option value="' + b + '"' + (c && c.bandeira === b ? ' selected' : '') + '>' + bLabels[b] + '</option>'; }).join('') +
        '</select></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Limite (R$) *</label>' +
        '<input type="number" id="cc-limite" value="' + (c ? c.limite : '') + '" placeholder="5000" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Dia vencimento *</label>' +
        '<input type="number" id="cc-dia" value="' + (c ? c.diaVencimento : '') + '" placeholder="10" min="1" max="31" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>',
        '<button onclick="salvarCartao(' + (editId || 'null') + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar</button>' +
        '<button onclick="document.getElementById(\x27modal-cartao\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarCartao(editId) {
    const nome  = document.getElementById('cc-nome')?.value.trim();
    const band  = document.getElementById('cc-band')?.value;
    const limite= parseFloat(document.getElementById('cc-limite')?.value) || 0;
    const dia   = parseInt(document.getElementById('cc-dia')?.value) || 1;
    if (!nome) { alert('Informe o nome do cartão'); return; }
    const cartoes = _ler('fin-cartoes') || [];
    if (editId) {
        const idx = cartoes.findIndex(function(c) { return c.id === editId; });
        if (idx >= 0) cartoes[idx] = Object.assign(cartoes[idx], { nome, bandeira: band, limite, diaVencimento: dia });
    } else {
        cartoes.push({ id: Date.now() + Math.floor(Math.random() * 1000), nome, bandeira: band, limite, diaVencimento: dia, criadoEm: new Date().toISOString() });
    }
    await _salvar('fin-cartoes', cartoes);
    document.getElementById('modal-cartao')?.remove();
    renderCartoes();
}
async function deletarCartao(id) {
    if (!confirm('Excluir este cartão? Todos os lançamentos serão removidos.')) return;
    await _salvar('fin-cartoes', (_ler('fin-cartoes') || []).filter(function(c) { return c.id !== id; }));
    await _salvar('fin-parcelas', (_ler('fin-parcelas') || []).filter(function(p) { return p.cartaoId !== id; }));
    await _salvar('fin-cc-metas', (_ler('fin-cc-metas') || []).filter(function(m) { return m.cartaoId !== id; }));
    renderCartoes();
}
// ── Formulário: Lançamento ──
function abrirLancamento(cartaoId) {
    const caixas = _ler('fin-caixas') || [];
    const cats   = new Set();
    (_ler('fin-parcelas') || []).forEach(function(p) { if (p.categoria) cats.add(p.categoria); });
    (_ler('fin-cc-metas') || []).forEach(function(m) { if (m.categoria) cats.add(m.categoria); });
    const datalistCats = Array.from(cats).map(function(c) { return '<option value="' + c + '">'; }).join('');

    const checkboxesCaixas = caixas.map(function(cx) {
        return '<label style="display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--bg-hover);border:1px solid var(--border);border-radius:8px;cursor:pointer;font-size:12px;font-weight:600;">' +
            '<input type="checkbox" name="lc-caixas" value="' + cx.id + '" style="accent-color:var(--purple);width:15px;height:15px;cursor:pointer;">' +
            cx.nome + '</label>';
    }).join('');

    _modalBase('modal-lancamento', '➕ Novo Lançamento',
        '<div class="form-group"><label>Descrição *</label>' +
        '<input type="text" id="lc-desc" placeholder="Ex: Academia, Software, Mesa..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        // Tipo: parcelado ou recorrente
        '<div class="form-group"><label>Tipo de cobrança</label>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px;">' +
        '<label style="cursor:pointer;background:var(--bg-surface);border:2px solid rgba(59,130,246,0.4);border-radius:8px;padding:10px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;" onclick="toggleTipoLancamento(this)">' +
        '<input type="radio" name="lc-tipo" id="lc-tipo-parc" value="parcelado" checked style="accent-color:var(--blue);">' +
        '<div><div style="color:var(--blue);">📦 Parcelado</div><div style="font-size:10px;color:var(--text-dim);">Ex: Móvel, eletrônico</div></div></label>' +
        '<label style="cursor:pointer;background:var(--bg-surface);border:2px solid rgba(167,139,250,0.4);border-radius:8px;padding:10px;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;" onclick="toggleTipoLancamento(this)">' +
        '<input type="radio" name="lc-tipo" id="lc-tipo-rec" value="recorrente" style="accent-color:var(--purple);">' +
        '<div><div style="color:#a78bfa;">🔁 Recorrente</div><div style="font-size:10px;color:var(--text-dim);">Ex: Academia, assinatura</div></div></label>' +
        '</div></div>' +

        // Valor + parcelas (parcelado) / valor mensal (recorrente)
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label id="lc-label-valor">Valor total (R$) *</label>' +
        '<input type="number" id="lc-valor" placeholder="0,00" step="0.01" oninput="calcParcelaPreview()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group" id="lc-parc-group"><label>Nº de parcelas</label>' +
        '<input type="number" id="lc-parcelas" value="1" min="1" max="48" oninput="calcParcelaPreview()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +
        '<div id="lc-preview" style="background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.2);border-radius:8px;padding:8px;font-size:12px;color:var(--blue);margin-bottom:10px;display:none;"></div>' +

        // Categoria + mês inicial
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Categoria</label>' +
        '<input type="text" id="lc-cat" placeholder="Ex: Academia, Software..." list="lc-cat-list" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<datalist id="lc-cat-list">' + datalistCats + '</datalist></div>' +
        '<div class="form-group"><label>Mês inicial</label>' +
        '<input type="month" id="lc-mes" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +

        // Caixas (múltipla seleção)
        '<div class="form-group"><label>Vincular ao(s) caixa(s)</label>' +
        '<div style="display:flex;flex-direction:column;gap:6px;margin-top:4px;">' +
        checkboxesCaixas +
        '</div></div>',

        '<button onclick="salvarLancamento(' + cartaoId + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Lançar</button>' +
        '<button onclick="document.getElementById(\x27modal-lancamento\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
    setTimeout(function() {
        var el = document.getElementById('lc-mes');
        if (el) el.value = new Date().toISOString().slice(0, 7);
    }, 50);
}
function toggleTipoLancamento(labelEl) {
    var tipo = labelEl.querySelector('input[type=radio]')?.value;
    var lblValor = document.getElementById('lc-label-valor');
    var parcGroup = document.getElementById('lc-parc-group');
    if (tipo === 'recorrente') {
        if (lblValor) lblValor.textContent = 'Valor mensal (R$) *';
        if (parcGroup) parcGroup.style.display = 'none';
    } else {
        if (lblValor) lblValor.textContent = 'Valor total (R$) *';
        if (parcGroup) parcGroup.style.display = '';
    }
    calcParcelaPreview();
}
function calcParcelaPreview() {
    var val = parseFloat(document.getElementById('lc-valor')?.value) || 0;
    var n   = parseInt(document.getElementById('lc-parcelas')?.value) || 1;
    var el  = document.getElementById('lc-preview');
    if (!el) return;
    if (val > 0 && n > 0) {
        el.style.display = 'block';
        el.textContent   = n + 'x de R$ ' + (val / n).toFixed(2) + ' = R$ ' + val.toFixed(2) + ' total';
    } else {
        el.style.display = 'none';
    }
}
async function salvarLancamento(cartaoId) {
    var desc   = document.getElementById('lc-desc')?.value.trim();
    var valor  = parseFloat(document.getElementById('lc-valor')?.value) || 0;
    var nParc  = parseInt(document.getElementById('lc-parcelas')?.value) || 1;
    var cat    = document.getElementById('lc-cat')?.value.trim() || 'Outros';
    var mesIni = document.getElementById('lc-mes')?.value || new Date().toISOString().slice(0, 7);
    var tipo   = document.querySelector('input[name="lc-tipo"]:checked')?.value || 'parcelado';
    if (!desc)       { alert('Informe a descrição'); return; }
    if (valor <= 0)  { alert('Informe o valor'); return; }

    // Caixas selecionados (múltiplos checkboxes)
    var caixasSel = Array.from(document.querySelectorAll('input[name="lc-caixas"]:checked'))
                         .map(function(el) { return parseInt(el.value); });
    // Se nenhum selecionado, caixasSel = [null] para salvar sem caixa
    if (!caixasSel.length) caixasSel = [null];

    var parcelas = _ler('fin-parcelas') || [];
    var anoIni   = parseInt(mesIni.slice(0, 4));
    var mesIniN  = parseInt(mesIni.slice(5, 7));
    var grupoId  = Date.now() + Math.floor(Math.random() * 1000); // ID de grupo p/ recorrentes

    if (tipo === 'recorrente') {
        // Recorrente: gera 12 meses à frente por padrão, vincula a cada caixa selecionado
        var mesesGerados = 12;
        caixasSel.forEach(function(cxId, ci) {
            for (var i = 0; i < mesesGerados; i++) {
                var m  = mesIniN + i;
                var a  = anoIni + Math.floor((m - 1) / 12);
                var mm = ((m - 1) % 12) + 1;
                var mesParcela = a + '-' + String(mm).padStart(2, '0');
                parcelas.push({
                    id:            grupoId + (ci * 1000) + i + 1,
                    cartaoId,
                    grupoId,
                    descricao:     desc,
                    valor:         parseFloat(valor.toFixed(2)),
                    categoria:     cat,
                    mesParcela,
                    parcelaAtual:  i + 1,
                    totalParcelas: mesesGerados,
                    caixaId:       cxId,
                    recorrente:    true,
                    paga:          false,
                    criadoEm:      new Date().toISOString()
                });
            }
        });
    } else {
        // Parcelado: divide o valor pelo nº de parcelas, vincula a cada caixa (cada caixa paga a parcela completa ou dividida)
        var valorParc = parseFloat((valor / nParc).toFixed(2));
        var valorPorCaixa = caixasSel.length > 1
            ? parseFloat((valorParc / caixasSel.length).toFixed(2))
            : valorParc;

        caixasSel.forEach(function(cxId, ci) {
            for (var i = 0; i < nParc; i++) {
                var m  = mesIniN + i;
                var a  = anoIni + Math.floor((m - 1) / 12);
                var mm = ((m - 1) % 12) + 1;
                var mesParcela = a + '-' + String(mm).padStart(2, '0');
                parcelas.push({
                    id:            grupoId + (ci * 1000) + i + 1,
                    cartaoId,
                    grupoId,
                    descricao:     desc + (caixasSel.length > 1 ? ' (rateio)' : ''),
                    valor:         valorPorCaixa,
                    categoria:     cat,
                    mesParcela,
                    parcelaAtual:  i + 1,
                    totalParcelas: nParc,
                    caixaId:       cxId,
                    recorrente:    false,
                    paga:          false,
                    criadoEm:      new Date().toISOString()
                });
            }
        });
    }

    try {
        console.log('[SalvarLancamento] Enviando', parcelas.length, 'parcelas ao Supabase');
        await _salvar('fin-parcelas', parcelas);
        console.log('[SalvarLancamento] ✅ Salvo com sucesso');
        document.getElementById('modal-lancamento')?.remove();
        renderCartoes();
        renderContasList();
        renderFinVisaoGeral();
    } catch(err) {
        console.error('[SalvarLancamento] ❌ Erro detalhado:', err);
        console.error('[SalvarLancamento] Payload que tentou salvar:', parcelas);
        alert('❌ Erro ao salvar: ' + (err.message || 'desconhecido') + '\n\nAbra F12 → Console pra ver detalhes completos.');
    }
}
// Decide se a saída deduz do lucro ou do faturamento
// Usa o lucro disponível primeiro; se insuficiente, usa faturamento
function _categoriaSaida(caixaId, valor) {
    var s = calcularSaldoCaixa(caixaId);
    return s.lucroTotal >= valor ? 'saida_lucro' : 'saida_faturamento';
}
async function pagarFaturaCartaoCaixa(caixaId, cartaoId, parcial) {
    const mesAtual  = new Date().toISOString().slice(0, 7);
    const parcelas  = _ler('fin-parcelas') || [];
    const pendentes = parcelas.filter(function(p) {
        return p.cartaoId === cartaoId && p.caixaId == caixaId && p.mesParcela === mesAtual && !p.paga;
    });
    if (!pendentes.length) return;
    const totalPend = pendentes.reduce(function(s, p) { return s + (p.valor||0); }, 0);
    const cartoes   = _ler('fin-cartoes') || [];
    const ct        = cartoes.find(function(c) { return c.id === cartaoId; });
    const nomeCt    = ct ? ct.nome : 'Cartão';

    var valorPagar = totalPend;
    if (parcial) {
        var input = prompt('Valor a pagar (' + nomeCt + ' — pendente R$ ' + totalPend.toFixed(2) + ':');
        if (!input) return;
        valorPagar = parseFloat(input.replace(',', '.')) || 0;
        if (valorPagar <= 0 || valorPagar > totalPend) { alert('Valor inválido'); return; }
    }

    // Marcar parcelas como pagas (começando pelas menores) até cobrir o valor
    var restante = valorPagar;
    var novasParcelas = parcelas.map(function(p) {
        if (p.cartaoId === cartaoId && p.caixaId == caixaId && p.mesParcela === mesAtual && !p.paga && restante > 0) {
            if (restante >= (p.valor||0)) {
                restante -= (p.valor||0);
                return Object.assign({}, p, { paga: true, pagaEm: new Date().toISOString() });
            }
        }
        return p;
    });
    await _salvar('fin-parcelas', novasParcelas);

    // Registrar saída — deduz do lucro se disponível, senão do faturamento
    var cxIdNum = typeof caixaId === 'string' ? parseInt(caixaId) : caixaId;
    var catSaida = _categoriaSaida(cxIdNum, valorPagar);
    const movs = _ler('fin-movs') || [];
    movs.push({
        id:         Date.now() + Math.floor(Math.random() * 1000),
        tipo:       'saida',
        caixaId:    cxIdNum,
        valor:      parseFloat(valorPagar.toFixed(2)),
        categoria:  catSaida,
        deducao:    catSaida === 'saida_lucro' ? 'lucro' : 'faturamento',
        descricao:  'Fatura ' + nomeCt + ' — ' + mesAtual + (parcial ? ' (parcial)' : ''),
        data:       _hojeLocal(),
        criadoEm:   new Date().toISOString(),
        autoGerado: true
    });
    await _salvar('fin-movs', movs);

    renderContasList();
    renderCartoes();
    renderFinVisaoGeral();
}
async function pagarParcela(id) {
    var parcelas = _ler('fin-parcelas') || [];
    var idx = parcelas.findIndex(function(p) { return p.id === id; });
    if (idx < 0) return;
    parcelas[idx].paga      = true;
    parcelas[idx].pagaEm    = new Date().toISOString();
    await _salvar('fin-parcelas', parcelas);
    renderCartoes();
    renderContasList();
}
async function deletarParcela(id) {
    if (!confirm('Excluir apenas esta parcela?')) return;
    await _salvar('fin-parcelas', (_ler('fin-parcelas') || []).filter(function(p) { return p.id !== id; }));
    renderCartoes();
    renderContasList();
}
// ── Formulário: Meta de gasto ──
function abrirFormMeta(cartaoId) {
    _modalBase('modal-cc-meta', '🎯 Nova Meta de Gasto',
        '<div class="form-group"><label>Categoria *</label>' +
        '<input type="text" id="mt-cat" placeholder="Ex: Mercado, Suplementos, Combustível..." list="mt-cat-list" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<datalist id="mt-cat-list">' +
        (function() {
            var cats = new Set();
            (_ler('fin-parcelas') || []).forEach(function(p) { if (p.categoria) cats.add(p.categoria); });
            (_ler('fin-cc-metas') || []).forEach(function(m) { if (m.categoria) cats.add(m.categoria); });
            return Array.from(cats).map(function(c) { return '<option value="' + c + '">'; }).join('');
        })() +
        '</datalist></div>' +
        '<div class="form-group"><label>Limite mensal (R$) *</label>' +
        '<input type="number" id="mt-limite" placeholder="2000" step="10" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>',
        '<button onclick="salvarMeta(' + cartaoId + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar Meta</button>' +
        '<button onclick="document.getElementById(\x27modal-cc-meta\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarMeta(cartaoId) {
    var cat    = document.getElementById('mt-cat')?.value.trim();
    var limite = parseFloat(document.getElementById('mt-limite')?.value) || 0;
    if (!cat) { alert('Informe a categoria'); return; }
    if (limite <= 0) { alert('Informe o limite'); return; }
    var metas = _ler('fin-cc-metas') || [];
    // Checar se já existe meta para essa categoria neste cartão
    var existe = metas.findIndex(function(m) { return m.cartaoId === cartaoId && m.categoria === cat; });
    if (existe >= 0) {
        metas[existe].limite = limite;
    } else {
        metas.push({ id: Date.now() + Math.floor(Math.random() * 1000), cartaoId, categoria: cat, limite, criadoEm: new Date().toISOString() });
    }
    await _salvar('fin-cc-metas', metas);
    document.getElementById('modal-cc-meta')?.remove();
    renderCartoes();
}
