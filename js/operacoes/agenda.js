// Agenda

// ═══════════════════════════════════════════════════
// AGENDA
// ═══════════════════════════════════════════════════
var _agendaMes  = new Date().getMonth();
var _agendaAno  = new Date().getFullYear();
var _agendaDiaSel = null;
function iniciarAgenda() {
    var el = document.getElementById('agenda');
    if (!el) return;
    renderAgenda();
}
function agendaMudarMes(delta) { _agendaMes += delta; if(_agendaMes>11){_agendaMes=0;_agendaAno++;} if(_agendaMes<0){_agendaMes=11;_agendaAno--;} renderAgenda(); }
function agendaHoje() { _agendaMes=new Date().getMonth(); _agendaAno=new Date().getFullYear(); renderAgenda(); }
function renderAgenda() {
    var titulo = document.getElementById('agenda-titulo');
    if (titulo) titulo.textContent = new Date(_agendaAno, _agendaMes, 1).toLocaleDateString('pt-BR', {month:'long',year:'numeric'}).replace(/^\w/, function(c){ return c.toUpperCase(); });

    var grid     = document.getElementById('agenda-grid');
    if (!grid) return;

    var tarefas  = _ler('tarefas')         || [];
    var obrig    = _ler('fin-obrigacoes')  || [];
    var eventos  = _ler('agenda-eventos')  || [];
    var parcelas = _ler('fin-parcelas')    || [];
    var contMes  = _ler('contas-mes')      || [];

    // Montar mapa de eventos por data
    var eventosPorData = {};
    function addEv(data, ev) {
        if (!eventosPorData[data]) eventosPorData[data] = [];
        eventosPorData[data].push(ev);
    }

    // Tarefas com prazo
    tarefas.filter(function(t){ return t.prazo && t.status!=='concluida'; }).forEach(function(t){
        addEv(t.prazo, { label: t.titulo, cor:'rgba(124,58,237,0.75)', tipo:'tarefa' });
    });
    // Obrigações
    obrig.filter(function(o){ return o.vencimento && o.status!=='quitado'; }).forEach(function(o){
        addEv(o.vencimento.slice(0,10), { label: o.descricao||o.nome, cor:'rgba(244,63,94,0.75)', tipo:'conta' });
    });
    // Contas do mês
    contMes.filter(function(c){ return c.vencimento && !c.paga; }).forEach(function(c){
        addEv(c.vencimento, { label: c.descricao||c.nome, cor:'rgba(244,63,94,0.65)', tipo:'conta' });
    });
    // Cartões de crédito — mostrar total da fatura no dia de vencimento
    var mesAtualStr = _agendaAno + '-' + String(_agendaMes+1).padStart(2,'0');
    var cartoesList = _ler('fin-cartoes') || [];
    cartoesList.forEach(function(ct) {
        if (!ct.diaVencimento) return;
        var parcsCartao = parcelas.filter(function(p){ return p.cartaoId===ct.id && p.mesParcela===mesAtualStr && !p.paga; });
        if (!parcsCartao.length) return;
        var totalFatura = parcsCartao.reduce(function(s,p){ return s+(p.valor||0); }, 0);
        var dia = String(ct.diaVencimento).padStart(2,'0');
        var dataVenc = mesAtualStr + '-' + dia;
        addEv(dataVenc, { label: '💳 ' + ct.nome + ' — R$ ' + totalFatura.toFixed(0), cor:'rgba(167,139,250,0.75)', tipo:'conta' });
    });
    // Eventos manuais
    eventos.forEach(function(e){
        addEv(e.data, { label: e.titulo, cor:'rgba(16,185,129,0.75)', tipo:'evento' });
    });
    // Compras de fornecedores com prazo de entrega
    var fornComps = _ler('forn-compras') || [];
    fornComps.filter(function(c){ return c.prazoEntrega; }).forEach(function(c){
        addEv(c.prazoEntrega, { label: '🚚 ' + (c.descricao||'Entrega'), cor:'rgba(59,130,246,0.7)', tipo:'evento' });
    });

    // Montar grid
    var primeiro = new Date(_agendaAno, _agendaMes, 1);
    var ultimo   = new Date(_agendaAno, _agendaMes+1, 0);
    var hoje     = new Date(); hoje.setHours(0,0,0,0);
    var cells    = '';
    var diasAntes= primeiro.getDay();

    // Dias do mês anterior
    var mesAnt = _agendaMes === 0 ? 11 : _agendaMes - 1;
    var anoAnt  = _agendaMes === 0 ? _agendaAno - 1 : _agendaAno;
    var ultimoAnt = new Date(anoAnt, mesAnt+1, 0).getDate();
    for (var d = ultimoAnt - diasAntes + 1; d <= ultimoAnt; d++) {
        cells += '<div class="agenda-dia outro-mes"><div style="font-size:11px;color:var(--text-dim);font-weight:600;margin-bottom:3px;">' + d + '</div></div>';
    }

    // Dias do mês atual
    for (var d = 1; d <= ultimo.getDate(); d++) {
        var dataStr = _agendaAno + '-' + String(_agendaMes+1).padStart(2,'0') + '-' + String(d).padStart(2,'0');
        var ehHoje  = new Date(_agendaAno, _agendaMes, d).getTime() === hoje.getTime();
        var evsDia  = eventosPorData[dataStr] || [];
        var htmlEvs = evsDia.slice(0,3).map(function(e){
            return '<div class="agenda-evento" style="background:' + e.cor + ';color:#fff;">' + e.label + '</div>';
        }).join('') + (evsDia.length > 3 ? '<div style="font-size:9px;color:var(--text-dim);">+' + (evsDia.length-3) + ' mais</div>' : '');

        cells += '<div class="agenda-dia' + (ehHoje?' hoje':'') + '" onclick="agendaVerDia(\x27' + dataStr + '\x27)">' +
            '<div style="font-size:12px;font-weight:' + (ehHoje?'800':'600') + ';color:' + (ehHoje?'var(--purple-light)':'var(--text-main)') + ';margin-bottom:3px;">' + d + '</div>' +
            htmlEvs +
        '</div>';
    }

    // Dias do próximo mês
    var totalCells = diasAntes + ultimo.getDate();
    var resto = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);
    for (var d = 1; d <= resto; d++) {
        cells += '<div class="agenda-dia outro-mes"><div style="font-size:11px;color:var(--text-dim);font-weight:600;margin-bottom:3px;">' + d + '</div></div>';
    }

    grid.innerHTML = cells;
    document.getElementById('agenda-detalhe').style.display = 'none';
}
function agendaVerDia(dataStr) {
    var detalhe  = document.getElementById('agenda-detalhe');
    if (!detalhe) return;
    _agendaDiaSel = dataStr;

    var tarefas  = (_ler('tarefas')||[]).filter(function(t){ return t.prazo===dataStr && t.status!=='concluida'; });
    var obrig    = (_ler('fin-obrigacoes')||[]).filter(function(o){ return o.vencimento&&o.vencimento.slice(0,10)===dataStr && o.status!=='quitado'; });
    var eventos  = (_ler('agenda-eventos')||[]).filter(function(e){ return e.data===dataStr; });
    var dataFmt  = new Date(dataStr+'T12:00:00').toLocaleDateString('pt-BR', {weekday:'long',day:'numeric',month:'long'});

    var html = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
        '<div style="font-size:14px;font-weight:700;color:var(--text-main);">📅 ' + dataFmt + '</div>' +
        '<div style="display:flex;gap:6px;">' +
            '<button onclick="abrirFormEvento(\x27' + dataStr + '\x27)" style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:4px 10px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;font-family:inherit;">+ Evento</button>' +
            '<button onclick="document.getElementById(\x27agenda-detalhe\x27).style.display=\x27none\x27" style="background:none;border:none;color:var(--text-dim);cursor:pointer;font-size:16px;">✕</button>' +
        '</div>' +
    '</div>';

    if (!tarefas.length && !obrig.length && !eventos.length) {
        html += '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:16px 0;">Nenhum evento neste dia</div>';
    }

    if (tarefas.length) html += '<div style="font-size:10px;color:var(--purple-light);font-weight:700;text-transform:uppercase;margin-bottom:6px;">✅ Tarefas</div>' +
        tarefas.map(function(t){ return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(124,58,237,0.08);border:1px solid rgba(124,58,237,0.2);border-radius:8px;margin-bottom:5px;font-size:12px;"><span style="color:var(--text-main);font-weight:600;">' + t.titulo + '</span><span style="font-size:10px;color:var(--text-dim);">' + (t.tipo||'') + '</span></div>'; }).join('');

    if (obrig.length) html += '<div style="font-size:10px;color:var(--red);font-weight:700;text-transform:uppercase;margin:8px 0 6px;">💳 Contas a Pagar</div>' +
        obrig.map(function(o){ return '<div style="display:flex;justify-content:space-between;padding:7px 10px;background:rgba(244,63,94,0.06);border:1px solid rgba(244,63,94,0.2);border-radius:8px;margin-bottom:5px;font-size:12px;"><span style="color:var(--text-main);font-weight:600;">' + (o.descricao||o.nome) + '</span><span style="color:var(--red);font-weight:700;">R$ ' + (o.valor||0).toFixed(0) + '</span></div>'; }).join('');

    if (eventos.length) html += '<div style="font-size:10px;color:var(--green);font-weight:700;text-transform:uppercase;margin:8px 0 6px;">📌 Eventos</div>' +
        eventos.map(function(e){ return '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.2);border-radius:8px;margin-bottom:5px;font-size:12px;"><span style="color:var(--text-main);font-weight:600;">' + e.titulo + '</span><button onclick="deletarEvento(' + e.id + ')" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:12px;">🗑️</button></div>'; }).join('');

    detalhe.innerHTML = html;
    detalhe.style.display = 'block';
}
function abrirFormEvento(dataPresel) {
    _modalBase('modal-evento', '📌 Novo Evento',
        '<div class="form-group"><label>Título *</label>' +
        '<input type="text" id="ev-titulo" placeholder="Ex: Reunião com fornecedor, Feira..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Data *</label>' +
        '<input type="date" id="ev-data" value="' + (dataPresel||_hojeLocal()) + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Horário</label>' +
        '<input type="time" id="ev-hora" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div></div>' +
        '<div class="form-group"><label>Descrição</label>' +
        '<textarea id="ev-desc" placeholder="Detalhes do evento..." style="width:100%;min-height:50px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;"></textarea></div>',
        '<button onclick="salvarEvento()" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar</button>' +
        '<button onclick="document.getElementById(\x27modal-evento\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarEvento() {
    var titulo = document.getElementById('ev-titulo')?.value.trim();
    var data   = document.getElementById('ev-data')?.value;
    var hora   = document.getElementById('ev-hora')?.value||'';
    var desc   = document.getElementById('ev-desc')?.value.trim()||'';
    if (!titulo||!data) { alert('Preencha título e data'); return; }
    var eventos = _ler('agenda-eventos') || [];
    eventos.push({ id: Date.now()+Math.floor(Math.random()*1000), titulo, data, hora, descricao:desc, criadoEm: new Date().toISOString() });
    await _salvar('agenda-eventos', eventos);
    document.getElementById('modal-evento')?.remove();
    renderAgenda();
    if (_agendaDiaSel === data) agendaVerDia(data);
}
async function deletarEvento(id) {
    if (!confirm('Excluir este evento?')) return;
    await _salvar('agenda-eventos', (_ler('agenda-eventos')||[]).filter(function(e){ return e.id!==id; }));
    renderAgenda();
    document.getElementById('agenda-detalhe').style.display='none';
}
