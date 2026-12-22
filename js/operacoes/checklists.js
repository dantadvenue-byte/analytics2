// Checklists

// ═══════════════════════════════════════════════════════════════
// CHECKLISTS
// Estrutura: {id, titulo, vinculo:'solto|loja|projeto', vinculoId, itens:[{id,texto,feito}], criadoEm}
// ═══════════════════════════════════════════════════════════════

var _clFiltro = 'todos'; // filtro atual: 'todos' | 'solto' | 'loja:ID' | 'projeto:ID'
function _clFmtVinculo(cl, lojas, projs) {
    if (cl.vinculo === 'solto' || !cl.vinculo) return '📄 Solto';
    if (cl.vinculo === 'loja') {
        var l = lojas.find(function(x){ return String(x.id) === String(cl.vinculoId); });
        return '🏪 ' + (l ? l.nome : 'Loja removida');
    }
    if (cl.vinculo === 'projeto') {
        var p = projs.find(function(x){ return String(x.id) === String(cl.vinculoId); });
        return '📁 ' + (p ? p.nome : 'Projeto removido');
    }
    return '📄 Solto';
}
function _clProgresso(cl) {
    var itens = cl.itens || [];
    if (!itens.length) return { feitos: 0, total: 0, pct: 0 };
    var feitos = itens.filter(function(i){ return i.feito; }).length;
    return { feitos: feitos, total: itens.length, pct: Math.round(feitos / itens.length * 100) };
}
// Estado UI: qual checklist mostra concluídos
var _clMostrarConcluidos = {};
// Estado do drag&drop
var _clDragCtx = null; // { checklistId, itemId }
function _clToggleVerConcluidos(clId) {
    _clMostrarConcluidos[clId] = !_clMostrarConcluidos[clId];
    renderGsChecklists();
}
function _clRenderItem(clId, it, ehArrastando) {
    var draggable = 'draggable="true"';
    var estilos = 'display:flex;align-items:center;gap:8px;padding:5px 6px;border-radius:6px;font-size:12px;cursor:grab;background:' + (ehArrastando ? 'rgba(59,130,246,0.10)' : 'transparent') + ';border:1px solid ' + (ehArrastando ? 'rgba(59,130,246,0.30)' : 'transparent') + ';';
    return '<div ' + draggable +
        ' ondragstart="_clDragStart(event,' + clId + ',' + it.id + ')"' +
        ' ondragover="event.preventDefault();this.style.borderTop=\'2px solid #3b82f6\';"' +
        ' ondragleave="this.style.borderTop=\'1px solid transparent\';"' +
        ' ondrop="_clDrop(event,' + clId + ',' + it.id + ');this.style.borderTop=\'1px solid transparent\';"' +
        ' ondragend="this.style.opacity=1;"' +
        ' style="' + estilos + '">' +
        '<span style="color:var(--text-dim);cursor:grab;user-select:none;font-size:11px;flex-shrink:0;" title="Arrastar">⋮⋮</span>' +
        '<input type="checkbox" ' + (it.feito ? 'checked' : '') + ' onchange="clToggleItem(' + clId + ',' + it.id + ')" style="cursor:pointer;accent-color:#3b82f6;flex-shrink:0;">' +
        '<span style="flex:1;color:' + (it.feito ? '#7a7a96' : '#e4e4ea') + ';' + (it.feito ? 'text-decoration:line-through;' : '') + '">' + _esc(it.texto) + '</span>' +
        '<button onclick="clRemoverItem(' + clId + ',' + it.id + ')" style="background:none;border:none;color:#4a4d60;cursor:pointer;font-size:13px;padding:0 3px;" title="Remover">×</button>' +
    '</div>';
}
function _clDragStart(ev, clId, itemId) {
    _clDragCtx = { clId: clId, itemId: itemId };
    ev.dataTransfer.effectAllowed = 'move';
    if (ev.currentTarget) ev.currentTarget.style.opacity = '0.5';
}
async function _clDrop(ev, clId, alvoItemId) {
    ev.preventDefault();
    if (!_clDragCtx || _clDragCtx.clId !== clId) { _clDragCtx = null; return; }
    var origItemId = _clDragCtx.itemId;
    _clDragCtx = null;
    if (origItemId === alvoItemId) return;

    var checklists = _ler('checklists') || [];
    var cl = checklists.find(function(c){ return c.id === clId; });
    if (!cl || !cl.itens) return;

    var origIdx = cl.itens.findIndex(function(x){ return x.id === origItemId; });
    var alvoIdx = cl.itens.findIndex(function(x){ return x.id === alvoItemId; });
    if (origIdx === -1 || alvoIdx === -1) return;

    var moved = cl.itens.splice(origIdx, 1)[0];
    cl.itens.splice(alvoIdx, 0, moved);

    try {
        await _salvar('checklists', checklists);
        renderGsChecklists();
    } catch(err) { console.error('Erro ao reordenar:', err); }
}
function renderGsChecklists() {
    var el = document.getElementById('gs-checklists');
    if (!el) return;
    var checklists = _ler('checklists') || [];
    var lojas = _ler('lojas') || [];
    var projs = _ler('projetos') || [];

    // Aplica filtro
    var listaFiltrada = checklists.filter(function(cl){
        if (_clFiltro === 'todos') return true;
        if (_clFiltro === 'solto') return cl.vinculo === 'solto' || !cl.vinculo;
        if (_clFiltro.startsWith('loja:')) {
            var lid = _clFiltro.slice(5);
            return cl.vinculo === 'loja' && String(cl.vinculoId) === lid;
        }
        if (_clFiltro.startsWith('projeto:')) {
            var pid = _clFiltro.slice(8);
            return cl.vinculo === 'projeto' && String(cl.vinculoId) === pid;
        }
        return true;
    });

    // Opções do dropdown de filtro
    var optsFiltro = '<option value="todos"' + (_clFiltro === 'todos' ? ' selected' : '') + '>Todos os checklists</option>';
    optsFiltro += '<option value="solto"' + (_clFiltro === 'solto' ? ' selected' : '') + '>📄 Só soltos</option>';
    if (lojas.length) {
        optsFiltro += '<optgroup label="Por loja">';
        lojas.forEach(function(l){
            var v = 'loja:' + l.id;
            optsFiltro += '<option value="' + v + '"' + (_clFiltro === v ? ' selected' : '') + '>🏪 ' + l.nome + '</option>';
        });
        optsFiltro += '</optgroup>';
    }
    if (projs.length) {
        optsFiltro += '<optgroup label="Por projeto">';
        projs.forEach(function(p){
            var v = 'projeto:' + p.id;
            optsFiltro += '<option value="' + v + '"' + (_clFiltro === v ? ' selected' : '') + '>📁 ' + p.nome + '</option>';
        });
        optsFiltro += '</optgroup>';
    }

    var html =
        // Header
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:20px;">' +
            '<div>' +
                '<div style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.01em;">✅ Checklists</div>' +
                '<div style="font-size:12px;color:#b4b4cc;margin-top:3px;">Listas r\u00e1pidas de tarefas. Soltas, por loja ou por projeto.</div>' +
            '</div>' +
            '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
                '<select onchange="_clFiltro=this.value;renderGsChecklists();" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px 12px;border-radius:8px;font-family:inherit;font-size:12px;">' + optsFiltro + '</select>' +
                '<button onclick="clAbrirNovoChecklist()" style="background:linear-gradient(135deg,#3b82f6,#6366f1);border:none;color:#fff;padding:9px 16px;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;">+ Novo checklist</button>' +
            '</div>' +
        '</div>';

    if (!listaFiltrada.length) {
        html += '<div style="text-align:center;padding:60px 20px;color:#7a7a96;">' +
            '<div style="font-size:38px;margin-bottom:8px;">📋</div>' +
            '<div style="font-size:14px;font-weight:600;color:#b4b4cc;margin-bottom:4px;">Nenhum checklist ainda</div>' +
            '<div style="font-size:12px;">Clique em "+ Novo checklist" para começar</div>' +
        '</div>';
        el.innerHTML = html;
        return;
    }

    // Grid de cards
    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px;">';
    listaFiltrada.forEach(function(cl){
        var prog = _clProgresso(cl);
        var vincLabel = _clFmtVinculo(cl, lojas, projs);
        var corBarra = prog.pct === 100 ? '#34d399' : (prog.pct >= 50 ? '#3b82f6' : '#7a7a96');

        html +=
            '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.7), rgba(19,19,38,0.6));border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:14px 16px;">' +
                // Header
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">' +
                    '<div style="flex:1;min-width:0;">' +
                        '<div style="font-size:14px;font-weight:700;color:#fff;letter-spacing:-0.01em;">' + _esc(cl.titulo) + '</div>' +
                        '<div style="font-size:10px;color:#7a7a96;font-weight:500;margin-top:2px;">' + vincLabel + '</div>' +
                    '</div>' +
                    '<button onclick="clExcluir(' + cl.id + ')" style="background:rgba(255,255,255,0.03);border:1px solid rgba(244,63,94,0.20);color:#f43f5e;padding:3px 8px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;">Excluir</button>' +
                '</div>' +

                // Progresso
                '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">' +
                    '<div style="flex:1;height:4px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                        '<div style="height:100%;background:' + corBarra + ';border-radius:99px;width:' + prog.pct + '%;transition:width 0.3s;"></div>' +
                    '</div>' +
                    '<div style="font-size:10px;color:#7a7a96;font-family:JetBrains Mono,monospace;font-weight:700;">' + prog.pct + '%</div>' +
                '</div>' +

                // Itens (pendentes primeiro; concluídos ocultos por padrão)
                (function(){
                    var todosItens = cl.itens || [];
                    var pendentes = todosItens.filter(function(x){ return !x.feito; });
                    var concluidos = todosItens.filter(function(x){ return x.feito; });
                    var mostrarConcluidos = _clMostrarConcluidos[cl.id] === true;

                    return '<div id="cl-lista-' + cl.id + '" style="display:flex;flex-direction:column;gap:3px;margin-bottom:10px;">' +
                        pendentes.map(function(it){
                            return _clRenderItem(cl.id, it, false);
                        }).join('') +
                        (concluidos.length > 0
                            ? '<div style="display:flex;justify-content:center;padding:6px 0;">' +
                                '<button onclick="_clToggleVerConcluidos(' + cl.id + ')" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-family:inherit;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;padding:4px 10px;">' +
                                (mostrarConcluidos
                                    ? '▾ Ocultar ' + concluidos.length + ' concluído' + (concluidos.length > 1 ? 's' : '')
                                    : '▸ Ver ' + concluidos.length + ' concluído' + (concluidos.length > 1 ? 's' : '')
                                ) +
                                '</button>' +
                            '</div>'
                            : '') +
                        (mostrarConcluidos ? concluidos.map(function(it){
                            return _clRenderItem(cl.id, it, false);
                        }).join('') : '') +
                    '</div>';
                })() +

                // Adicionar item
                '<div style="display:flex;gap:6px;">' +
                    '<input type="text" id="cl-new-' + cl.id + '" placeholder="Adicionar um item..." onkeydown="if(event.key===\'Enter\')clAdicionarItem(' + cl.id + ')" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px 10px;border-radius:6px;font-family:inherit;font-size:12px;">' +
                    '<button onclick="clAdicionarItem(' + cl.id + ')" style="background:rgba(59,130,246,0.10);border:1px solid rgba(59,130,246,0.35);color:#3b82f6;padding:7px 12px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700;">+</button>' +
                '</div>' +
            '</div>';
    });
    html += '</div>';

    el.innerHTML = html;
}
// ─── Modal Novo Checklist ───
function clAbrirNovoChecklist() {
    var lojas = _ler('lojas') || [];
    var projs = _ler('projetos') || [];

    var prev = document.getElementById('cl-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'cl-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';

    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(59,130,246,0.25);border-radius:18px;padding:24px;width:100%;max-width:460px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px;gap:14px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#7a7a96;text-transform:uppercase;letter-spacing:0.1em;font-weight:600;margin-bottom:4px;">✅ CHECKLIST</div>' +
                    '<div style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.02em;">Novo checklist</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'cl-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:12px;"><label>Título *</label>' +
                '<input type="text" id="cl-titulo" placeholder="Ex: Preparar loja para o fim de semana" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:12px;"><label>Vincular a</label>' +
                '<select id="cl-vinculo" onchange="_clAtualizarVincInput()" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">' +
                    '<option value="solto">📄 Solto (sem vínculo)</option>' +
                    '<option value="loja">🏪 Uma loja</option>' +
                    '<option value="projeto">📁 Um projeto</option>' +
                '</select>' +
            '</div>' +

            '<div class="form-group" id="cl-vinculo-input-wrap" style="margin-bottom:16px;display:none;"><label>Qual?</label>' +
                '<select id="cl-vinculo-id" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;"></select>' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'cl-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="clSalvarNovoChecklist()" style="flex:2;background:linear-gradient(135deg,#3b82f6,#6366f1);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Criar checklist</button>' +
            '</div>' +
        '</div>';

    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
    setTimeout(function(){ document.getElementById('cl-titulo')?.focus(); }, 100);

    // Guardar lojas e projs pra usar em _clAtualizarVincInput
    window._clModalLojas = lojas;
    window._clModalProjs = projs;
}
function _clAtualizarVincInput() {
    var vinc = document.getElementById('cl-vinculo')?.value;
    var wrap = document.getElementById('cl-vinculo-input-wrap');
    var sel  = document.getElementById('cl-vinculo-id');
    if (!wrap || !sel) return;
    if (vinc === 'solto') {
        wrap.style.display = 'none';
        return;
    }
    wrap.style.display = 'block';
    var lista = vinc === 'loja' ? (window._clModalLojas || []) : (window._clModalProjs || []);
    if (!lista.length) {
        sel.innerHTML = '<option value="">-- Nenhum cadastrado --</option>';
    } else {
        sel.innerHTML = lista.map(function(x){ return '<option value="' + x.id + '">' + _esc(x.nome) + '</option>'; }).join('');
    }
}
async function clSalvarNovoChecklist() {
    var titulo = document.getElementById('cl-titulo')?.value.trim();
    var vinc   = document.getElementById('cl-vinculo')?.value || 'solto';
    var vincId = document.getElementById('cl-vinculo-id')?.value || null;
    if (!titulo) { alert('Informe um título'); return; }
    if (vinc !== 'solto' && !vincId) { alert('Selecione o vínculo'); return; }

    var checklists = _ler('checklists') || [];
    var novo = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        titulo: titulo,
        vinculo: vinc,
        vinculoId: vinc === 'solto' ? null : vincId,
        itens: [],
        criadoEm: new Date().toISOString()
    };
    checklists.unshift(novo);
    await _salvar('checklists', checklists);
    document.getElementById('cl-modal')?.remove();
    renderGsChecklists();
    if (typeof _dashRenderChecklists === 'function') _dashRenderChecklists();
}
// ─── Manipular itens ───
async function clAdicionarItem(clId) {
    var input = document.getElementById('cl-new-' + clId);
    if (!input) return;
    var texto = input.value.trim();
    if (!texto) return;
    var checklists = _ler('checklists') || [];
    var cl = checklists.find(function(x){ return x.id === clId; });
    if (!cl) return;
    if (!cl.itens) cl.itens = [];
    cl.itens.push({
        id: Date.now() + Math.floor(Math.random() * 1000),
        texto: texto,
        feito: false
    });
    await _salvar('checklists', checklists);
    input.value = '';
    renderGsChecklists();
    if (typeof _dashRenderChecklists === 'function') _dashRenderChecklists();
    setTimeout(function(){ document.getElementById('cl-new-' + clId)?.focus(); }, 50);
}
async function clToggleItem(clId, itemId) {
    var checklists = _ler('checklists') || [];
    var cl = checklists.find(function(x){ return x.id === clId; });
    if (!cl || !cl.itens) return;
    var it = cl.itens.find(function(i){ return i.id === itemId; });
    if (!it) return;
    it.feito = !it.feito;
    await _salvar('checklists', checklists);
    renderGsChecklists();
    if (typeof _dashRenderChecklists === 'function') _dashRenderChecklists();
}
async function clRemoverItem(clId, itemId) {
    var checklists = _ler('checklists') || [];
    var cl = checklists.find(function(x){ return x.id === clId; });
    if (!cl || !cl.itens) return;
    cl.itens = cl.itens.filter(function(i){ return i.id !== itemId; });
    await _salvar('checklists', checklists);
    renderGsChecklists();
    if (typeof _dashRenderChecklists === 'function') _dashRenderChecklists();
}
async function clExcluir(clId) {
    if (!confirm('Excluir esse checklist e todos os itens?')) return;
    var checklists = _ler('checklists') || [];
    checklists = checklists.filter(function(x){ return x.id !== clId; });
    await _salvar('checklists', checklists);
    renderGsChecklists();
    if (typeof _dashRenderChecklists === 'function') _dashRenderChecklists();
}
// ═══════════════════════════════════════════════
// CARD DE CHECKLISTS NO DASHBOARD
// ═══════════════════════════════════════════════

