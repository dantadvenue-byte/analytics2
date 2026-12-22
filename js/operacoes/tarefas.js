// Tarefas e equipe

// ═══════════════════════════════════════════════════
// TAREFAS
// ═══════════════════════════════════════════════════
let _tarFiltro = 'todas';
let _tarTimers = {};
function mudarSubTarefas(btn) {
    document.querySelectorAll('[data-tar-sub]').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('#tarefas .sub-content').forEach(s => s.style.display = 'none');
    btn.classList.add('active');
    document.getElementById(btn.dataset.tarSub).style.display = 'block';
    if (btn.dataset.tarSub === 'tar-minhas')       renderTarefasMinhas();
    if (btn.dataset.tarSub === 'tar-equipe')        renderEquipe();
    if (btn.dataset.tarSub === 'tar-produtividade') renderProdutividade();
}
function iniciarTarefas() {
    const membros  = _ler('tar-membros') || [];
    const lojas    = _ler('lojas') || [];
    const produtos = _ler('produtos') || [];
    const selResp  = document.getElementById('tarResponsavel');
    if (selResp) selResp.innerHTML = '<option value="eu">👤 Eu mesmo</option>' + membros.map(m => `<option value="${m.id}">${m.nome} (${m.funcao})</option>`).join('');
    const selLoja  = document.getElementById('tarLoja');
    if (selLoja) selLoja.innerHTML = '<option value="">— Sem vínculo —</option>' + lojas.map(l => `<option value="${l.id}">${l.nome}</option>`).join('');
    const selProd  = document.getElementById('tarProduto');
    if (selProd) selProd.innerHTML = '<option value="">— Sem vínculo —</option>' + produtos.map(p => `<option value="${p.id}">${p.nome}</option>`).join('');
    const prazoEl  = document.getElementById('tarPrazo');
    if (prazoEl && !prazoEl.value) prazoEl.valueAsDate = new Date();
    renderTarefasMinhas();
    renderMembrosLista();
}
function filtrarTarefas(filtro) {
    _tarFiltro = filtro;
    document.querySelectorAll('[id^="tar-filtro-"]').forEach(b => b.style.borderColor = 'var(--border)');
    const el = document.getElementById('tar-filtro-' + filtro);
    if (el) el.style.borderColor = 'var(--purple)';
    renderTarefasMinhas();
}
function renderTarefasMinhas() {
    const todas   = _ler('tarefas') || [];
    const hoje    = new Date(); hoje.setHours(0,0,0,0);
    const ordem   = document.getElementById('tarOrdem')?.value || 'prazo';
    const membros = _ler('tar-membros') || [];
    let minhas = todas; // Mostrar todas as tarefas (próprias e de funcionários)
    if (_tarFiltro === 'pessoal')    minhas = minhas.filter(t => t.tipo === 'pessoal');
    if (_tarFiltro === 'empresarial')minhas = minhas.filter(t => t.tipo === 'empresarial');
    if (_tarFiltro === 'atrasadas') minhas = minhas.filter(t => t.status !== 'concluida' && t.prazo && new Date(t.prazo) < hoje);
    minhas.sort((a, b) => {
        if (ordem === 'prioridade') { const ord = {alta:0,media:1,baixa:2}; return (ord[a.prioridade]||1)-(ord[b.prioridade]||1); }
        if (ordem === 'criacao') return b.id - a.id;
        if (!a.prazo) return 1; if (!b.prazo) return -1;
        return new Date(a.prazo) - new Date(b.prazo);
    });
    const atrasadas = todas.filter(t => t.status !== 'concluida' && t.prazo && new Date(t.prazo) < hoje);
    const banner = document.getElementById('tar-atrasadas-banner');
    if (banner) banner.innerHTML = atrasadas.length
        ? `<div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.25);border-radius:10px;padding:10px 14px;margin-bottom:14px;display:flex;align-items:center;gap:10px;"><span style="font-size:20px;">🚨</span><span style="font-size:13px;color:var(--red);font-weight:600;">${atrasadas.length} tarefa(s) atrasada(s)</span></div>`
        : '';
    const el = document.getElementById('tar-lista-minhas');
    if (!el) return;
    if (!minhas.length) { el.innerHTML = '<div class="no-data">Nenhuma tarefa' + (_tarFiltro !== 'todas' ? ' nessa categoria' : '') + '. Clique em "➕ Nova Tarefa" para criar.</div>'; return; }
    el.innerHTML = minhas.map(t => _renderTarefaCard(t, hoje)).join('');
}
function _renderTarefaCard(t, hoje) {
    const prazo       = t.prazo ? new Date(t.prazo) : null;
    const atrasada    = prazo && prazo < hoje && t.status !== 'concluida';
    const emAndamento = t.status === 'em-andamento';
    const concluida   = t.status === 'concluida';
    const diasAtraso  = atrasada ? Math.floor((hoje - prazo) / 86400000) : 0;
    const priorCor    = {alta:'var(--red)',media:'var(--yellow)',baixa:'var(--green)'};
    const priorLabel  = {alta:'🔴 Alta',media:'🟡 Média',baixa:'🟢 Baixa'};
    const tipoCor     = {pessoal:'var(--blue)',empresarial:'var(--purple-light)'};
    const tipoLabel   = {pessoal:'👤 Pessoal',empresarial:'🏢 Empresarial'};
    const tempoGasto  = t.tempoGastoMin || 0;
    const tempoLabel  = tempoGasto > 0 ? `⏱ ${tempoGasto}min` : '';
    const eficiencia  = t.tempoEst > 0 && tempoGasto > 0
        ? (tempoGasto <= t.tempoEst ? ' <span style="color:var(--green);">✓</span>' : ` <span style="color:var(--red);">+${tempoGasto-t.tempoEst}min</span>`) : '';
    const lojas    = _ler('lojas') || [];
    const produtos = _ler('produtos') || [];
    const lojaNome = t.lojaId    ? (lojas.find(l => l.id == t.lojaId)?.nome    || '') : '';
    const prodNome = t.produtoId ? (produtos.find(p => p.id == t.produtoId)?.nome || '') : '';
    const membrosLista = _ler('tar-membros') || [];
    const respNome = t.responsavelId && t.responsavelId !== 'eu'
        ? (membrosLista.find(m => String(m.id) === String(t.responsavelId))?.nome || t.responsavel || '')
        : '';
    return `<div class="tarefa-card ${atrasada?'atrasada':emAndamento?'em-andamento':concluida?'concluida':''}" id="tarcard-${t.id}">
                <div style="display:flex;justify-content:space-between;align-items:start;gap:8px;flex-wrap:wrap;">
                    <div style="flex:1;min-width:0;">
                        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:6px;">
                            <span class="tarefa-badge" style="background:${priorCor[t.prioridade]||'var(--yellow)'}18;color:${priorCor[t.prioridade]||'var(--yellow)'};border:1px solid ${priorCor[t.prioridade]||'var(--yellow)'}30;">${priorLabel[t.prioridade]||'🟡 Média'}</span>
                            <span class="tarefa-badge" style="background:${tipoCor[t.tipo]||'var(--purple)'}18;color:${tipoCor[t.tipo]||'var(--purple-light)'};border:1px solid ${tipoCor[t.tipo]||'var(--purple)'}30;">${tipoLabel[t.tipo]||'🏢 Empresarial'}</span>
                            ${t.recorrencia&&t.recorrencia!=='nao'?`<span class="tarefa-badge" style="background:rgba(59,130,246,0.1);color:var(--blue);border:1px solid rgba(59,130,246,0.2);">🔁 ${t.recorrencia}</span>`:''}
                            ${atrasada?`<span class="tarefa-badge" style="background:rgba(255,77,77,0.1);color:var(--red);border:1px solid rgba(255,77,77,0.25);">🚨 ${diasAtraso}d atraso</span>`:''}
                            ${concluida?`<span class="tarefa-badge" style="background:var(--green-bg);color:var(--green);border:1px solid rgba(16,185,129,0.2);">✅ Concluída</span>`:''}
                        </div>
                        <div style="font-size:15px;font-weight:700;color:var(--text-main);margin-bottom:4px;${concluida?'text-decoration:line-through;opacity:0.6':''}">${t.titulo}</div>
                        ${t.descricao?`<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">${t.descricao}</div>`:''}
                        <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:var(--text-dim);">
                            ${prazo?`<span>📅 ${prazo.toLocaleDateString('pt-BR')}</span>`:''}
                            ${lojaNome?`<span>🏪 ${lojaNome}</span>`:''}
                            ${prodNome?`<span>📦 ${prodNome}</span>`:''}
                            ${t.tempoEst>0?`<span>🎯 ${t.tempoEst}min est.</span>`:''}
                            ${tempoLabel?`<span class="tarefa-timer">${tempoLabel}${eficiencia}</span>`:''}
                            ${respNome?`<span style="background:rgba(124,58,237,0.12);color:var(--purple-light);border:1px solid rgba(124,58,237,0.25);border-radius:12px;padding:2px 8px;font-size:10px;font-weight:700;">👤 ${respNome}</span>`:''}
                        </div>
                    </div>
                    <div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end;flex-shrink:0;">
                        ${!concluida?`<div style="display:flex;gap:4px;">
                            ${!emAndamento
                        ?`<button onclick="iniciarTimerTarefa(${t.id})" class="btn-info" style="padding:5px 10px;font-size:11px;">▶ Iniciar</button>`
                        :`<button onclick="pausarTimerTarefa(${t.id})" class="btn-secondary" style="padding:5px 10px;font-size:11px;border-color:var(--blue);">⏸ Pausar</button>`}
                            <button onclick="concluirTarefa(${t.id})" class="btn-success" style="padding:5px 10px;font-size:11px;">✓</button>
                            <button onclick="deletarTarefa(${t.id})" class="btn-danger" style="padding:5px 10px;font-size:11px;">🗑</button>
                        </div>`:`<button onclick="deletarTarefa(${t.id})" class="btn-danger" style="padding:5px 10px;font-size:11px;">🗑</button>`}
                        ${emAndamento?`<div id="tar-timer-${t.id}" class="tarefa-timer" style="color:var(--blue);font-size:12px;">⏱ 00:00</div>`:''}
                    </div>
                </div>
                ${t.historico?.length?`<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);"><div style="font-size:10px;color:var(--text-dim);margin-bottom:4px;">HISTÓRICO</div>${t.historico.slice(-3).map(h=>`<div style="font-size:11px;color:var(--text-muted);">• ${h.data} · ${h.quem} · ${h.minutos}min</div>`).join('')}</div>`:''}
            </div>`;
}
function iniciarTimerTarefa(id) {
    if (_tarTimers[id]) return;
    const tarefas = [...(_ler('tarefas') || [])];
    const idx = tarefas.findIndex(t => t.id === id);
    if (idx === -1) return;
    tarefas[idx].status = 'em-andamento';
    _salvar('tarefas', tarefas);
    const intervalo = setInterval(() => _atualizarDisplayTimer(id), 1000);
    _tarTimers[id] = { inicio: Date.now(), intervalo };
    renderTarefasMinhas();
}
function pausarTimerTarefa(id) {
    const timer = _tarTimers[id];
    if (!timer) return;
    clearInterval(timer.intervalo);
    const min = Math.round((Date.now() - timer.inicio) / 60000);
    delete _tarTimers[id];
    const tarefas = [...(_ler('tarefas') || [])];
    const idx = tarefas.findIndex(t => t.id === id);
    if (idx === -1) return;
    tarefas[idx].status = 'pendente';
    tarefas[idx].tempoGastoMin = (tarefas[idx].tempoGastoMin || 0) + min;
    _salvar('tarefas', tarefas);
    renderTarefasMinhas();
}
function _atualizarDisplayTimer(id) {
    const timer = _tarTimers[id];
    if (!timer) return;
    const seg = Math.floor((Date.now() - timer.inicio) / 1000);
    const mm = String(Math.floor(seg/60)).padStart(2,'0');
    const ss = String(seg%60).padStart(2,'0');
    const el = document.getElementById('tar-timer-'+id);
    if (el) el.textContent = `⏱ ${mm}:${ss}`;
}
async function concluirTarefa(id) {
    const timer = _tarTimers[id];
    let minExtra = 0;
    if (timer) { clearInterval(timer.intervalo); minExtra = Math.round((Date.now()-timer.inicio)/60000); delete _tarTimers[id]; }
    const tarefas = [...(_ler('tarefas') || [])];
    const idx = tarefas.findIndex(t => t.id === id);
    if (idx === -1) return;
    const t = tarefas[idx];
    t.tempoGastoMin = (t.tempoGastoMin||0) + minExtra;
    t.status = 'concluida';
    t.concluidaEm = new Date().toISOString();
    if (!t.historico) t.historico = [];
    t.historico.push({ data: new Date().toLocaleDateString('pt-BR'), quem: 'Eu', minutos: t.tempoGastoMin });
    if (t.recorrencia && t.recorrencia !== 'nao') {
        const nova = { ...t, id: Date.now(), status: 'pendente', tempoGastoMin: 0, historico: [], concluidaEm: null };
        const dias = {diaria:1,semanal:7,mensal:30};
        const np = new Date(t.prazo||Date.now()); np.setDate(np.getDate()+(dias[t.recorrencia]||7));
        nova.prazo = np.toISOString().slice(0,10);
        tarefas.push(nova);
    }
    await _salvar('tarefas', tarefas);
    renderTarefasMinhas();
}
async function deletarTarefa(id) {
    if (!confirm('Deletar esta tarefa?')) return;
    if (_tarTimers[id]) { clearInterval(_tarTimers[id].intervalo); delete _tarTimers[id]; }
    const tarefas = (_ler('tarefas')||[]).filter(t => t.id !== id);
    await _salvar('tarefas', tarefas);
    renderTarefasMinhas();
    renderEquipe();
}
async function salvarTarefa() {
    const titulo = document.getElementById('tarTitulo')?.value.trim();
    if (!titulo) { mostrarMensagem('msg-tarefa','Informe o título da tarefa','error'); return; }
    const respId  = document.getElementById('tarResponsavel')?.value || 'eu';
    const membros = _ler('tar-membros') || [];
    const resp    = respId === 'eu' ? 'Eu mesmo' : (membros.find(m=>m.id==respId)?.nome||respId);
    const tarefa  = {
        id: Date.now(), titulo,
        descricao:     document.getElementById('tarDescricao')?.value.trim(),
        tipo:          document.getElementById('tarTipo')?.value || 'empresarial',
        responsavelId: respId, responsavel: resp,
        prioridade:    document.getElementById('tarPrioridade')?.value || 'media',
        prazo:         document.getElementById('tarPrazo')?.value || null,
        tempoEst:      parseInt(document.getElementById('tarTempoEst')?.value) || 0,
        lojaId:        document.getElementById('tarLoja')?.value || null,
        produtoId:     document.getElementById('tarProduto')?.value || null,
        recorrencia:   document.getElementById('tarRecorrencia')?.value || 'nao',
        status: 'pendente', tempoGastoMin: 0, historico: [],
        criadoEm: new Date().toISOString()
    };
    const tarefas = [...(_ler('tarefas')||[]), tarefa];
    try {
        await _salvar('tarefas', tarefas);
        mostrarMensagem('msg-tarefa','✓ Tarefa criada!','success');
        ['tarTitulo','tarDescricao','tarTempoEst'].forEach(id => { const el=document.getElementById(id); if(el) el.value=''; });
        setTimeout(() => { document.querySelector('[data-tar-sub="tar-minhas"]')?.click(); }, 600);
    } catch(e) { mostrarMensagem('msg-tarefa','❌ Erro ao salvar. Tente novamente.','error'); }
}
async function adicionarMembroEquipe() {
    const nome   = document.getElementById('tarMembroNome')?.value.trim();
    const funcao = document.getElementById('tarMembroFuncao')?.value.trim();
    if (!nome) { alert('Informe o nome'); return; }
    const membros = [...(_ler('tar-membros')||[])];
    if (membros.find(m=>m.nome.toLowerCase()===nome.toLowerCase())) { alert('Membro já cadastrado'); return; }
    membros.push({ id: Date.now(), nome, funcao: funcao||'Membro' });
    await _salvar('tar-membros', membros);
    document.getElementById('tarMembroNome').value='';
    document.getElementById('tarMembroFuncao').value='';
    renderMembrosLista();
    iniciarTarefas();
}
async function removerMembro(id) {
    if (!confirm('Remover membro?')) return;
    const membros = (_ler('tar-membros')||[]).filter(m=>m.id!==id);
    await _salvar('tar-membros', membros);
    renderMembrosLista();
    iniciarTarefas();
}
function renderMembrosLista() {
    const membros = _ler('tar-membros')||[];
    const el = document.getElementById('tar-membros-lista');
    if (!el) return;
    if (!membros.length) { el.innerHTML='<div style="font-size:12px;color:var(--text-dim);">Nenhum membro cadastrado.</div>'; return; }
    el.innerHTML = membros.map(m=>`<div style="display:flex;align-items:center;gap:8px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:7px 12px;">
                <div style="width:28px;height:28px;border-radius:50%;background:var(--purple-bg);color:var(--purple-light);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;">${m.nome[0].toUpperCase()}</div>
                <div><div style="font-size:13px;font-weight:600;color:var(--text-main);">${m.nome}</div><div style="font-size:10px;color:var(--text-dim);">${m.funcao}</div></div>
                <button onclick="removerMembro(${m.id})" class="btn-danger" style="padding:3px 7px;font-size:10px;margin-left:auto;">✕</button>
            </div>`).join('');
}
function renderEquipe() {
    renderMembrosLista();
    const membros = _ler('tar-membros')||[];
    const tarefas = _ler('tarefas')||[];
    const hoje    = new Date(); hoje.setHours(0,0,0,0);
    const el = document.getElementById('tar-equipe-painel');
    if (!el) return;
    if (!membros.length) { el.innerHTML='<div class="no-data">Cadastre membros acima para ver as tarefas delegadas.</div>'; return; }
    el.innerHTML = membros.map(m => {
        const delas     = tarefas.filter(t=>String(t.responsavelId)===String(m.id));
        const pendentes = delas.filter(t=>t.status!=='concluida');
        const atrasadas = pendentes.filter(t=>t.prazo&&new Date(t.prazo)<hoje);
        const feitas    = delas.filter(t=>t.status==='concluida');
        const tmed      = feitas.length ? Math.round(feitas.reduce((s,t)=>s+(t.tempoGastoMin||0),0)/feitas.length) : 0;
        return `<div class="form-section" style="margin-bottom:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
                        <div style="display:flex;align-items:center;gap:10px;">
                            <div style="width:36px;height:36px;border-radius:50%;background:var(--purple-bg);color:var(--purple-light);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;">${m.nome[0].toUpperCase()}</div>
                            <div><div style="font-size:15px;font-weight:700;color:var(--text-main);">${m.nome}</div><div style="font-size:12px;color:var(--text-dim);">${m.funcao}</div></div>
                        </div>
                        <div style="display:flex;gap:8px;text-align:center;flex-wrap:wrap;">
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:6px 12px;"><div style="font-size:10px;color:var(--text-dim);">Pendentes</div><div style="font-size:18px;font-weight:700;color:${pendentes.length?'var(--yellow)':'var(--green)'};">${pendentes.length}</div></div>
                            <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.2);border-radius:8px;padding:6px 12px;"><div style="font-size:10px;color:var(--red);">Atrasadas</div><div style="font-size:18px;font-weight:700;color:var(--red);">${atrasadas.length}</div></div>
                            <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:6px 12px;"><div style="font-size:10px;color:var(--green);">Feitas</div><div style="font-size:18px;font-weight:700;color:var(--green);">${feitas.length}</div></div>
                            ${tmed>0?`<div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:8px;padding:6px 12px;"><div style="font-size:10px;color:var(--blue);">T. médio</div><div style="font-size:14px;font-weight:700;color:var(--blue);">${tmed}min</div></div>`:''}
                        </div>
                    </div>
                    ${pendentes.length ? pendentes.map(t => {
                const atrasada = t.prazo && new Date(t.prazo) < hoje;
                return `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:var(--bg-surface);border:1px solid ${atrasada?'rgba(255,77,77,0.3)':'var(--border)'};border-radius:8px;margin-bottom:6px;">
                            <div>
                                <div style="font-size:13px;font-weight:600;color:var(--text-main);">${t.titulo}</div>
                                <div style="font-size:11px;color:var(--text-dim);">${t.prazo?'📅 '+new Date(t.prazo).toLocaleDateString('pt-BR'):'Sem prazo'}${atrasada?' <span style="color:var(--red);font-weight:700;">· ATRASADA</span>':''}</div>
                            </div>
                            <button onclick="concluirTarefaEquipe(${t.id})" class="btn-success" style="padding:5px 12px;font-size:11px;">✓ Feito</button>
                        </div>`;
            }).join('') : '<div style="font-size:12px;color:var(--green);padding:8px;">✓ Sem tarefas pendentes</div>'}
                </div>`;
    }).join('');
}
async function concluirTarefaEquipe(id) {
    const tarefas = [...(_ler('tarefas')||[])];
    const idx = tarefas.findIndex(t=>t.id===id);
    if (idx===-1) return;
    tarefas[idx].status = 'concluida';
    tarefas[idx].concluidaEm = new Date().toISOString();
    if (!tarefas[idx].historico) tarefas[idx].historico=[];
    tarefas[idx].historico.push({data:new Date().toLocaleDateString('pt-BR'),quem:tarefas[idx].responsavel,minutos:tarefas[idx].tempoGastoMin||0});
    await _salvar('tarefas', tarefas);
    renderEquipe();
}
function renderProdutividade() {
    const tarefas = _ler('tarefas')||[];
    const membros = _ler('tar-membros')||[];
    const hoje    = new Date(); hoje.setHours(0,0,0,0);
    const el = document.getElementById('tar-prod-painel');
    if (!el) return;
    const pessoas = [{id:'eu',nome:'Eu mesmo',funcao:'Você'}, ...membros];
    el.innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;">`+
    pessoas.map(p => {
        const delas   = tarefas.filter(t=>String(t.responsavelId)===String(p.id));
        const feitas  = delas.filter(t=>t.status==='concluida');
        const atrasad = delas.filter(t=>t.status!=='concluida'&&t.prazo&&new Date(t.prazo)<hoje);
        const dentroPrazo = feitas.filter(t=>t.tempoGastoMin<=(t.tempoEst||Infinity));
        const total   = delas.length;
        const taxa    = total>0?Math.round((feitas.length/total)*100):0;
        const tmed    = feitas.length?Math.round(feitas.reduce((s,t)=>s+(t.tempoGastoMin||0),0)/feitas.length):0;
        const corTaxa = taxa>=80?'var(--green)':taxa>=50?'var(--yellow)':'var(--red)';
        return `<div class="form-section" style="padding:16px;">
                    <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;">
                        <div style="width:40px;height:40px;border-radius:50%;background:var(--purple-bg);color:var(--purple-light);display:flex;align-items:center;justify-content:center;font-size:18px;font-weight:700;">${p.nome[0].toUpperCase()}</div>
                        <div><div style="font-size:14px;font-weight:700;color:var(--text-main);">${p.nome}</div><div style="font-size:11px;color:var(--text-dim);">${p.funcao}</div></div>
                    </div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
                        <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;"><div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;">Total</div><div style="font-size:22px;font-weight:800;color:var(--text-main);">${total}</div></div>
                        <div style="background:var(--green-bg);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;text-align:center;"><div style="font-size:10px;color:var(--green);text-transform:uppercase;">Concluídas</div><div style="font-size:22px;font-weight:800;color:var(--green);">${feitas.length}</div></div>
                        <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:8px;padding:10px;text-align:center;"><div style="font-size:10px;color:var(--red);text-transform:uppercase;">Atrasadas</div><div style="font-size:22px;font-weight:800;color:var(--red);">${atrasad.length}</div></div>
                        <div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:8px;padding:10px;text-align:center;"><div style="font-size:10px;color:var(--blue);text-transform:uppercase;">T. médio</div><div style="font-size:18px;font-weight:800;color:var(--blue);">${tmed>0?tmed+'min':'—'}</div></div>
                    </div>
                    <div style="margin-bottom:6px;">
                        <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;"><span style="color:var(--text-muted);">Taxa de conclusão</span><span style="color:${corTaxa};font-weight:700;">${taxa}%</span></div>
                        <div style="background:var(--bg-hover);border-radius:4px;height:8px;"><div style="width:${taxa}%;background:${corTaxa};height:100%;border-radius:4px;transition:width 0.4s;"></div></div>
                    </div>
                    ${feitas.length&&dentroPrazo.length<feitas.length?`<div style="font-size:11px;color:var(--yellow);margin-top:6px;">⚠️ ${feitas.length-dentroPrazo.length} tarefa(s) acima do tempo estimado</div>`:''}
                    ${taxa<50&&total>2?`<div style="font-size:11px;color:var(--red);margin-top:4px;">🚨 Taxa de conclusão baixa</div>`:''}
                </div>`;
    }).join('')+'</div>';
}
