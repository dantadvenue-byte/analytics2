// Bloco de notas

// ═══════════════════════════════════════════════════════════════
// ═══════════════════════════════════════════════════════════════
// OPERAÇÕES → NOTAS (estilo iPhone com pastas + editor rico)
// ═══════════════════════════════════════════════════════════════
var _opNotaAtivaId = null;
var _opPastaAtivaId = 'todas'; // 'todas' = mostrar todas
var _opNotasSaveTimer = null;
var _opNotasBuscar = '';
var _opNotasMobileView = 'lista'; // mobile: 'pastas' | 'lista' | 'editor'
function _opNotasLer()   { return _ler('notas') || []; }
function _opPastasLer()  { return _ler('notas-pastas') || {}; }
function _opNotasHtmlToText(html) {
    var d = document.createElement('div');
    d.innerHTML = html || '';
    return (d.textContent || '').trim();
}
function _opNotasTituloDe(nota) {
    var texto = _opNotasHtmlToText(nota.corpo);
    if (!texto) return 'Nova nota';
    var primeira = texto.split('\n')[0].trim();
    return primeira || 'Nova nota';
}
function _opNotasPreviewDe(nota) {
    var texto = _opNotasHtmlToText(nota.corpo);
    var linhas = texto.split('\n').filter(function(l){ return l.trim(); });
    return linhas.slice(1).join(' ').trim() || 'Sem texto adicional';
}
function _opNotasDataRelativa(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var agora = new Date();
    var diff = (agora - d) / 1000;
    if (diff < 60) return 'Agora';
    if (diff < 3600) return Math.floor(diff/60) + ' min';
    if (diff < 86400 && d.toDateString() === agora.toDateString()) {
        return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
    var ontem = new Date(agora); ontem.setDate(agora.getDate() - 1);
    if (d.toDateString() === ontem.toDateString()) return 'Ontem';
    if (diff < 86400 * 7) return d.toLocaleDateString('pt-BR', { weekday: 'short' });
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}
function _opNotasDataCompleta(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    var meses = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    return d.getDate() + ' de ' + meses[d.getMonth()] + '. de ' + d.getFullYear() + ' · ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function _opRenderNotas() {
    var el = document.getElementById('op-notas-tab');
    if (!el) return;

    var notas = _opNotasLer().slice().sort(function(a,b){
        return new Date(b.atualizadoEm || 0) - new Date(a.atualizadoEm || 0);
    });
    var pastas = _opPastasLer();

    // Filtrar por pasta
    var notasFiltradas = _opPastaAtivaId === 'todas'
        ? notas
        : notas.filter(function(n){ return String(n.pasta || '') === String(_opPastaAtivaId); });

    // Filtro busca
    if (_opNotasBuscar) {
        var q = _opNotasBuscar.toLowerCase();
        notasFiltradas = notasFiltradas.filter(function(n){
            return _opNotasHtmlToText(n.corpo).toLowerCase().includes(q);
        });
    }

    // Nota ativa
    if (_opNotaAtivaId && !notas.find(function(n){ return n.id === _opNotaAtivaId; })) {
        _opNotaAtivaId = null;
    }

    var isMobile = window.innerWidth <= 700;
    var notaAtiva = notas.find(function(n){ return n.id === _opNotaAtivaId; });

    // Contagem por pasta
    var contagemPasta = { todas: notas.length };
    notas.forEach(function(n){
        var pid = String(n.pasta || 'sem-pasta');
        contagemPasta[pid] = (contagemPasta[pid] || 0) + 1;
    });

    // Header sempre
    var html =
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:14px;">' +
            '<div>' +
                '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.20em;font-weight:700;margin-bottom:6px;">◆ OPERAÇÕES · NOTAS</div>' +
                '<div style="font-size:22px;font-weight:800;color:var(--text-main);letter-spacing:-0.03em;">' + notas.length + ' nota' + (notas.length !== 1 ? 's' : '') + '</div>' +
            '</div>' +
            '<button onclick="_opNotasNova()" style="background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:10px 16px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">+ Nova nota</button>' +
        '</div>';

    if (isMobile) {
        if (_opNotasMobileView === 'pastas') {
            html += _opNotasRenderPastas(pastas, contagemPasta, true);
        } else if (_opNotasMobileView === 'lista') {
            html += '<div style="display:flex;gap:8px;margin-bottom:10px;">' +
                '<button onclick="_opNotasMobileView=\'pastas\';_opRenderNotas()" style="background:rgba(139,92,246,0.10);border:1px solid rgba(139,92,246,0.30);color:#a78bfa;padding:6px 12px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;">📁 ' + (_opPastaAtivaId === 'todas' ? 'Todas' : (pastas[_opPastaAtivaId]?.nome || 'Pasta')) + '</button>' +
            '</div>';
            html += _opNotasRenderLista(notasFiltradas, true);
        } else if (_opNotasMobileView === 'editor' && notaAtiva) {
            html += _opNotasRenderEditor(notaAtiva, pastas, true);
        }
        el.innerHTML = html;
        _opNotasAtivarEditor();
        return;
    }

    // Desktop: 3 colunas
    html += '<div style="display:grid;grid-template-columns:200px 300px 1fr;gap:14px;min-height:600px;">' +
        _opNotasRenderPastas(pastas, contagemPasta, false) +
        _opNotasRenderLista(notasFiltradas, false) +
        (notaAtiva ? _opNotasRenderEditor(notaAtiva, pastas, false) : _opNotasRenderVazio()) +
    '</div>';

    el.innerHTML = html;
    _opNotasAtivarEditor();
}
function _opNotasRenderPastas(pastas, contagem, mobile) {
    var lista = Object.values(pastas);
    var html = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:2px;' + (mobile ? '' : 'max-height:70vh;overflow-y:auto;') + '">' +
        '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;padding:4px 8px 6px;">Pastas</div>' +
        _opNotasBtnPasta('todas', '📚 Todas', contagem.todas || 0, mobile) +
        lista.map(function(p){
            return _opNotasBtnPasta(p.id, '📁 ' + p.nome, contagem[p.id] || 0, mobile);
        }).join('') +
        '<button onclick="_opNotasNovaPasta()" style="background:none;border:1px dashed rgba(139,92,246,0.30);color:#a78bfa;padding:8px 10px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:600;text-align:left;margin-top:8px;">+ Nova pasta</button>' +
    '</div>';
    return html;
}
function _opNotasBtnPasta(pid, label, count, mobile) {
    var isAtiva = String(_opPastaAtivaId) === String(pid);
    var acao = mobile
        ? 'onclick="_opPastaAtivaId=\'' + pid + '\';_opNotasMobileView=\'lista\';_opRenderNotas()"'
        : 'onclick="_opPastaAtivaId=\'' + pid + '\';_opRenderNotas()"';
    var removerBtn = (pid !== 'todas' ? ' <span onclick="event.stopPropagation();_opNotasExcluirPasta(\'' + pid + '\')" style="color:var(--text-dim);cursor:pointer;padding:0 4px;" title="Excluir pasta">×</span>' : '');
    return '<div ' + acao + ' style="cursor:pointer;padding:7px 10px;border-radius:6px;background:' + (isAtiva ? 'rgba(139,92,246,0.15)' : 'transparent') + ';display:flex;justify-content:space-between;align-items:center;font-size:12px;color:' + (isAtiva ? '#a78bfa' : 'var(--text-main)') + ';font-weight:' + (isAtiva ? '700' : '500') + ';">' +
        '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(label) + '</span>' +
        '<span style="font-size:10px;color:var(--text-dim);flex-shrink:0;margin-left:6px;">' + count + removerBtn + '</span>' +
    '</div>';
}
function _opNotasRenderLista(notas, mobile) {
    var html = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:4px;' + (mobile ? '' : 'max-height:70vh;overflow-y:auto;') + '">' +
        '<input type="text" id="op-notas-busca" value="' + _esc(_opNotasBuscar) + '" placeholder="🔍 Buscar" oninput="_opNotasFiltrar(this.value)" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 12px;border-radius:8px;font-family:inherit;font-size:12px;margin-bottom:6px;">';

    if (notas.length === 0) {
        html += '<div style="text-align:center;padding:40px 20px;color:var(--text-dim);font-size:12px;font-style:italic;">' + (_opNotasBuscar ? 'Nenhuma nota encontrada' : 'Nenhuma nota nessa pasta') + '</div>';
    } else {
        notas.forEach(function(n){
            var isAtiva = n.id === _opNotaAtivaId;
            var titulo = _opNotasTituloDe(n);
            var preview = _opNotasPreviewDe(n);
            var data = _opNotasDataRelativa(n.atualizadoEm);
            var acao = mobile
                ? 'onclick="_opNotaAtivaId=' + n.id + ';_opNotasMobileView=\'editor\';_opRenderNotas()"'
                : 'onclick="_opNotasSelecionar(' + n.id + ')"';
            html += '<div ' + acao + ' style="cursor:pointer;padding:10px 12px;border-radius:8px;background:' + (isAtiva ? 'rgba(139,92,246,0.15)' : 'transparent') + ';border:1px solid ' + (isAtiva ? 'rgba(139,92,246,0.35)' : 'transparent') + ';transition:background 0.15s;">' +
                '<div style="font-size:13px;font-weight:700;color:var(--text-main);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:2px;">' + _esc(titulo) + '</div>' +
                '<div style="display:flex;gap:8px;font-size:10px;color:var(--text-dim);align-items:center;">' +
                    '<span style="flex-shrink:0;font-weight:600;">' + data + '</span>' +
                    '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;">' + _esc(preview.slice(0, 60)) + '</span>' +
                '</div>' +
            '</div>';
        });
    }

    html += '</div>';
    return html;
}
function _opNotasRenderEditor(nota, pastas, mobile) {
    var backButton = mobile
        ? '<button onclick="_opNotasMobileView=\'lista\';_opRenderNotas()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:var(--text-muted);padding:6px 12px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;">← Notas</button>'
        : '';

    var pastasOpts = '<option value="">Sem pasta</option>' + Object.values(pastas).map(function(p){
        return '<option value="' + p.id + '"' + (String(nota.pasta || '') === String(p.id) ? ' selected' : '') + '>' + _esc(p.nome) + '</option>';
    }).join('');

    var toolbar =
        '<div style="display:flex;flex-wrap:wrap;gap:2px;align-items:center;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:4px;margin-bottom:10px;">' +
            _opNotasBotaoFmt('bold', 'B', 'font-weight:800;', 'Negrito') +
            _opNotasBotaoFmt('italic', 'I', 'font-style:italic;', 'Itálico') +
            _opNotasBotaoFmt('underline', 'U', 'text-decoration:underline;', 'Sublinhado') +
            '<div style="width:1px;height:20px;background:var(--border);margin:0 3px;"></div>' +
            _opNotasBotaoFmt('formatBlock:h1', 'H1', 'font-weight:800;', 'Título 1') +
            _opNotasBotaoFmt('formatBlock:h2', 'H2', 'font-weight:700;', 'Título 2') +
            _opNotasBotaoFmt('formatBlock:h3', 'H3', 'font-weight:600;', 'Título 3') +
            _opNotasBotaoFmt('formatBlock:p', 'T', '', 'Texto normal') +
            '<div style="width:1px;height:20px;background:var(--border);margin:0 3px;"></div>' +
            _opNotasBotaoFmt('insertUnorderedList', '•', '', 'Lista') +
            _opNotasBotaoFmt('insertOrderedList', '1.', '', 'Lista numerada') +
            '<button onclick="_opNotasInserirChecklist()" title="Checklist" style="background:transparent;border:none;color:var(--text-main);padding:6px 10px;border-radius:5px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:600;">☑</button>' +
        '</div>';

    return '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:14px;display:flex;flex-direction:column;' + (mobile ? '' : 'min-height:600px;max-height:75vh;') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;">' +
            backButton +
            '<select onchange="_opNotasMoverParaPasta(' + nota.id + ',this.value)" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-muted);padding:5px 8px;border-radius:6px;font-family:inherit;font-size:11px;">' + pastasOpts + '</select>' +
            '<button onclick="_opNotasExcluir(' + nota.id + ')" style="background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.30);color:#ef4444;padding:6px 12px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:600;">🗑</button>' +
        '</div>' +
        '<div style="text-align:center;font-size:11px;color:var(--text-dim);margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,0.05);">' + _opNotasDataCompleta(nota.atualizadoEm) + '</div>' +
        toolbar +
        '<div id="op-notas-editor" data-nota-id="' + nota.id + '" contenteditable="true" style="flex:1;width:100%;background:transparent;border:none;color:var(--text-main);font-family:inherit;font-size:14px;line-height:1.6;outline:none;min-height:420px;padding:8px 4px;overflow-y:auto;">' + (nota.corpo || '') + '</div>' +
    '</div>';
}
function _opNotasBotaoFmt(cmd, label, style, title) {
    return '<button onclick="_opNotasExecFmt(\'' + cmd + '\')" title="' + title + '" style="background:transparent;border:none;color:var(--text-main);padding:6px 10px;border-radius:5px;cursor:pointer;font-family:inherit;font-size:12px;' + style + '">' + label + '</button>';
}
function _opNotasRenderVazio() {
    return '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;padding:60px;display:flex;align-items:center;justify-content:center;flex-direction:column;color:var(--text-dim);">' +
        '<div style="font-size:48px;margin-bottom:12px;opacity:0.3;">📝</div>' +
        '<div style="font-size:13px;">Selecione ou crie uma nota</div>' +
    '</div>';
}
// ─── Ativar editor (listener) ───
function _opNotasAtivarEditor() {
    var ed = document.getElementById('op-notas-editor');
    if (!ed) return;
    ed.oninput = function(){
        var id = parseInt(ed.dataset.notaId);
        var html = ed.innerHTML;
        clearTimeout(_opNotasSaveTimer);
        _opNotasSaveTimer = setTimeout(function(){
            _opNotasSalvarSilencioso(id, html);
        }, 800);
    };
    // Delegar clique em checkbox de checklist
    ed.onclick = function(ev){
        if (ev.target && ev.target.matches('input[type=checkbox]')) {
            // Salva depois de mudar
            setTimeout(function(){
                var id = parseInt(ed.dataset.notaId);
                _opNotasSalvarSilencioso(id, ed.innerHTML);
            }, 100);
        }
    };
}
// ─── Executar formatação ───
function _opNotasExecFmt(cmd) {
    var ed = document.getElementById('op-notas-editor');
    if (!ed) return;
    ed.focus();
    if (cmd.startsWith('formatBlock:')) {
        var tag = cmd.split(':')[1];
        document.execCommand('formatBlock', false, tag);
    } else {
        document.execCommand(cmd, false, null);
    }
    // Salvar depois
    var id = parseInt(ed.dataset.notaId);
    clearTimeout(_opNotasSaveTimer);
    _opNotasSaveTimer = setTimeout(function(){
        _opNotasSalvarSilencioso(id, ed.innerHTML);
    }, 500);
}
function _opNotasInserirChecklist() {
    var ed = document.getElementById('op-notas-editor');
    if (!ed) return;
    ed.focus();
    var html = '<div><input type="checkbox" style="margin-right:6px;"> Item</div>';
    document.execCommand('insertHTML', false, html);
    var id = parseInt(ed.dataset.notaId);
    clearTimeout(_opNotasSaveTimer);
    _opNotasSaveTimer = setTimeout(function(){
        _opNotasSalvarSilencioso(id, ed.innerHTML);
    }, 500);
}
// ─── CRUD ───
function _opNotasNova() {
    var notas = _opNotasLer();
    var nova = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        corpo: '',
        pasta: _opPastaAtivaId !== 'todas' ? _opPastaAtivaId : null,
        atualizadoEm: new Date().toISOString(),
        criadoEm: new Date().toISOString()
    };
    notas.push(nova);
    _opNotaAtivaId = nova.id;
    if (window.innerWidth <= 700) _opNotasMobileView = 'editor';
    _salvar('notas', notas).then(function(){
        _opRenderNotas();
        setTimeout(function(){
            var ed = document.getElementById('op-notas-editor');
            if (ed) ed.focus();
        }, 100);
    }).catch(function(err){ alert('Erro ao criar nota: ' + err.message); });
}
function _opNotasSelecionar(id) {
    _opNotaAtivaId = id;
    _opRenderNotas();
    setTimeout(function(){
        var ed = document.getElementById('op-notas-editor');
        if (ed) ed.focus();
    }, 100);
}
// Salva silenciosamente SEM re-renderizar (pra não perder foco/cursor no editor)
async function _opNotasSalvarSilencioso(id, html) {
    var notas = _opNotasLer();
    var nota = notas.find(function(n){ return n.id === id; });
    if (!nota) return;
    nota.corpo = html;
    nota.atualizadoEm = new Date().toISOString();
    try {
        await _salvar('notas', notas);
        // Só atualiza a linha correspondente na lista (título+preview+data) SEM tocar no editor
        _opNotasAtualizarLista(id);
    } catch(err) { console.warn('Erro ao autosalvar nota:', err); }
}
function _opNotasAtualizarLista(id) {
    // Se não estamos em desktop OU a nota não está visível, ignora
    // (o próximo render pega ao mudar de nota/pasta)
}
async function _opNotasExcluir(id) {
    if (!confirm('Excluir esta nota? Esta ação não pode ser desfeita.')) return;
    var notas = _opNotasLer();
    notas = notas.filter(function(n){ return n.id !== id; });
    if (_opNotaAtivaId === id) _opNotaAtivaId = null;
    if (window.innerWidth <= 700) _opNotasMobileView = 'lista';
    try {
        await _salvar('notas', notas);
        _opRenderNotas();
    } catch(err) { alert('Erro ao excluir: ' + err.message); }
}
async function _opNotasMoverParaPasta(id, pastaId) {
    var notas = _opNotasLer();
    var nota = notas.find(function(n){ return n.id === id; });
    if (!nota) return;
    nota.pasta = pastaId || null;
    nota.atualizadoEm = new Date().toISOString();
    try {
        await _salvar('notas', notas);
        // Não re-renderiza tudo pra não perder foco
    } catch(err) { alert('Erro ao mover: ' + err.message); }
}
function _opNotasFiltrar(valor) {
    _opNotasBuscar = valor;
    var busca = document.getElementById('op-notas-busca');
    var pos = busca ? busca.selectionStart : null;
    _opRenderNotas();
    var novoBusca = document.getElementById('op-notas-busca');
    if (novoBusca && pos !== null) {
        novoBusca.focus();
        novoBusca.setSelectionRange(pos, pos);
    }
}
// ─── Pastas ───
async function _opNotasNovaPasta() {
    var nome = prompt('Nome da pasta:');
    if (!nome || !nome.trim()) return;
    var pastas = { ...(_opPastasLer()) };
    var novoId = 'p_' + Date.now();
    pastas[novoId] = {
        id: novoId,
        nome: nome.trim(),
        criadoEm: new Date().toISOString()
    };
    try {
        await _salvar('notas-pastas', pastas);
        _opPastaAtivaId = novoId;
        _opRenderNotas();
    } catch(err) { alert('Erro ao criar pasta: ' + err.message); }
}
async function _opNotasExcluirPasta(pid) {
    var pastas = _opPastasLer();
    var p = pastas[pid];
    if (!p) return;
    if (!confirm('Excluir a pasta "' + p.nome + '"? As notas dela ficarão sem pasta (não serão apagadas).')) return;
    // Desassociar notas dessa pasta
    var notas = _opNotasLer();
    var alterou = false;
    notas.forEach(function(n){
        if (String(n.pasta) === String(pid)) {
            n.pasta = null;
            alterou = true;
        }
    });
    var novasPastas = { ...pastas };
    delete novasPastas[pid];
    try {
        if (alterou) await _salvar('notas', notas);
        await _salvar('notas-pastas', novasPastas);
        if (_opPastaAtivaId === pid) _opPastaAtivaId = 'todas';
        _opRenderNotas();
    } catch(err) { alert('Erro ao excluir pasta: ' + err.message); }
}