var _dashClExpandidos = {}; // {clId: true} — quais estão abertos
function _dashRenderChecklists() {
    var lista = document.getElementById('dx-checklists-lista');
    var badge = document.getElementById('dx-checklists-badge');
    if (!lista) return;
    var checklists = _ler('checklists') || [];

    // Badge com totais
    if (badge) {
        if (!checklists.length) {
            badge.textContent = '—';
            badge.className = 'dx-chip';
        } else {
            var totFeitos = 0, totItens = 0;
            checklists.forEach(function(cl){
                (cl.itens || []).forEach(function(i){
                    totItens++;
                    if (i.feito) totFeitos++;
                });
            });
            if (totItens === 0) {
                badge.textContent = checklists.length + ' lista' + (checklists.length > 1 ? 's' : '');
                badge.className = 'dx-chip';
            } else {
                var pct = Math.round(totFeitos / totItens * 100);
                badge.textContent = totFeitos + '/' + totItens + ' · ' + pct + '%';
                badge.className = 'dx-chip ' + (pct === 100 ? 'up' : (pct >= 50 ? '' : 'down'));
            }
        }
    }

    if (!checklists.length) {
        lista.innerHTML =
            '<div style="text-align:center;padding:20px 10px;color:#7a7a96;">' +
                '<div style="font-size:24px;margin-bottom:4px;">📋</div>' +
                '<div style="font-size:11px;">Nenhum checklist. Crie em Gestão → Checklists.</div>' +
            '</div>';
        return;
    }

    // Só mostrar os 5 primeiros no dashboard
    var top5 = checklists.slice(0, 5);
    var html = '';
    top5.forEach(function(cl){
        var prog = _clProgresso(cl);
        var expandido = !!_dashClExpandidos[cl.id];
        var corBarra = prog.pct === 100 ? '#34d399' : (prog.pct >= 50 ? '#3b82f6' : '#7a7a96');
        html +=
            '<div style="margin-bottom:6px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:8px;overflow:hidden;">' +
                // Header clicável
                '<div onclick="event.stopPropagation();_dashClExpandir(' + cl.id + ')" style="padding:8px 10px;cursor:pointer;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">' +
                        '<div style="font-size:12px;font-weight:700;color:#fff;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + _esc(cl.titulo) + '</div>' +
                        '<div style="font-size:10px;color:#7a7a96;font-family:JetBrains Mono,monospace;flex-shrink:0;">' + prog.feitos + '/' + prog.total + '</div>' +
                    '</div>' +
                    '<div style="height:3px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;">' +
                        '<div style="height:100%;background:' + corBarra + ';border-radius:99px;width:' + prog.pct + '%;"></div>' +
                    '</div>' +
                '</div>' +
                // Itens (só se expandido)
                (expandido ? (
                    '<div style="padding:4px 10px 10px 10px;border-top:1px solid rgba(255,255,255,0.04);" onclick="event.stopPropagation();">' +
                        ((cl.itens || []).length === 0
                            ? '<div style="font-size:10px;color:#7a7a96;padding:4px 0;font-style:italic;">Sem itens</div>'
                            : (cl.itens || []).map(function(it){
                                return '<div style="display:flex;align-items:center;gap:6px;padding:3px 0;font-size:11px;">' +
                                    '<input type="checkbox" ' + (it.feito ? 'checked' : '') + ' onchange="event.stopPropagation();clToggleItem(' + cl.id + ',' + it.id + ')" style="cursor:pointer;accent-color:#3b82f6;flex-shrink:0;">' +
                                    '<span style="flex:1;color:' + (it.feito ? '#7a7a96' : '#e4e4ea') + ';' + (it.feito ? 'text-decoration:line-through;' : '') + '">' + _esc(it.texto) + '</span>' +
                                '</div>';
                            }).join('')
                        ) +
                    '</div>'
                ) : '') +
            '</div>';
    });

    if (checklists.length > 5) {
        html += '<div style="text-align:center;font-size:10px;color:#7a7a96;padding:4px 0;">+ ' + (checklists.length - 5) + ' outros</div>';
    }

    lista.innerHTML = html;
}
function _dashClExpandir(clId) {
    if (_dashClExpandidos[clId]) delete _dashClExpandidos[clId];
    else _dashClExpandidos[clId] = true;
    _dashRenderChecklists();
}
function _dashChecklistsToggle(event) {
    // Reservado pra caso queira algo mais no futuro (ex: abrir a aba)
    event.stopPropagation();
}
