// Cadastro de lojas


// ===== LOJAS =====
// 2026.12.11 — cadastro único com o CRM: o nome da loja É o negócio do CRM. Tudo é gravado
// pelas funções do banco (loja_salvar / loja_ativar / loja_excluir / loja_uso), que só aceitam
// o administrador e mantêm o espelho no CRM. Cidades atendidas, chips e gestores: CRM › Menu › Lojas.
window._papelCRM = window._papelCRM || null;
async function _lojaPapel() {
    if (window._papelCRM) return window._papelCRM;
    try { window._papelCRM = (await _sbFetch('rpc/crm_papel', { method: 'POST', body: {} })) || 'nenhum'; }
    catch (e) { window._papelCRM = null; }
    return window._papelCRM;
}
function _lojaEhAdmin() { return window._papelCRM === 'admin'; }
async function _lojaRpc(nome, args) {
    return _sbFetch('rpc/' + nome, { method: 'POST', body: args || {} });
}
function _lojaErroTxt(e) {
    const m = String((e && e.message) || e || '');
    if (m.indexOf('nome_duplicado') >= 0) return 'Já existe uma loja com esse nome.';
    if (m.indexOf('nome_reservado') >= 0) return 'Esse nome é reservado pelo sistema. Escolha outro.';
    if (m.indexOf('nome_obrigatorio') >= 0) return 'Digite o nome da loja.';
    if (m.indexOf('sem_permissao') >= 0) return 'Só o administrador pode mexer nas lojas.';
    if (m.indexOf('loja_inexistente') >= 0) return 'Essa loja não existe mais. Recarregue a página.';
    return 'Erro ao salvar: ' + m.slice(0, 160);
}
async function _lojasRecarregar() {
    const rows = await _sbFetch('lojas', { query: '?select=*&order=id.asc' });
    const arr = (rows || []).map(r => { const d = Object.assign({}, r.dados || {}); if (!d.id) d.id = r.id; return d; });
    _db['lojas'] = arr;
    _snapReset('lojas', arr);
    try { _lsSet('lojas', JSON.stringify(arr)); } catch (e) {}
    _marcarSync('lojas', rows);
    try { await _carregarNegocioLoja(); } catch (e) {}
    try { await _carregarLojaCidades(); } catch (e) {}
}
function _lojaPreencherCidades(sel) {
    const s = document.getElementById('novaLojaCidade');
    if (!s) return;
    const cids = (window._cidadesCRM || []).filter(c => c && c.ativa !== false);
    let h = '<option value="">— sem cidade —</option>';
    let achou = false;
    cids.forEach(c => { const on = sel && c.nome === sel; if (on) achou = true; h += `<option value="${c.id}"${on ? ' selected' : ''}>${c.nome}</option>`; });
    if (sel && !achou) h += `<option value="" selected>${sel} (não cadastrada no CRM)</option>`;
    s.innerHTML = h;
}
async function adicionarLoja() {
    if (!_lojaEhAdmin()) { mostrarMensagem('mensagem-loja', 'Só o administrador pode mexer nas lojas.', 'error'); return; }
    const nome = document.getElementById('novaLoja').value.trim().replace(/\s+/g, ' ');
    if (!nome) {
        mostrarMensagem('mensagem-loja', 'Digite nome da loja', 'error');
        return;
    }
    const editId = document.getElementById('lojaEditId').value;
    const antiga = editId ? (_ler('lojas') || []).find(l => String(l.id) === String(editId)) : null;
    if (antiga && antiga.nome !== nome && !confirm(`Renomear “${antiga.nome}” para “${nome}”?\n\nNo CRM, contatos, chips, cidades, mensagens prontas, IA, agenda e gestores passam para o nome novo. O estoque também.`)) return;
    const p = {
        nome,
        cidade_id: document.getElementById('novaLojaCidade').value || '',
        fone: document.getElementById('novaLojaFone').value.trim(),
        endereco: document.getElementById('novaLojaEnd').value.trim(),
        responsavel: document.getElementById('novaLojaResp').value.trim(),
        horario: document.getElementById('novaLojaHor').value.trim()
    };
    if (antiga && !p.cidade_id && antiga.cidade && !(window._cidadesCRM || []).some(c => c.nome === antiga.cidade)) delete p.cidade_id; // cidade antiga fora do CRM: mantém
    if (editId) p.id = String(editId);
    const btn = document.getElementById('lojaBtnSalvar');
    if (btn) btn.disabled = true;
    try {
        await _lojaRpc('loja_salvar', { p });
        await _lojasRecarregar();
        mostrarMensagem('mensagem-loja', editId ? '✓ Loja salva' : '✓ Loja adicionada (já aparece no CRM)', 'success');
        limparLoja();
        atualizarListaLojas();
        atualizarSelects();
    } catch(e) {
        console.error(e);
        mostrarMensagem('mensagem-loja', '❌ ' + _lojaErroTxt(e), 'error');
    } finally { if (btn) btn.disabled = false; }
}
function limparLoja() {
    ['novaLoja', 'novaLojaFone', 'novaLojaEnd', 'novaLojaResp', 'novaLojaHor', 'lojaEditId'].forEach(id => { const e = document.getElementById(id); if (e) e.value = ''; });
    _lojaPreencherCidades('');
    const t = document.getElementById('lojaFormTitulo'); if (t) t.textContent = '🏪 Nova loja';
    const b = document.getElementById('lojaBtnSalvar'); if (b) b.textContent = '➕ Adicionar Loja';
}
function editarLoja(id) {
    if (!_lojaEhAdmin()) return;
    const l = (_ler('lojas') || []).find(x => String(x.id) === String(id));
    if (!l) return;
    document.getElementById('lojaEditId').value = String(l.id);
    document.getElementById('novaLoja').value = l.nome || '';
    document.getElementById('novaLojaFone').value = l.fone === '-' ? '' : (l.fone || '');
    document.getElementById('novaLojaEnd').value = l.endereco || '';
    document.getElementById('novaLojaResp').value = l.responsavel || '';
    document.getElementById('novaLojaHor').value = l.horario || '';
    _lojaPreencherCidades(l.cidade || '');
    document.getElementById('lojaFormTitulo').textContent = '✏️ Editar loja: ' + l.nome;
    document.getElementById('lojaBtnSalvar').textContent = '💾 Salvar alterações';
    try { document.getElementById('lojaFormTitulo').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {}
}
function atualizarListaLojas() {
    const admin = _lojaEhAdmin();
    const campos = document.getElementById('lojaFormCampos'), aviso = document.getElementById('lojaAvisoAdmin');
    if (campos) campos.style.display = admin ? '' : 'none';
    if (aviso) aviso.style.display = admin ? 'none' : '';
    const t = document.getElementById('lojaFormTitulo'); if (t && !admin) t.textContent = '🏪 Lojas';
    const sel = document.getElementById('novaLojaCidade');
    if (sel && sel.options.length <= 1) _lojaPreencherCidades('');
    if (!window._papelCRM) _lojaPapel().then(p => { if (p) atualizarListaLojas(); });
    const _grp = l => l.ativo === false ? 1 : 0;
    let lojas = (_ler('lojas') || []).slice().sort((a, b) => (_grp(a) - _grp(b)) || ((Number(a.ordem) || 999) - (Number(b.ordem) || 999)) || String(a.nome).localeCompare(String(b.nome)));
    let html = '';
    let cabInativas = false;
    lojas.forEach(loja => {
        const inativa = loja.ativo === false;
        if (inativa && !cabInativas) { cabInativas = true; html += '<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;margin:16px 0 8px;">Desativadas</div>'; }
        const det = [loja.cidade || 'Sem cidade'];
        if (loja.fone && loja.fone !== '-') det.push(loja.fone);
        if (loja.responsavel) det.push(loja.responsavel);
        const idJs = JSON.stringify(String(loja.id)).replace(/"/g, '&quot;');
        const noCrm = loja.no_crm !== false;
        let botoes = '';
        if (admin) {
            botoes = (inativa ? '' : `<label title="Mostrar esta loja no CRM" style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;margin-right:4px;"><input type="checkbox" ${noCrm ? 'checked' : ''} onchange="lojaNoCrm(${idJs}, this.checked, this)"> 💬 No CRM</label>`)
                + `<button class="btn-secondary" style="padding:6px 12px;font-size:12px;" onclick="editarLoja(${idJs})">✏️ Editar</button>`
                + (inativa ? `<button class="btn-secondary" style="padding:6px 12px;font-size:12px;" onclick="ativarLoja(${idJs}, true)">↩️ Reativar</button>`
                           : `<button class="btn-secondary" style="padding:6px 12px;font-size:12px;" onclick="ativarLoja(${idJs}, false)">⏸️ Desativar</button>`)
                + `<button class="btn-danger" style="padding:6px 12px;font-size:12px;" onclick="deletarLoja(${idJs})">🗑️ Excluir</button>`;
        }
        html += `
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid ${loja.cor || 'var(--purple)'};border-radius:var(--radius-sm);padding:14px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;${inativa ? 'opacity:.6;' : ''}">
                    <div>
                        <div style="font-size:14px;font-weight:700;color:var(--text-main);">${loja.nome}${inativa ? ' <span style="font-size:11px;font-weight:500;color:var(--text-muted);">· desativada</span>' : (noCrm ? '' : ' <span style="font-size:11px;font-weight:500;color:var(--text-muted);">· só no Analytics</span>')}</div>
                        <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${det.join(' · ')}</div>
                        ${loja.endereco ? `<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">📍 ${loja.endereco}${loja.horario ? ' · 🕒 ' + loja.horario : ''}</div>` : (loja.horario ? `<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">🕒 ${loja.horario}</div>` : '')}
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">${botoes}</div>
                </div>`;
    });
    document.getElementById('lista-lojas').innerHTML = html || '<div class="no-data">Nenhuma loja cadastrada</div>';
}
async function ativarLoja(id, ativo) {
    if (!_lojaEhAdmin()) return;
    const l = (_ler('lojas') || []).find(x => String(x.id) === String(id));
    if (!l) return;
    if (!ativo && !confirm(`Desativar “${l.nome}”?\n\nEla some das listas e filtros do CRM e do Analytics. Vendas, estoque e conversas continuam guardados e dá para reativar depois.`)) return;
    try {
        await _lojaRpc('loja_ativar', { p_id: Number(id), p_ativo: !!ativo });
        await _lojasRecarregar();
        atualizarListaLojas();
        atualizarSelects();
    } catch (e) { console.error(e); mostrarAlertaDB('❌ ' + _lojaErroTxt(e)); }
}
async function lojaNoCrm(id, mostrar, el) {
    if (!_lojaEhAdmin()) return;
    const l = (_ler('lojas') || []).find(x => String(x.id) === String(id));
    if (!l) return;
    if (!mostrar && !confirm(`Tirar “${l.nome}” do CRM?\n\nEla continua ativa aqui no Analytics, mas some das listas e filtros do CRM.`)) { if (el) el.checked = true; return; }
    if (el) el.disabled = true;
    try {
        await _lojaRpc('loja_crm', { p_id: Number(id), p_mostrar: !!mostrar });
        await _lojasRecarregar();
        atualizarListaLojas();
    } catch (e) { console.error(e); if (el) { el.checked = !mostrar; el.disabled = false; } mostrarAlertaDB('❌ ' + _lojaErroTxt(e)); }
}
async function deletarLoja(id) {
    if (!_lojaEhAdmin()) return;
    const l = (_ler('lojas') || []).find(x => String(x.id) === String(id));
    if (!l) return;
    let uso;
    try { uso = await _lojaRpc('loja_uso', { p_id: Number(id) }); } catch (e) { mostrarAlertaDB('❌ ' + _lojaErroTxt(e)); return; }
    const nomes = { contatos: 'contatos', chips: 'chips', estoque: 'registros de estoque', produtos: 'produtos', vendas: 'vendas', caixas: 'caixas', agendamentos: 'agendamentos' };
    const usos = Object.keys(nomes).filter(k => Number((uso || {})[k]) > 0).map(k => uso[k] + ' ' + nomes[k]);
    if (usos.length) {
        alert(`“${l.nome}” não pode ser excluída porque ainda tem: ${usos.join(', ')}.\n\nUse “Desativar”: ela some das listas e o histórico fica guardado.`);
        return;
    }
    if (!confirm(`Excluir “${l.nome}” de vez?\n\nA loja está vazia. Ela sai do Analytics e do CRM e não dá para desfazer.`)) return;
    try {
        await _lojaRpc('loja_excluir', { p_id: Number(id) });
        await _lojasRecarregar();
        atualizarListaLojas();
        atualizarSelects();
    } catch(e) { console.error(e); mostrarAlertaDB('❌ ' + _lojaErroTxt(e)); }
}
