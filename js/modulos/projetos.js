// Projetos, estratégias e simulações

// ═══════════════════════════════════════════════════════
// PROJETOS & ESTRATÉGIAS
// ═══════════════════════════════════════════════════════

var _PROJ_STATUS = {
    planejando: { label:'🗺️ Planejando', cor:'rgba(59,130,246,0.15)', txt:'var(--blue)' },
    ativo:      { label:'🚀 Ativo',      cor:'rgba(16,185,129,0.15)', txt:'var(--green)' },
    pausado:    { label:'⏸️ Pausado',    cor:'rgba(255,193,7,0.15)',  txt:'#ffc107' },
    concluido:  { label:'✅ Concluído',  cor:'rgba(124,58,237,0.15)',txt:'var(--purple-light)' }
};
var _EST_STATUS = {
    pendente:   { label:'⏳ Pendente',   cor:'var(--text-dim)' },
    executando: { label:'🔄 Executando', cor:'var(--blue)' },
    concluida:  { label:'✅ Concluída',  cor:'var(--green)' },
    descartada: { label:'❌ Descartada', cor:'var(--red)' }
};
function renderProjetos() {
    var el = document.getElementById('proj-lista');
    if (!el) return;
    var projetos    = _ler('projetos')         || [];
    var estrategias = _ler('proj-estrategias') || [];
    var lojas       = _ler('lojas')            || [];
    var filtroLoja  = document.getElementById('proj-filtro-loja')?.value  || '';
    var filtroSt    = document.getElementById('proj-filtro-status')?.value || '';

    var lista = projetos.filter(function(p) {
        if (filtroLoja && String(p.lojaId) !== String(filtroLoja)) return false;
        if (filtroSt   && p.status !== filtroSt) return false;
        return true;
    }).sort(function(a,b) {
        var ord = {ativo:0,planejando:1,pausado:2,concluido:3};
        return (ord[a.status]||1) - (ord[b.status]||1);
    });

    if (!lista.length) {
        el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-dim);">' +
            '<div style="font-size:48px;margin-bottom:12px;">🎯</div>' +
            '<div style="font-size:15px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">Nenhum projeto ainda</div>' +
            '<div style="font-size:12px;margin-bottom:16px;">Crie um projeto, defina sua meta e desenvolva estratégias para alcançá-la</div>' +
            '<button onclick="abrirFormProjeto()" class="btn-primary">+ Criar primeiro projeto</button>' +
        '</div>';
        return;
    }

    // ─── Helpers ───
    var formatarDuracao = function(inicioISO, fimISO) {
        if (!inicioISO || !fimISO) return null;
        var dini = new Date(inicioISO);
        var dfim = new Date(fimISO);
        if (isNaN(dini) || isNaN(dfim)) return null;
        var msDiff = dfim - dini;
        if (msDiff < 0) return null;
        var dias  = Math.floor(msDiff / 86400000);
        var horas = Math.floor((msDiff % 86400000) / 3600000);
        if (dias === 0) return horas + 'h';
        if (horas === 0) return dias + 'd';
        return dias + 'd ' + horas + 'h';
    };
    var paraInputDate = function(iso) {
        if (!iso) return '';
        var d = new Date(iso);
        if (isNaN(d)) return iso.slice(0, 10);
        return d.toISOString().slice(0, 10);
    };

    // ─── Helper: monta seção colapsável (<details>) ───
    // chave = identificador único pra status open/closed
    // titulo = HTML do título
    // resumo = HTML extra mostrado no header (ex: contador)
    // conteudo = HTML completo da seção
    // defaultOpen = true/false
    var secaoColap = function(chave, titulo, resumo, conteudo, defaultOpen) {
        var aberto = defaultOpen ? ' open' : '';
        return '<details' + aberto + ' class="est-secao" style="background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.06);border-radius:12px;margin-bottom:12px;overflow:hidden;">' +
            '<summary style="cursor:pointer;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;list-style:none;user-select:none;transition:background 0.15s;">' +
                '<div style="font-size:12px;font-weight:700;color:#fff;display:flex;align-items:center;gap:8px;">' +
                    '<span style="display:inline-block;transition:transform 0.2s;font-size:10px;color:var(--text-dim);" class="est-chevron">▶</span>' +
                    '<span>' + titulo + '</span>' +
                '</div>' +
                (resumo ? '<div style="font-size:10px;color:var(--text-dim);font-family:JetBrains Mono,monospace;font-weight:600;">' + resumo + '</div>' : '') +
            '</summary>' +
            '<div style="padding:0 14px 14px;">' + conteudo + '</div>' +
        '</details>';
    };

    el.innerHTML = lista.map(function(p) {
        var lojaObj = lojas.find(function(l){ return String(l.id)===String(p.lojaId); });
        var ests    = estrategias.filter(function(e){ return e.projetoId===p.id; });
        var concl   = ests.filter(function(e){ return e.status==='concluida'; }).length;
        var exec    = ests.filter(function(e){ return e.status==='executando'; }).length;
        var pct     = ests.length > 0 ? Math.round((concl/ests.length)*100) : 0;
        var st      = _PROJ_STATUS[p.status] || _PROJ_STATUS.planejando;
        var prazoStr= p.prazo ? new Date(p.prazo+'T00:00:00').toLocaleDateString('pt-BR') : '';
        var diasPrazo= p.prazo ? Math.ceil((new Date(p.prazo)-new Date())/86400000) : null;
        var corPrazo = diasPrazo !== null ? (diasPrazo < 0 ? 'var(--red)' : diasPrazo < 7 ? '#ffc107' : 'var(--text-dim)') : 'var(--text-dim)';

        // ── Simulações vinculadas ao projeto ──
        var simsProjRender = (_ler('proj-simulacoes')||[]).filter(function(s){ return s.projetoId===p.id; });

        var simCardHTML = function(s) {
            var preco       = s.precoSugerido || 0;
            var custo       = s.custo || 0;
            var margemPct   = custo > 0 ? Math.round((preco - custo) / custo * 100) : 0;
            var corMargem   = margemPct >= 100 ? 'var(--green)' : (margemPct >= 30 ? '#ffc107' : 'var(--red)');
            var bgMargem    = margemPct >= 100 ? 'rgba(16,185,129,0.10)' : (margemPct >= 30 ? 'rgba(255,193,7,0.10)' : 'rgba(244,63,94,0.10)');
            var lucroMes    = s.lucroNoMes || 0;
            var giroDias    = s.giroDias || 0;
            var girosMes    = s.girosNoMes || 0;
            return '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.7), rgba(19,19,38,0.6));border:1px solid rgba(255,255,255,0.06);border-radius:16px;padding:16px;position:relative;overflow:hidden;backdrop-filter:blur(20px);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">' +
                    '<div style="font-size:14px;font-weight:700;color:#fff;letter-spacing:-0.01em;">📊 ' + (s.nome || 'Simulação') + '</div>' +
                    '<div style="display:flex;gap:4px;">' +
                        '<button onclick="svAbrirParaEditar(' + p.id + ',' + s.id + ')" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);color:var(--text-dim);width:24px;height:24px;border-radius:6px;cursor:pointer;font-size:10px;display:flex;align-items:center;justify-content:center;" title="Editar">✏️</button>' +
                        '<button onclick="svDeletar(' + s.id + ')" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);color:var(--text-dim);width:24px;height:24px;border-radius:6px;cursor:pointer;font-size:10px;display:flex;align-items:center;justify-content:center;" title="Excluir">🗑️</button>' +
                    '</div>' +
                '</div>' +
                '<div style="margin-bottom:12px;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,0.06);">' +
                    '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;">' +
                        '<span style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:600;">Preço de venda</span>' +
                        '<span style="font-size:10px;color:' + corMargem + ';background:' + bgMargem + ';padding:2px 7px;border-radius:6px;font-weight:700;font-family:JetBrains Mono,monospace;">' + margemPct + '% margem</span>' +
                    '</div>' +
                    '<div style="font-size:24px;font-weight:800;color:#fff;letter-spacing:-0.02em;line-height:1;"><span style="font-size:13px;color:var(--text-dim);font-weight:500;margin-right:3px;">R$</span>' + preco.toFixed(0) + '</div>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">' +
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px;">' +
                        '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:3px;">💰 Lucro/un</div>' +
                        '<div style="font-size:14px;font-weight:800;color:var(--blue);font-family:JetBrains Mono,monospace;">R$ ' + (s.meuLucroUnit||0).toFixed(0) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px;">' +
                        '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:3px;">🎯 Un. p/ meta</div>' +
                        '<div style="font-size:14px;font-weight:800;color:#fff;font-family:JetBrains Mono,monospace;">' + (s.qtdNecessaria||'—') + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px;">' +
                        '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:3px;">💼 Capital' + (s.capitalPorGiro?'/giro':'') + '</div>' +
                        '<div style="font-size:14px;font-weight:800;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ' + (s.capitalPorGiro||s.capitalNecessario||0).toFixed(0) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px;">' +
                        '<div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.06em;font-weight:600;margin-bottom:3px;">💵 Pró-lab</div>' +
                        '<div style="font-size:14px;font-weight:800;color:#ffc107;font-family:JetBrains Mono,monospace;">R$ ' + (s.proLabTotal||0).toFixed(0) + '</div>' +
                    '</div>' +
                '</div>' +
                (giroDias > 0 || lucroMes > 0 ?
                    '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;">' +
                        '<span style="color:var(--text-dim);">' + (giroDias>0?'🔄 <b style="color:#fff;font-weight:700;font-family:JetBrains Mono,monospace;">'+girosMes+'×/mês</b> · '+giroDias+'d giro':'') + '</span>' +
                        (lucroMes > 0 ? '<span style="color:var(--green);font-weight:700;font-family:JetBrains Mono,monospace;">R$ ' + lucroMes.toFixed(0) + '/mês</span>' : '') +
                    '</div>'
                : '') +
                (s.notas ? '<div style="font-size:11px;color:#fff;margin-top:10px;padding:8px;background:rgba(168,85,247,0.05);border:1px solid rgba(168,85,247,0.15);border-radius:6px;border-left:2px solid var(--purple-light);">📝 ' + s.notas.replace(/</g,'&lt;').replace(/\n/g,'<br>') + '</div>' : '') +
            '</div>';
        };

        // ─── Somatório das simulações ───
        var somaSimulacoes = function(sims) {
            if (!sims.length) return '';
            var totalLucroMes  = 0, totalProLab = 0, totalCapGiro = 0, totalCapTotal = 0;
            var margens = [];
            sims.forEach(function(s){
                totalLucroMes += s.lucroNoMes || 0;
                totalProLab   += s.proLabTotal || 0;
                totalCapGiro  += s.capitalPorGiro || 0;
                totalCapTotal += s.capitalNecessario || 0;
                if (s.custo > 0 && s.precoSugerido > 0) {
                    margens.push(((s.precoSugerido - s.custo) / s.custo) * 100);
                }
            });
            var mediaMargem = margens.length ? (margens.reduce(function(a,b){return a+b;}, 0) / margens.length) : 0;

            return '<div style="background:linear-gradient(135deg, rgba(16,185,129,0.08), rgba(59,130,246,0.04));border:1px solid rgba(16,185,129,0.25);border-radius:14px;padding:16px;margin-top:14px;">' +
                '<div style="font-size:11px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:12px;display:flex;align-items:center;gap:8px;">' +
                    '<span>💰 Somatório das ' + sims.length + ' simulações</span>' +
                '</div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;">' +
                    '<div style="background:rgba(16,185,129,0.05);border:1px solid rgba(16,185,129,0.20);border-radius:10px;padding:11px;text-align:center;">' +
                        '<div style="font-size:9px;color:var(--green);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">💰 Lucro/mês total</div>' +
                        '<div style="font-size:18px;font-weight:800;color:var(--green);font-family:JetBrains Mono,monospace;letter-spacing:-0.01em;">R$ ' + totalLucroMes.toLocaleString('pt-BR',{maximumFractionDigits:0}) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(255,193,7,0.05);border:1px solid rgba(255,193,7,0.22);border-radius:10px;padding:11px;text-align:center;">' +
                        '<div style="font-size:9px;color:#ffc107;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">💵 Pró-labore total</div>' +
                        '<div style="font-size:18px;font-weight:800;color:#ffc107;font-family:JetBrains Mono,monospace;letter-spacing:-0.01em;">R$ ' + totalProLab.toLocaleString('pt-BR',{maximumFractionDigits:0}) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(59,130,246,0.05);border:1px solid rgba(59,130,246,0.22);border-radius:10px;padding:11px;text-align:center;">' +
                        '<div style="font-size:9px;color:var(--blue);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">💼 Capital de giro</div>' +
                        '<div style="font-size:18px;font-weight:800;color:var(--blue);font-family:JetBrains Mono,monospace;letter-spacing:-0.01em;">R$ ' + totalCapGiro.toLocaleString('pt-BR',{maximumFractionDigits:0}) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(168,85,247,0.05);border:1px solid rgba(168,85,247,0.22);border-radius:10px;padding:11px;text-align:center;">' +
                        '<div style="font-size:9px;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">📊 Média margem</div>' +
                        '<div style="font-size:18px;font-weight:800;color:var(--purple-light);font-family:JetBrains Mono,monospace;letter-spacing:-0.01em;">' + mediaMargem.toFixed(0) + '%</div>' +
                    '</div>' +
                '</div>' +
            '</div>';
        };

        var htmlSims = '';
        if (simsProjRender.length) {
            var simsConteudo = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin-bottom:0;margin-top:4px;">' +
                    simsProjRender.map(simCardHTML).join('') +
                '</div>' +
                somaSimulacoes(simsProjRender);
            var resumoSims = simsProjRender.length + ' produto' + (simsProjRender.length !== 1 ? 's' : '');
            htmlSims = secaoColap('sims', '📊 Simulações do Projeto', resumoSims, simsConteudo, true) +
                       '<div style="margin-bottom:6px;"></div>';
        }

        // ── Card de estratégia (com seções colapsáveis) ──
        var estrategiaCardHTML = function(e) {
            var statusClass = e.status || 'pendente';
            var corBarra    = statusClass === 'pendente'   ? 'linear-gradient(90deg,#f59e0b,#f97316)'
                            : statusClass === 'executando' ? 'linear-gradient(90deg,#3b82f6,#06b6d4)'
                            : statusClass === 'concluida'  ? 'linear-gradient(90deg,#10b981,#14b8a6)'
                            :                                'linear-gradient(90deg,#f43f5e,#ec4899)';
            var borderCor   = statusClass === 'pendente'   ? 'rgba(245,158,11,0.18)'
                            : statusClass === 'executando' ? 'rgba(59,130,246,0.20)'
                            : statusClass === 'concluida'  ? 'rgba(16,185,129,0.20)'
                            :                                'rgba(244,63,94,0.18)';

            // Capital
            var nec   = e.capitalNecessario || 0;
            var disp  = e.capitalDisponivel || 0;
            var falta = Math.max(0, nec - disp);
            var sobra = disp >= nec && nec > 0;

            // Checklist
            var cl = e.checklist || [];
            var clTotal  = cl.length;
            var clFeitos = cl.filter(function(c){ return c.feito; }).length;
            var clPct    = clTotal > 0 ? Math.round((clFeitos/clTotal)*100) : 0;
            var clPend   = clTotal - clFeitos;

            // Metas
            var metasList = Array.isArray(e.metas) ? e.metas.slice() : [];
            if (!metasList.length && e.meta) metasList = [e.meta];

            // Diagnóstico — duração
            var inicioISO = e.dataInicio || e.criadoEm || null;
            var fimISO    = e.dataConclusao || (e.status === 'concluida' ? new Date().toISOString() : null);
            if (e.criadoEm && !e.dataInicio) {
                var partes = (e.criadoEm || '').split('/');
                if (partes.length === 3) {
                    var dCriado = new Date(partes[2] + '-' + partes[1] + '-' + partes[0] + 'T00:00:00');
                    if (!isNaN(dCriado)) inicioISO = dCriado.toISOString();
                }
            }
            var duracaoTxt = formatarDuracao(inicioISO, fimISO);
            var atingiuMap = {
                'sim':     { label: '✅ Sim, totalmente',  cor: 'var(--green)',    bg: 'rgba(16,185,129,0.10)' },
                'parcial': { label: '⚠️ Parcialmente',     cor: '#ffc107',         bg: 'rgba(255,193,7,0.10)'  },
                'nao':     { label: '❌ Não',              cor: 'var(--red)',      bg: 'rgba(244,63,94,0.10)'  },
                '':        { label: '— Em avaliação',     cor: 'var(--text-dim)', bg: 'rgba(255,255,255,0.04)' }
            };
            var atingiu  = atingiuMap[e.diagAtingiu || ''] || atingiuMap[''];

            // ─── SEÇÃO: PLANO/DESCRIÇÃO ───
            var planoSecao = '';
            if (e.descricao) {
                var planoConteudo =
                    '<div style="background:rgba(59,130,246,0.04);border:1px solid rgba(59,130,246,0.15);border-left:3px solid var(--blue);border-radius:8px;padding:12px;font-size:13px;color:#fff;line-height:1.6;font-weight:400;white-space:pre-wrap;word-wrap:break-word;">' +
                        e.descricao.replace(/</g,'&lt;') +
                    '</div>';
                var resumoPlano = e.descricao.length > 80 ? e.descricao.length + ' caracteres' : '';
                planoSecao = secaoColap('plano', '📝 Estratégia / Plano', resumoPlano, planoConteudo, true);
            }

            // ─── SEÇÃO: HIPÓTESE ───
            var hipoteseSecao = '';
            if (e.hipotese) {
                var hipoteseConteudo =
                    '<div style="background:rgba(245,158,11,0.04);border:1px solid rgba(245,158,11,0.18);border-left:3px solid #f59e0b;border-radius:8px;padding:12px;font-size:13px;color:#fff;line-height:1.55;font-weight:400;white-space:pre-wrap;word-wrap:break-word;">' +
                        e.hipotese.replace(/</g,'&lt;') +
                    '</div>';
                hipoteseSecao = secaoColap('hipotese', '💡 Hipótese', '', hipoteseConteudo, true);
            }

            // ─── SEÇÃO: METAS ───
            var metasConteudo = '';
            if (metasList.length > 0) {
                metasConteudo += '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px;">' +
                    metasList.map(function(m, idx){
                        return '<div style="display:flex;align-items:flex-start;gap:8px;background:rgba(168,85,247,0.04);border:1px solid rgba(168,85,247,0.18);border-radius:8px;padding:9px 11px;border-left:3px solid var(--purple-light);">' +
                            '<span style="color:var(--purple-light);font-weight:800;flex-shrink:0;font-family:JetBrains Mono,monospace;font-size:11px;line-height:1.5;">' + (idx + 1) + '.</span>' +
                            '<div style="flex:1;font-size:13px;color:#fff;line-height:1.5;white-space:pre-wrap;word-wrap:break-word;">' + m.replace(/</g,'&lt;') + '</div>' +
                            '<button onclick="estRemoverMeta(' + e.id + ',' + idx + ',' + p.id + ')" style="background:none;border:none;color:var(--border);cursor:pointer;font-size:14px;line-height:1;padding:2px 4px;flex-shrink:0;" title="Remover meta">×</button>' +
                        '</div>';
                    }).join('') +
                '</div>';
            }
            metasConteudo += '<div style="display:flex;gap:6px;">' +
                '<input type="text" id="est-nova-meta-' + e.id + '" placeholder="+ Adicionar meta..." onkeydown="if(event.key===\'Enter\'){estAdicionarMeta(' + e.id + ',' + p.id + ');}" style="flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);color:#fff;padding:7px 10px;border-radius:7px;font-family:inherit;font-size:11px;outline:none;">' +
                '<button onclick="estAdicionarMeta(' + e.id + ',' + p.id + ')" style="background:rgba(168,85,247,0.15);border:1px solid rgba(168,85,247,0.3);color:var(--purple-light);padding:7px 14px;border-radius:7px;font-family:inherit;font-size:11px;font-weight:600;cursor:pointer;">Adicionar</button>' +
            '</div>';
            var resumoMetas = metasList.length > 0 ? metasList.length + ' meta' + (metasList.length > 1 ? 's' : '') : 'nenhuma';
            var metasSecao = secaoColap('metas', '🎯 Metas', resumoMetas, metasConteudo, metasList.length > 0);

            // ─── SEÇÃO: CAPITAL ───
            var capitalSecao = '';
            if (nec > 0) {
                var capConteudo = '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">' +
                    '<div style="background:linear-gradient(135deg,rgba(245,158,11,0.06),transparent);border:1px solid rgba(245,158,11,0.18);border-radius:10px;padding:12px;text-align:center;">' +
                        '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">💼 Necessário</div>' +
                        '<div style="font-size:18px;font-weight:800;color:#ffc107;font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;">R$ ' + nec.toFixed(0) + '</div>' +
                    '</div>' +
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:12px;text-align:center;">' +
                        '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">🪙 Disponível</div>' +
                        '<div style="font-size:18px;font-weight:800;color:' + (disp > 0 ? 'var(--green)' : 'var(--text-dim)') + ';font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;">R$ ' + disp.toFixed(0) + '</div>' +
                    '</div>' +
                    '<div style="background:linear-gradient(135deg,' + (sobra ? 'rgba(16,185,129,0.08)' : 'rgba(244,63,94,0.08)') + ',transparent);border:1px solid ' + (sobra ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.22)') + ';border-radius:10px;padding:12px;text-align:center;">' +
                        '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;margin-bottom:4px;">' + (sobra ? '✅ Sobra' : '❌ Falta') + '</div>' +
                        '<div style="font-size:18px;font-weight:800;color:' + (sobra ? 'var(--green)' : 'var(--red)') + ';font-family:JetBrains Mono,monospace;letter-spacing:-0.02em;">R$ ' + Math.abs(disp - nec).toFixed(0) + '</div>' +
                    '</div>' +
                '</div>';
                var resumoCapital = sobra ? '✅ R$ ' + Math.abs(disp - nec).toFixed(0) + ' sobra' : '❌ R$ ' + falta.toFixed(0) + ' falta';
                capitalSecao = secaoColap('capital', '💼 Capital', resumoCapital, capConteudo, false);
            }

            // ─── SEÇÃO: CHECKLIST ───
            var checklistConteudo = '';
            if (clTotal > 0) {
                checklistConteudo += '<div style="height:5px;background:rgba(255,255,255,0.05);border-radius:99px;overflow:hidden;margin-bottom:12px;">' +
                    '<div style="height:100%;background:linear-gradient(90deg,#a855f7,#06b6d4);border-radius:99px;box-shadow:0 0 10px rgba(168,85,247,0.4);width:' + clPct + '%;transition:width 0.3s;"></div>' +
                '</div>';
                checklistConteudo += '<div style="display:flex;flex-direction:column;gap:5px;">' +
                    cl.map(function(c, idx){
                        return '<div onclick="estToggleChecklist(' + e.id + ',' + idx + ',' + p.id + ')" style="display:flex;align-items:center;gap:9px;padding:8px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;cursor:pointer;transition:all 0.15s;">' +
                            '<div style="width:16px;height:16px;border-radius:4px;border:1.5px solid ' + (c.feito ? 'transparent' : 'rgba(255,255,255,0.2)') + ';' + (c.feito ? 'background:linear-gradient(135deg,#10b981,#14b8a6);box-shadow:0 0 6px rgba(16,185,129,0.3);' : '') + 'flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:10px;color:#fff;">' + (c.feito ? '✓' : '') + '</div>' +
                            '<div style="flex:1;font-size:12px;color:' + (c.feito ? 'var(--text-dim)' : '#fff') + ';' + (c.feito ? 'text-decoration:line-through;' : '') + '">' + (c.texto || '') + '</div>' +
                            '<button onclick="event.stopPropagation(); estRemoverChecklist(' + e.id + ',' + idx + ',' + p.id + ')" style="background:none;border:none;color:var(--border);cursor:pointer;font-size:14px;padding:2px 6px;line-height:1;" title="Remover">×</button>' +
                        '</div>';
                    }).join('') +
                '</div>';
            }
            checklistConteudo += '<div style="display:flex;gap:6px;margin-top:' + (clTotal > 0 ? '10' : '0') + 'px;">' +
                '<input type="text" id="est-novo-cl-' + e.id + '" placeholder="+ Adicionar item ao checklist..." onkeydown="if(event.key===\'Enter\'){estAdicionarChecklist(' + e.id + ',' + p.id + ');}" style="flex:1;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);color:#fff;padding:7px 10px;border-radius:7px;font-family:inherit;font-size:11px;outline:none;">' +
                '<button onclick="estAdicionarChecklist(' + e.id + ',' + p.id + ')" style="background:rgba(168,85,247,0.15);border:1px solid rgba(168,85,247,0.3);color:var(--purple-light);padding:7px 14px;border-radius:7px;font-family:inherit;font-size:11px;font-weight:600;cursor:pointer;">Adicionar</button>' +
            '</div>';
            var resumoChecklist = clTotal > 0
                ? clFeitos + '/' + clTotal + ' · ' + clPct + '%' + (clPend > 0 ? ' · ' + clPend + ' pendentes' : '')
                : 'sem itens';
            var checklistSecao = secaoColap('checklist', '✅ Checklist · execução', resumoChecklist, checklistConteudo, true);

            // ─── SEÇÃO: DIAGNÓSTICO ───
            var diagConteudo =
                '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px;margin-top:4px;">' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">🎯 Atingiu objetivo?</label>' +
                        '<select onchange="estSalvarDiag(' + e.id + ',\'diagAtingiu\',this.value,' + p.id + ')" style="width:100%;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);color:#fff;padding:6px 8px;border-radius:6px;font-family:inherit;font-size:11px;font-weight:600;cursor:pointer;">' +
                            '<option value=""' + (!e.diagAtingiu?' selected':'') + '>— ainda avaliando</option>' +
                            '<option value="sim"' + (e.diagAtingiu==='sim'?' selected':'') + '>✅ Sim, totalmente</option>' +
                            '<option value="parcial"' + (e.diagAtingiu==='parcial'?' selected':'') + '>⚠️ Parcialmente</option>' +
                            '<option value="nao"' + (e.diagAtingiu==='nao'?' selected':'') + '>❌ Não</option>' +
                        '</select>' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">📅 Início</label>' +
                        '<input type="date" value="' + paraInputDate(e.dataInicio || inicioISO) + '" onchange="estSalvarDiagData(' + e.id + ',\'dataInicio\',this.value,' + p.id + ')" style="width:100%;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);color:#fff;padding:6px 8px;border-radius:6px;font-family:inherit;font-size:11px;">' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--text-dim);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">🏁 Conclusão</label>' +
                        '<input type="date" value="' + paraInputDate(e.dataConclusao) + '" onchange="estSalvarDiagData(' + e.id + ',\'dataConclusao\',this.value,' + p.id + ')" style="width:100%;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.08);color:#fff;padding:6px 8px;border-radius:6px;font-family:inherit;font-size:11px;">' +
                    '</div>' +
                '</div>' +
                (duracaoTxt ?
                    '<div style="background:rgba(255,255,255,0.025);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px 12px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;">' +
                        '<span style="font-size:11px;color:var(--text-dim);">⏱️ Tempo de execução</span>' +
                        '<span style="font-size:13px;font-weight:800;color:#fff;font-family:JetBrains Mono,monospace;">' + duracaoTxt + '</span>' +
                    '</div>'
                : '') +
                '<div style="display:grid;grid-template-columns:1fr;gap:8px;margin-bottom:8px;">' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--green);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">✅ O que deu certo</label>' +
                        '<textarea onchange="estSalvarDiag(' + e.id + ',\'diagCerto\',this.value,' + p.id + ')" placeholder="Descreva o que funcionou bem..." style="width:100%;background:rgba(16,185,129,0.04);border:1px solid rgba(16,185,129,0.18);color:#fff;padding:8px 10px;border-radius:6px;font-family:inherit;font-size:11px;min-height:50px;resize:vertical;outline:none;">' + (e.diagCerto || '') + '</textarea>' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--red);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">❌ O que deu errado</label>' +
                        '<textarea onchange="estSalvarDiag(' + e.id + ',\'diagErrado\',this.value,' + p.id + ')" placeholder="Descreva os obstáculos e erros..." style="width:100%;background:rgba(244,63,94,0.04);border:1px solid rgba(244,63,94,0.18);color:#fff;padding:8px 10px;border-radius:6px;font-family:inherit;font-size:11px;min-height:50px;resize:vertical;outline:none;">' + (e.diagErrado || '') + '</textarea>' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:var(--purple-light);text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">🔁 O que fazer diferente na próxima</label>' +
                        '<textarea onchange="estSalvarDiag(' + e.id + ',\'diagProxima\',this.value,' + p.id + ')" placeholder="Lições para a próxima estratégia..." style="width:100%;background:rgba(168,85,247,0.04);border:1px solid rgba(168,85,247,0.18);color:#fff;padding:8px 10px;border-radius:6px;font-family:inherit;font-size:11px;min-height:50px;resize:vertical;outline:none;">' + (e.diagProxima || '') + '</textarea>' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:#fbbf24;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">💡 Aprendizado-chave (1 linha)</label>' +
                        '<input type="text" value="' + (e.diagAprendizado || '').replace(/"/g,'&quot;') + '" onchange="estSalvarDiag(' + e.id + ',\'diagAprendizado\',this.value,' + p.id + ')" placeholder="A grande lição em uma frase..." style="width:100%;background:rgba(251,191,36,0.04);border:1px solid rgba(251,191,36,0.20);color:#fff;padding:8px 10px;border-radius:6px;font-family:inherit;font-size:11px;outline:none;">' +
                    '</div>' +
                    '<div>' +
                        '<label style="font-size:9px;color:#06b6d4;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;display:block;margin-bottom:4px;">🚀 Próxima estratégia sugerida</label>' +
                        '<div style="display:flex;gap:6px;">' +
                            '<input type="text" value="' + (e.diagProxSugerida || '').replace(/"/g,'&quot;') + '" onchange="estSalvarDiag(' + e.id + ',\'diagProxSugerida\',this.value,' + p.id + ')" placeholder="Nome da próxima estratégia..." style="flex:1;background:rgba(6,182,212,0.04);border:1px solid rgba(6,182,212,0.20);color:#fff;padding:8px 10px;border-radius:6px;font-family:inherit;font-size:11px;outline:none;">' +
                            '<button onclick="estCriarSugerida(' + e.id + ',' + p.id + ')" style="background:rgba(6,182,212,0.15);border:1px solid rgba(6,182,212,0.30);color:#06b6d4;padding:6px 12px;border-radius:6px;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;" title="Criar nova estratégia com esse nome">+ Criar</button>' +
                        '</div>' +
                    '</div>' +
                '</div>';
            var resumoDiag = (duracaoTxt ? duracaoTxt + ' · ' : '') + atingiu.label;
            var diagSecao = secaoColap('diagnostico', '🔍 Diagnóstico', resumoDiag, diagConteudo, false);

            return '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.7), rgba(19,19,38,0.6));border:1px solid ' + borderCor + ';border-radius:18px;padding:20px;margin-bottom:14px;backdrop-filter:blur(20px);position:relative;overflow:hidden;">' +
                '<div style="position:absolute;top:0;left:0;right:0;height:3px;background:' + corBarra + ';"></div>' +

                // ── HEADER ──
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;margin-top:4px;">' +
                    '<div style="flex:1;min-width:0;">' +
                        '<div style="font-size:17px;font-weight:700;color:#fff;letter-spacing:-0.02em;">' + (e.titulo || 'Estratégia') + '</div>' +
                    '</div>' +
                    '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
                        '<select onchange="alterarStatusEstrategia(' + e.id + ',this.value,' + p.id + ')" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:5px 8px;border-radius:8px;font-size:11px;font-family:inherit;font-weight:600;cursor:pointer;">' +
                            Object.entries(_EST_STATUS).map(function(en){ return '<option value="' + en[0] + '"' + (e.status===en[0]?' selected':'') + '>' + en[1].label + '</option>'; }).join('') +
                        '</select>' +
                        '<button onclick="abrirFormEstrategia(' + p.id + ',' + e.id + ')" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);color:var(--text-dim);width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;" title="Editar">✏️</button>' +
                        '<button onclick="deletarEstrategia(' + e.id + ',' + p.id + ')" style="background:rgba(255,255,255,0.04);border:1px solid rgba(244,63,94,0.20);color:var(--red);width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:12px;display:flex;align-items:center;justify-content:center;" title="Excluir">🗑️</button>' +
                    '</div>' +
                '</div>' +

                planoSecao +
                hipoteseSecao +
                metasSecao +
                capitalSecao +
                checklistSecao +
                diagSecao +
            '</div>';
        };

        var htmlEsts = ests.length ?
            '<div style="font-size:11px;color:var(--text-dim);text-transform:uppercase;font-weight:700;letter-spacing:0.12em;margin:18px 0 12px;display:flex;align-items:center;gap:8px;">' +
                '<span>🎯 Estratégias de Execução</span>' +
                '<span style="font-size:10px;color:var(--border);font-family:JetBrains Mono,monospace;">' + ests.length + ' fase' + (ests.length !== 1 ? 's' : '') + '</span>' +
            '</div>' +
            ests.map(estrategiaCardHTML).join('')
        : '<div style="text-align:center;color:var(--text-dim);font-size:12px;padding:24px 0;">Nenhuma estratégia ainda — crie a primeira!</div>';

        return '<div class="proj-card">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">' +
                '<div style="flex:1;min-width:0;">' +
                    '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:6px;">' +
                        '<span style="font-size:18px;font-weight:800;color:#fff;letter-spacing:-0.01em;">' + p.nome + '</span>' +
                        '<span class="proj-status-badge" style="background:' + st.cor + ';color:' + st.txt + ';">' + st.label + '</span>' +
                        (lojaObj ? '<span style="font-size:12px;color:#b4b4cc;font-weight:500;">📍 ' + lojaObj.nome + '</span>' : '') +
                    '</div>' +
                    (p.meta ? '<div style="font-size:13px;color:#d4d4e8;line-height:1.5;font-weight:400;">' + p.meta + '</div>' : '') +
                    (prazoStr ? '<div style="font-size:11px;color:' + corPrazo + ';margin-top:4px;font-weight:600;">📅 Prazo: ' + prazoStr + (diasPrazo !== null ? ' (' + (diasPrazo < 0 ? Math.abs(diasPrazo) + 'd atrasado' : diasPrazo + 'd restantes') + ')' : '') + '</div>' : '') +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-shrink:0;">' +
                    '<button onclick="abrirSimuladorVendasProjeto(' + p.id + ')" style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:5px 9px;border-radius:7px;cursor:pointer;font-size:12px;font-weight:700;" title="Simulador de Vendas">📈</button>' +
                    '<button onclick="abrirFormProjeto(' + p.id + ')" style="background:none;border:1px solid var(--border);color:#b4b4cc;padding:5px 9px;border-radius:7px;cursor:pointer;font-size:12px;">✏️</button>' +
                    '<button onclick="deletarProjeto(' + p.id + ')" style="background:none;border:1px solid rgba(255,77,77,0.3);color:var(--red);padding:5px 9px;border-radius:7px;cursor:pointer;font-size:12px;">🗑️</button>' +
                '</div>' +
            '</div>' +
            (ests.length ? '<div style="margin-bottom:12px;">' +
                '<div style="display:flex;justify-content:space-between;font-size:11px;color:#b4b4cc;margin-bottom:5px;font-weight:500;">' +
                    '<span>' + concl + '/' + ests.length + ' estratégias concluídas' + (exec > 0 ? ' · ' + exec + ' em execução' : '') + '</span>' +
                    '<span style="font-weight:700;color:' + (pct===100?'var(--green)':'#fff') + ';font-family:JetBrains Mono,monospace;">' + pct + '%</span>' +
                '</div>' +
                '<div style="height:6px;background:var(--bg-hover);border-radius:3px;overflow:hidden;">' +
                    '<div style="height:100%;border-radius:3px;background:' + (pct===100?'var(--green)':'var(--purple-light)') + ';width:' + pct + '%;transition:width 0.4s;"></div>' +
                '</div>' +
            '</div>' : '') +
            htmlSims +
            htmlEsts +
            '<button onclick="abrirFormEstrategia(' + p.id + ')" style="width:100%;margin-top:12px;background:linear-gradient(135deg, rgba(168,85,247,0.12), rgba(99,102,241,0.08));border:1.5px dashed rgba(168,85,247,0.3);color:var(--purple-light);padding:14px;border-radius:14px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;letter-spacing:0.04em;">+ Nova Estratégia</button>' +
        '</div>';
    }).join('');
}
// ═══════ FUNÇÕES NOVAS PARA O NOVO LAYOUT ═══════

async function estToggleChecklist(estId, idx, projId) {
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e || !e.checklist || !e.checklist[idx]) return;
    e.checklist[idx].feito = !e.checklist[idx].feito;
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estAdicionarChecklist(estId, projId) {
    var input = document.getElementById('est-novo-cl-' + estId);
    if (!input) return;
    var texto = (input.value || '').trim();
    if (!texto) { input.focus(); return; }
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e) return;
    if (!e.checklist) e.checklist = [];
    e.checklist.push({ texto: texto, feito: false });
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estRemoverChecklist(estId, idx, projId) {
    if (!confirm('Remover este item do checklist?')) return;
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e || !e.checklist) return;
    e.checklist.splice(idx, 1);
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estAdicionarMeta(estId, projId) {
    var input = document.getElementById('est-nova-meta-' + estId);
    if (!input) return;
    var texto = (input.value || '').trim();
    if (!texto) { input.focus(); return; }
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e) return;
    if (!Array.isArray(e.metas)) {
        e.metas = e.meta ? [e.meta] : [];
        delete e.meta;
    }
    e.metas.push(texto);
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estRemoverMeta(estId, idx, projId) {
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e) return;
    if (!Array.isArray(e.metas)) {
        e.metas = e.meta ? [e.meta] : [];
        delete e.meta;
    }
    if (!e.metas[idx]) return;
    if (!confirm('Remover esta meta?\n\n"' + e.metas[idx] + '"')) return;
    e.metas.splice(idx, 1);
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estSalvarDiag(estId, campo, valor, projId) {
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e) return;
    e[campo] = valor;
    await _salvar('proj-estrategias', ests);
    if (campo === 'diagAtingiu') renderProjetos();
}
async function estSalvarDiagData(estId, campo, valorDate, projId) {
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e) return;
    if (!valorDate) {
        e[campo] = null;
    } else {
        e[campo] = new Date(valorDate + 'T12:00:00').toISOString();
    }
    await _salvar('proj-estrategias', ests);
    renderProjetos();
}
async function estCriarSugerida(estId, projId) {
    var ests = _ler('proj-estrategias') || [];
    var e = ests.find(function(x){ return x.id === estId; });
    if (!e || !e.diagProxSugerida) {
        alert('Preencha primeiro o nome da próxima estratégia sugerida.');
        return;
    }
    var nova = {
        id: Date.now() + Math.floor(Math.random() * 1000),
        projetoId: projId,
        titulo: e.diagProxSugerida,
        descricao: '',
        hipotese: e.diagAprendizado ? 'Aprendizado da anterior: ' + e.diagAprendizado : '',
        metas: [],
        status: 'pendente',
        checklist: [],
        criadoEm: new Date().toLocaleDateString('pt-BR'),
        dataInicio: new Date().toISOString()
    };
    ests.push(nova);
    await _salvar('proj-estrategias', ests);
    renderProjetos();
    alert('✅ Estratégia "' + nova.titulo + '" criada!');
}
function svAbrirParaEditar(projId, simId) {
    if (typeof abrirSimuladorVendasProjeto === 'function') {
        abrirSimuladorVendasProjeto(projId);
        setTimeout(function(){
            if (typeof svCarregarSimulacao === 'function') {
                svCarregarSimulacao(simId);
            }
        }, 200);
    } else {
        alert('Abra o simulador no botão 📈 do projeto');
    }
}
// ── Formulário: Projeto ──
function abrirFormProjeto(editId) {
    var projetos = _ler('projetos') || [];
    var lojas    = _ler('lojas')    || [];
    var p        = editId ? projetos.find(function(x){ return x.id===editId; }) : null;

    _modalBase('modal-projeto', (p?'✏️ Editar':'🎯 Novo') + ' Projeto',
        '<div class="form-group"><label>Nome do projeto *</label>' +
        '<input type="text" id="pj-nome" value="' + (p?p.nome:'') + '" placeholder="Ex: Expandir vendas da loja 2" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div class="form-group"><label>Meta / Objetivo *</label>' +
        '<textarea id="pj-meta" placeholder="Descreva o que você quer alcançar com este projeto..." style="width:100%;min-height:80px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:13px;resize:vertical;">' + (p?p.meta:'') + '</textarea></div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Loja</label>' +
        '<select id="pj-loja" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<option value="">Geral (todas)</option>' +
        lojas.map(function(l){ return '<option value="' + l.id + '"' + (p&&String(p.lojaId)===String(l.id)?' selected':'') + '>' + l.nome + '</option>'; }).join('') +
        '</select></div>' +

        '<div class="form-group"><label>Status</label>' +
        '<select id="pj-status" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        Object.entries(_PROJ_STATUS).map(function(en){ return '<option value="' + en[0] + '"' + (p&&p.status===en[0]?' selected':'') + '>' + en[1].label + '</option>'; }).join('') +
        '</select></div></div>' +

        '<div class="form-group"><label>Prazo</label>' +
        '<input type="date" id="pj-prazo" value="' + (p&&p.prazo?p.prazo:'') + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div class="form-group"><label>Contexto adicional / Recursos necessários</label>' +
        '<textarea id="pj-contexto" placeholder="Ex: Budget disponível, restrições, recursos..." style="width:100%;min-height:60px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;">' + (p&&p.contexto?p.contexto:'') + '</textarea></div>',

        '<button onclick="salvarProjeto(' + (editId||'null') + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar Projeto</button>' +
        '<button onclick="document.getElementById(\x27modal-projeto\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarProjeto(editId) {
    var nome    = document.getElementById('pj-nome')?.value.trim();
    var meta    = document.getElementById('pj-meta')?.value.trim();
    var lojaId  = document.getElementById('pj-loja')?.value || null;
    var status  = document.getElementById('pj-status')?.value || 'planejando';
    var prazo   = document.getElementById('pj-prazo')?.value || null;
    var contexto= document.getElementById('pj-contexto')?.value.trim() || '';
    if (!nome) { alert('Informe o nome do projeto'); return; }
    if (!meta) { alert('Informe a meta ou objetivo'); return; }

    var projetos = _ler('projetos') || [];
    var agora    = new Date().toISOString();
    if (editId) {
        var idx = projetos.findIndex(function(p){ return p.id===editId; });
        if (idx>=0) Object.assign(projetos[idx], { nome, meta, lojaId, status, prazo, contexto, atualizadoEm: agora });
    } else {
        projetos.push({ id: Date.now()+Math.floor(Math.random()*1000), nome, meta, lojaId, status, prazo, contexto, criadoEm: agora });
    }
    await _salvar('projetos', projetos);
    document.getElementById('modal-projeto')?.remove();
    renderProjetos();
}
async function deletarProjeto(id) {
    if (!confirm('Excluir este projeto e todas as suas estratégias?')) return;
    await _salvar('projetos', (_ler('projetos')||[]).filter(function(p){ return p.id!==id; }));
    await _salvar('proj-estrategias', (_ler('proj-estrategias')||[]).filter(function(e){ return e.projetoId!==id; }));
    renderProjetos();
}
// ── Formulário: Estratégia ──
function abrirFormEstrategia(projetoId, editId) {
    var ests = _ler('proj-estrategias') || [];
    var e    = editId ? ests.find(function(x){ return x.id===editId; }) : null;
    var checklistAtual = (e && e.checklist) ? e.checklist : [];

    var htmlChecklist = '<div class="form-group" style="margin-top:4px;"><label>&#x2705; Checklist / Tarefas</label>' +
        '<div id="est-checklist-lista" style="margin-bottom:6px;">' +
        checklistAtual.map(function(item, i) {
            return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">' +
                '<input type="checkbox" ' + (item.feito?'checked':'') + ' onchange="estCheckToggle(' + i + ')" style="accent-color:var(--purple);width:16px;height:16px;cursor:pointer;">' +
                '<input type="text" value="' + item.texto.replace(/"/g,'&quot;') + '" oninput="estCheckTexto(this,' + i + ')" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:5px 8px;border-radius:6px;font-family:inherit;font-size:12px;">' +
                '<button onclick="estCheckRemover(' + i + ')" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:14px;padding:2px 4px;">&#x2715;</button>' +
            '</div>';
        }).join('') +
        '</div>' +
        '<div style="display:flex;gap:6px;">' +
        '<input type="text" id="est-check-novo" placeholder="Nova tarefa..." onkeydown="if(event.key===\x27Enter\x27){event.preventDefault();estCheckAdicionar();}" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px 10px;border-radius:7px;font-family:inherit;font-size:12px;">' +
        '<button onclick="estCheckAdicionar()" style="background:rgba(124,58,237,0.1);border:1px solid rgba(124,58,237,0.3);color:var(--purple-light);padding:7px 12px;border-radius:7px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;">+ Add</button>' +
        '</div></div>';

    _modalBase('modal-estrategia', (e?'&#x270F;&#xFE0F; Editar':'&#x1F4A1; Nova') + ' Estrategia',
        '<div class="form-group"><label>Titulo da estrategia *</label>' +
        '<input type="text" id="est-titulo" value="' + (e?e.titulo:'') + '" placeholder="Ex: Testar anuncio no Stories com depoimento de cliente" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div class="form-group"><label>Descricao / Plano de execucao</label>' +
        '<textarea id="est-desc" placeholder="Como vai executar esta estrategia? Quais passos?" style="width:100%;min-height:60px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;">' + (e&&e.descricao?e.descricao:'') + '</textarea></div>' +

        '<div class="form-group"><label>Hipotese (o que voce espera que aconteca)</label>' +
        '<input type="text" id="est-hipotese" value="' + (e&&e.hipotese?e.hipotese:'') + '" placeholder="Ex: Acredito que isso vai aumentar o CPL em 20%" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +

        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Prioridade</label>' +
        '<select id="est-prior" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<option value="media"' + (e&&e.prioridade==='media'?' selected':'') + '>Media</option>' +
        '<option value="alta"'  + (e&&e.prioridade==='alta'?' selected':'') + '>Alta</option>' +
        '<option value="baixa"' + (e&&e.prioridade==='baixa'?' selected':'') + '>Baixa</option>' +
        '</select></div>' +
        '<div class="form-group"><label>Prazo</label>' +
        '<input type="date" id="est-prazo" value="' + (e&&e.prazo?e.prazo:'') + '" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +

        htmlChecklist +

        // Metas e capital
        '<div style="height:1px;background:var(--border);margin:8px 0;"></div>' +
        '<div style="font-size:10px;color:var(--purple-light);font-weight:700;text-transform:uppercase;margin-bottom:8px;">🎯 Metas e Capital</div>' +
        '<div class="form-group"><label>Meta / Objetivo desta estratégia</label>' +
        '<textarea id="est-meta" placeholder="Ex: Gerar 30 leads por semana, reduzir CPL para R$15..." style="width:100%;min-height:50px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;">' + (e&&e.meta?e.meta:'') + '</textarea></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Capital necessário (R$)</label>' +
        '<input type="number" id="est-capital-necessario" value="' + (e&&e.capitalNecessario?e.capitalNecessario:'') + '" placeholder="Quanto vai custar executar" oninput="estAtualizarCapital()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Capital disponível (R$)</label>' +
        '<input type="number" id="est-capital-disponivel" value="' + (e&&e.capitalDisponivel?e.capitalDisponivel:'') + '" placeholder="Quanto você tem disponível" oninput="estAtualizarCapital()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +
        '<div id="est-capital-resultado" style="' + ((e&&e.capitalNecessario)?'':'display:none;') + 'background:var(--bg-hover);border-radius:8px;padding:10px;margin-bottom:8px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center;">' +
            '<div><div style="font-size:9px;color:var(--text-dim);">Necessário</div><div id="est-cap-nec-val" style="font-size:14px;font-weight:800;color:#ffc107;">R$ ' + (e&&e.capitalNecessario?parseFloat(e.capitalNecessario).toFixed(0):'0') + '</div></div>' +
            '<div><div style="font-size:9px;color:var(--text-dim);">Disponível</div><div id="est-cap-disp-val" style="font-size:14px;font-weight:800;color:var(--blue);">R$ ' + (e&&e.capitalDisponivel?parseFloat(e.capitalDisponivel).toFixed(0):'0') + '</div></div>' +
            '<div><div id="est-cap-delta-label" style="font-size:9px;color:var(--text-dim);">Sobra</div><div id="est-cap-delta-val" style="font-size:14px;font-weight:800;color:var(--green);">R$ 0</div></div>' +
        '</div>' +

        ((e && (e.status==='concluida'||e.status==='descartada')) ?
        '<div class="form-group"><label>Resultado real</label>' +
        '<textarea id="est-resultado" placeholder="O que aconteceu? Aprendizados..." style="width:100%;min-height:50px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;">' + (e&&e.resultado?e.resultado:'') + '</textarea></div>' : ''),

        '<button onclick="salvarEstrategia(' + projetoId + ',' + (editId||'null') + ')" class="btn-primary" style="flex:1;padding:10px;">Salvar Estrategia</button>' +
        '<button onclick="document.getElementById(\x27modal-estrategia\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
    document.getElementById('modal-estrategia')._checklist = checklistAtual.map(function(i){ return {texto:i.texto,feito:i.feito}; });
}
// ── Simulador de Vendas do Projeto ──
function abrirSimuladorVendasProjeto(projetoId) {
    var projetos = _ler('projetos') || [];
    var lojas    = _ler('lojas')    || [];
    var produtos = _ler('produtos') || [];
    var sims     = _ler('proj-simulacoes') || [];
    var p        = projetos.find(function(x){ return x.id===projetoId; });
    if (!p) return;

    var m = document.getElementById('modal-sim-vendas');
    if (m) m.remove();
    m = document.createElement('div');
    m.id = 'modal-sim-vendas';
    m._projetoId = projetoId;
    m.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,0.8);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;';

    var lojaObj     = lojas.find(function(l){ return String(l.id)===String(p.lojaId); });
    var prodsDaLoja = produtos.filter(function(pr){ return !p.lojaId || String(pr.loja||pr.lojaId)===String(p.lojaId); });
    var htmlProds   = '<option value="">-- sem produto --</option>' + prodsDaLoja.map(function(pr){
        return '<option value="' + pr.id + '" data-custo="' + (pr.precoCusto||0) + '" data-venda="' + (pr.precoVenda||0) + '">' + pr.nome + '</option>';
    }).join('');

    // Simulações salvas deste projeto
    var simsProj = sims.filter(function(s){ return s.projetoId===projetoId; });

    m.innerHTML = '<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:20px;width:100%;max-width:620px;margin:auto;">' +

        // Header
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">' +
            '<div>' +
                '<div style="font-size:15px;font-weight:800;color:var(--green);">📈 Simulador de Vendas</div>' +
                '<div style="font-size:11px;color:var(--text-dim);">' + p.nome + (lojaObj?' · '+lojaObj.nome:'') + '</div>' +
            '</div>' +
            '<button onclick="document.getElementById(\x27modal-sim-vendas\x27).remove()" style="background:none;border:none;color:var(--text-dim);font-size:22px;cursor:pointer;line-height:1;">✕</button>' +
        '</div>' +

        // Form: nome da simulação + produto
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">' +
            '<div class="form-group"><label style="font-size:11px;">Nome desta simulação *</label>' +
            '<input type="text" id="sv-nome" placeholder="Ex: Cenário conservador" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-size:12px;"></div>' +
            '<div class="form-group"><label style="font-size:11px;">Produto (opcional)</label>' +
            '<select id="sv-produto" onchange="svCarregarProduto()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-size:12px;">' + htmlProds + '</select></div>' +
        '</div>' +

        // Inputs principais
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:8px;">' +
            '<div class="form-group"><label style="font-size:11px;">Custo (R$) *</label>' +
            '<input type="number" id="sv-custo" placeholder="0" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;"></div>' +
            '<div class="form-group"><label style="font-size:11px;">Concorrente min (R$)</label>' +
            '<input type="number" id="sv-concorrente" placeholder="0" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;"></div>' +
            '<div class="form-group"><label style="font-size:11px;">Margem desejada (%)</label>' +
            '<input type="number" id="sv-margem" value="20" min="1" max="500" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +
        '<div style="background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:10px;margin-bottom:8px;display:flex;align-items:center;gap:10px;">' +
            '<div style="flex:1;">' +
                '<label style="font-size:11px;color:var(--green);font-weight:700;display:block;margin-bottom:4px;">💵 Preço de venda personalizado (R$)</label>' +
                '<input type="number" id="sv-preco-custom" placeholder="Deixe vazio para usar o preço sugerido pela margem" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid rgba(16,185,129,0.4);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-size:13px;font-weight:700;">' +
            '</div>' +
            '<div style="font-size:10px;color:var(--text-dim);text-align:center;flex-shrink:0;max-width:100px;">Se preenchido, ignora a margem e usa este preço</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:12px;">' +
            '<div class="form-group"><label style="font-size:11px;">Lucro desejado (R$) *</label>' +
            '<input type="number" id="sv-lucro-desejado" placeholder="5000" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-weight:700;"></div>' +
            '<div class="form-group"><label style="font-size:11px;">Dias p/ girar estoque</label>' +
            '<input type="number" id="sv-giro-dias" placeholder="30" min="1" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;" title="Em quantos dias vc espera vender TODO o estoque (todas as unidades)"></div>' +
            '<div class="form-group"><label style="font-size:11px;">Meu % do lucro</label>' +
            '<input type="number" id="sv-meu-pct" value="100" min="1" max="100" oninput="svCalcular()" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;"></div>' +
        '</div>' +

        // Notas
        '<div class="form-group" style="margin-bottom:12px;"><label style="font-size:11px;">📝 Notas (opcional)</label>' +
            '<textarea id="sv-notas" placeholder="Anote ideias, riscos, fornecedor, observações..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-size:12px;min-height:50px;resize:vertical;"></textarea>' +
        '</div>' +

        // Resultado em tempo real
        '<div id="sv-resultado" style="display:none;"></div>' +

        // Botão salvar
        '<div style="display:flex;gap:8px;margin-top:14px;">' +
            '<button onclick="svSalvar()" class="btn-primary" style="flex:1;padding:10px;font-size:12px;">💾 Salvar esta simulação</button>' +
        '</div>' +

        // Simulações salvas
        '<div id="sv-lista-salvas" style="margin-top:18px;">' + svRenderListaSalvas(simsProj) + '</div>' +
    '</div>';

    document.body.appendChild(m);
}
function svRenderListaSalvas(sims) {
    if (!sims.length) return '<div style="text-align:center;color:var(--text-dim);font-size:11px;padding:12px 0;">Nenhuma simulação salva ainda — preencha e clique em Salvar.</div>';
    // Somar lucro mensal de todas as simulações
    var lucroMesSomado    = sims.reduce(function(s, x){ return s + (x.lucroNoMes || 0); }, 0);
    var capitalTotalSomado= sims.reduce(function(s, x){ return s + (x.capitalNecessario || 0); }, 0);
    var capitalGiroSomado = sims.reduce(function(s, x){ return s + (x.capitalPorGiro || 0); }, 0);
    return '<div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;font-weight:700;margin-bottom:8px;">📋 Simulações salvas (' + sims.length + ')</div>' +
    // Somatório no topo
    '<div style="background:linear-gradient(135deg, rgba(16,185,129,0.10), rgba(59,130,246,0.06));border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:12px;margin-bottom:10px;">' +
        '<div style="font-size:10px;color:var(--text-dim);font-weight:700;text-transform:uppercase;margin-bottom:8px;">💰 Somatório das estratégias</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">' +
            svKpi('Lucro/mês', 'R$ ' + lucroMesSomado.toFixed(0), 'var(--green)') +
            svKpi('Capital total', 'R$ ' + capitalTotalSomado.toFixed(0), '#ffc107') +
            (capitalGiroSomado > 0 ? svKpi('Capital/giro', 'R$ ' + capitalGiroSomado.toFixed(0), 'var(--blue)') : svKpi('Estratégias', sims.length + 'x', 'var(--text-main)')) +
        '</div>' +
    '</div>' +
    sims.map(function(s) {
        return '<div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">' +
                '<div>' +
                    '<div style="font-size:13px;font-weight:700;color:var(--text-main);">' + s.nome + '</div>' +
                    '<div style="font-size:10px;color:var(--text-dim);">' + (s.criadoEm?new Date(s.criadoEm).toLocaleDateString('pt-BR'):'') + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                    '<button onclick="svCarregarSimulacao(' + s.id + ')" style="font-size:10px;padding:3px 9px;border-radius:5px;background:rgba(59,130,246,0.1);border:1px solid rgba(59,130,246,0.3);color:var(--blue);cursor:pointer;font-family:inherit;font-weight:700;">✏️ Editar</button>' +
                    '<button onclick="svDeletar(' + s.id + ')" style="font-size:10px;padding:3px 8px;border-radius:5px;background:rgba(244,63,94,0.08);border:1px solid rgba(244,63,94,0.2);color:var(--red);cursor:pointer;font-family:inherit;">🗑️</button>' +
                '</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;">' +
                svKpi('💵 Preço', 'R$ ' + (s.precoSugerido||0).toFixed(0), 'var(--green)') +
                svKpi('📈 Lucro/un', 'R$ ' + (s.meuLucroUnit||0).toFixed(0), 'var(--blue)') +
                svKpi('🎯 Unidades', (s.qtdNecessaria||0) + ' un', 'var(--purple-light)') +
                svKpi('💼 Capital total', 'R$ ' + (s.capitalNecessario||0).toFixed(0), '#ffc107') +
                (s.girosNoMes ? svKpi('🔄 Giros/mês', s.girosNoMes + 'x', 'var(--text-main)') : '') +
                (s.capitalPorGiro ? svKpi('💰 Capital/giro', 'R$ ' + s.capitalPorGiro.toFixed(0), 'var(--blue)') : '') +
                (s.lucroNoMes ? svKpi('📈 Lucro/mês', 'R$ ' + s.lucroNoMes.toFixed(0), 'var(--green)') : '') +
            '</div>' +
            (s.notas ? '<div style="font-size:11px;color:var(--text-main);margin-top:8px;padding:8px;background:rgba(168,85,247,0.05);border:1px solid rgba(168,85,247,0.15);border-radius:6px;border-left:2px solid var(--purple-light);">📝 ' + s.notas.replace(/\n/g,'<br>') + '</div>' : '') +
            (s.avisoConc ? '<div style="font-size:10px;color:#ffc107;margin-top:6px;">⚠️ ' + s.avisoConc + '</div>' : '') +
        '</div>';
    }).join('');
}
function svKpi(label, valor, cor) {
    return '<div style="text-align:center;background:var(--bg-surface);border-radius:7px;padding:7px 5px;">' +
        '<div style="font-size:9px;color:var(--text-dim);margin-bottom:2px;">' + label + '</div>' +
        '<div style="font-size:13px;font-weight:800;color:' + cor + ';">' + valor + '</div>' +
    '</div>';
}
function svCarregarProduto() {
    var sel = document.getElementById('sv-produto');
    if (!sel || !sel.value) return;
    var opt  = sel.options[sel.selectedIndex];
    var custo= parseFloat(opt.dataset.custo)||0;
    var venda= parseFloat(opt.dataset.venda)||0;
    var ic   = document.getElementById('sv-custo');
    if (ic) ic.value = custo;
    if (custo > 0 && venda > 0) {
        var marg = ((venda-custo)/custo*100).toFixed(0);
        var im   = document.getElementById('sv-margem');
        if (im) im.value = marg;
    }
    svCalcular();
}
function svCalcular() {
    var lucroDesejado = parseFloat(document.getElementById('sv-lucro-desejado')?.value)||0;
    var custo         = parseFloat(document.getElementById('sv-custo')?.value)||0;
    var concorrente   = parseFloat(document.getElementById('sv-concorrente')?.value)||0;
    var margemPct     = parseFloat(document.getElementById('sv-margem')?.value)||20;
    var giroDias      = parseFloat(document.getElementById('sv-giro-dias')?.value)||0;
    var meuPct        = parseFloat(document.getElementById('sv-meu-pct')?.value)||100;
    var el = document.getElementById('sv-resultado');
    if (!el) return;
    if (!lucroDesejado || !custo) { el.style.display='none'; return; }

    var precoCustom    = parseFloat(document.getElementById('sv-preco-custom')?.value)||0;
    var precoMargem   = custo*(1+margemPct/100);
    var precoSugerido = precoCustom > 0 ? precoCustom : precoMargem;
    var avisoConc='', avisoTxt='';
    if (precoCustom > 0) {
        var margemReal = custo > 0 ? ((precoCustom-custo)/custo*100).toFixed(1) : 0;
        avisoConc = '<div style="font-size:11px;color:var(--green);background:rgba(16,185,129,0.06);border:1px solid rgba(16,185,129,0.2);border-radius:8px;padding:8px;margin-bottom:10px;">💵 Usando preço personalizado R$ ' + precoCustom.toFixed(0) + ' · margem real: ' + margemReal + '%' + (concorrente>0?' · ' + (precoCustom<concorrente?'✅ abaixo':'⚠️ acima') + ' do concorrente (R$ ' + concorrente.toFixed(0) + ')':'') + '</div>';
    } else if (concorrente>0 && precoMargem>concorrente) {
        precoSugerido = concorrente - 0.01;
        avisoTxt = 'Margem ' + margemPct + '% daria R$ ' + precoMargem.toFixed(0) + ', acima do concorrente (R$ ' + concorrente.toFixed(0) + '). Preço ajustado para R$ ' + precoSugerido.toFixed(2) + '.';
        avisoConc = '<div style="font-size:11px;color:#ffc107;background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:8px;padding:8px;margin-bottom:10px;">⚠️ ' + avisoTxt + '</div>';
    } else if (concorrente>0) {
        avisoConc = '<div style="font-size:11px;color:var(--green);margin-bottom:8px;">✅ Competitivo: R$ ' + (concorrente-precoMargem).toFixed(0) + ' abaixo do concorrente.</div>';
    }

    var lucroUnit    = precoSugerido-custo;
    var meuLucroUnit = lucroUnit*(meuPct/100);
    var meuProLabUnit= meuLucroUnit*0.30;
    if (meuLucroUnit<=0) { el.style.display='none'; return; }

    var qtdNecessaria    = Math.ceil(lucroDesejado/meuLucroUnit);
    var capitalNecessario= custo*qtdNecessaria;
    var proLabTotal      = meuProLabUnit*qtdNecessaria;

    // Análise de giro e capital necessário por giro
    // giroDias agora representa "Dias pra girar TODO o estoque" (todas as qtdNecessaria un.)
    var girosNoMes=null, unidadesPorGiro=null, capitalPorGiro=null, lucroNoMes=null;
    if (giroDias>0) {
        girosNoMes       = Math.floor(30/giroDias);
        unidadesPorGiro  = qtdNecessaria;       // gira o estoque inteiro a cada giro
        capitalPorGiro   = custo*unidadesPorGiro;
        lucroNoMes       = meuLucroUnit * unidadesPorGiro * girosNoMes;
    }

    // Guardar dados calculados no modal para salvar
    var modal = document.getElementById('modal-sim-vendas');
    if (modal) modal._dadosCalc = { precoSugerido, precoCustom, meuLucroUnit, meuProLabUnit, qtdNecessaria, capitalNecessario, proLabTotal, girosNoMes, unidadesPorGiro, capitalPorGiro, lucroNoMes, avisoTxt, lucroUnit, custo, concorrente, margemPct, giroDias, meuPct, lucroDesejado };

    el.style.display='block';
    el.innerHTML = '<div style="height:1px;background:var(--border);margin-bottom:12px;"></div>' +
        avisoConc +
        '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:10px;">' +
            svKpi('💵 Preço sugerido', 'R$ '+precoSugerido.toFixed(0), 'var(--green)') +
            svKpi('📈 Meu lucro/un', 'R$ '+meuLucroUnit.toFixed(0), 'var(--blue)') +
            svKpi('💰 Pró-labore/un', 'R$ '+meuProLabUnit.toFixed(0), '#ffc107') +
        '</div>' +
        '<div style="background:linear-gradient(135deg,rgba(124,58,237,0.1),rgba(124,58,237,0.03));border:1px solid rgba(124,58,237,0.2);border-radius:10px;padding:14px;margin-bottom:10px;">' +
            '<div style="font-size:10px;color:var(--purple-light);font-weight:700;text-transform:uppercase;margin-bottom:10px;">🎯 Para lucrar R$ '+lucroDesejado.toFixed(0)+'</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
                '<div style="text-align:center;"><div style="font-size:9px;color:var(--text-dim);">Unidades a vender</div><div style="font-size:30px;font-weight:900;color:var(--purple-light);">'+qtdNecessaria+'</div><div style="font-size:10px;color:var(--text-dim);">unidades</div></div>' +
                '<div style="text-align:center;"><div style="font-size:9px;color:var(--text-dim);">Capital p/ estoque total</div><div style="font-size:22px;font-weight:900;color:#ffc107;">R$ '+capitalNecessario.toFixed(0)+'</div><div style="font-size:10px;color:var(--text-dim);">pra comprar tudo de uma vez</div></div>' +
            '</div>' +
        '</div>' +
        (giroDias>0 ?
        '<div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:10px;padding:12px;margin-bottom:10px;">' +
            '<div style="font-size:10px;color:var(--text-dim);font-weight:700;text-transform:uppercase;margin-bottom:8px;">🔄 Estratégia de Giro ('+giroDias+'d para girar o estoque)</div>' +
            '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">' +
                svKpi('Giros/mês', girosNoMes+'x', 'var(--text-main)') +
                svKpi('Un./giro', unidadesPorGiro+' un', 'var(--blue)') +
                svKpi('Capital/giro', 'R$ '+capitalPorGiro.toFixed(0), '#ffc107') +
                svKpi('Lucro/mês real', 'R$ '+lucroNoMes.toFixed(0), 'var(--green)') +
            '</div>' +
            '<div style="font-size:10px;color:var(--text-dim);margin-top:8px;padding:6px;background:var(--bg-surface);border-radius:6px;">Girando <strong style="color:var(--blue)">'+unidadesPorGiro+' un</strong> (R$ <strong style="color:#ffc107">'+capitalPorGiro.toFixed(0)+'</strong>) a cada '+giroDias+'d, você faz <strong style="color:var(--blue)">'+girosNoMes+'</strong> giro(s)/mês e gera <strong style="color:var(--green)">R$ '+lucroNoMes.toFixed(0)+'</strong> de lucro mensal.</div>' +
        '</div>' : '') +
        '<div style="display:flex;justify-content:space-between;align-items:center;background:rgba(255,193,7,0.06);border:1px solid rgba(255,193,7,0.15);border-radius:8px;padding:10px;">' +
            '<div style="font-size:12px;color:#ffc107;font-weight:700;">💰 Pró-labore total</div>' +
            '<div style="font-size:18px;font-weight:900;color:#ffc107;">R$ '+proLabTotal.toFixed(0)+'</div>' +
        '</div>';
}
async function svSalvar() {
    var modal = document.getElementById('modal-sim-vendas');
    if (!modal || !modal._dadosCalc) { alert('Calcule primeiro preenchendo custo e lucro desejado'); return; }
    var nome = document.getElementById('sv-nome')?.value.trim();
    if (!nome) { alert('Dê um nome para identificar esta simulação'); document.getElementById('sv-nome')?.focus(); return; }
    var d    = modal._dadosCalc;
    var notas = document.getElementById('sv-notas')?.value.trim() || '';
    var sims = _ler('proj-simulacoes') || [];
    sims.push({
        id:              Date.now()+Math.floor(Math.random()*1000),
        projetoId:       modal._projetoId,
        nome,
        notas,
        custo:           d.custo,
        precoCustom:     d.precoCustom,
        concorrente:     d.concorrente,
        margemPct:       d.margemPct,
        giroDias:        d.giroDias,
        meuPct:          d.meuPct,
        lucroDesejado:   d.lucroDesejado,
        precoSugerido:   d.precoSugerido,
        meuLucroUnit:    d.meuLucroUnit,
        meuProLabUnit:   d.meuProLabUnit,
        qtdNecessaria:   d.qtdNecessaria,
        capitalNecessario:d.capitalNecessario,
        proLabTotal:     d.proLabTotal,
        girosNoMes:      d.girosNoMes,
        unidadesPorGiro: d.unidadesPorGiro,
        capitalPorGiro:  d.capitalPorGiro,
        lucroNoMes:      d.lucroNoMes,
        avisoConc:       d.avisoTxt,
        criadoEm:        new Date().toISOString()
    });
    await _salvar('proj-simulacoes', sims);
    // Limpar nome e notas, recarregar lista
    var inp = document.getElementById('sv-nome'); if (inp) inp.value='';
    var notasEl = document.getElementById('sv-notas'); if (notasEl) notasEl.value='';
    var lista = document.getElementById('sv-lista-salvas');
    if (lista) lista.innerHTML = svRenderListaSalvas(sims.filter(function(s){ return s.projetoId===modal._projetoId; }));
    alert('Simulação "' + nome + '" salva!');
}
function svCarregarSimulacao(simId) {
    var sims = _ler('proj-simulacoes') || [];
    var s    = sims.find(function(x){ return x.id===simId; });
    if (!s) return;
    var set  = function(id, val){ var el=document.getElementById(id); if(el) el.value=val||''; };
    set('sv-nome',           s.nome);
    set('sv-custo',          s.custo);
    set('sv-concorrente',    s.concorrente);
    set('sv-margem',         s.margemPct);
    set('sv-lucro-desejado', s.lucroDesejado);
    set('sv-giro-dias',      s.giroDias);
    set('sv-meu-pct',        s.meuPct||100);
    set('sv-preco-custom',   s.precoCustom||'');
    set('sv-notas',          s.notas||'');
    svCalcular();
    window.scrollTo(0,0);
    document.getElementById('modal-sim-vendas')?.scrollTo(0,0);
}
async function svDeletar(simId) {
    if (!confirm('Excluir esta simulação?')) return;
    var modal = document.getElementById('modal-sim-vendas');
    var sims  = (_ler('proj-simulacoes')||[]).filter(function(s){ return s.id!==simId; });
    await _salvar('proj-simulacoes', sims);
    var lista = document.getElementById('sv-lista-salvas');
    if (lista && modal) lista.innerHTML = svRenderListaSalvas(sims.filter(function(s){ return s.projetoId===modal._projetoId; }));
}
function estAtualizarCapital() {
    var nec   = parseFloat(document.getElementById('est-capital-necessario')?.value) || 0;
    var disp  = parseFloat(document.getElementById('est-capital-disponivel')?.value) || 0;
    var elRes = document.getElementById('est-capital-resultado');
    if (!elRes) return;
    if (!nec && !disp) { elRes.style.display='none'; return; }
    elRes.style.display = 'grid';
    var delta  = disp - nec;
    var sobra  = delta >= 0;
    document.getElementById('est-cap-nec-val').textContent  = 'R$ ' + nec.toFixed(0);
    document.getElementById('est-cap-disp-val').textContent = 'R$ ' + disp.toFixed(0);
    document.getElementById('est-cap-delta-label').textContent = sobra ? 'Sobra' : 'Falta';
    var elDelta = document.getElementById('est-cap-delta-val');
    elDelta.textContent  = 'R$ ' + Math.abs(delta).toFixed(0);
    elDelta.style.color  = sobra ? 'var(--green)' : 'var(--red)';
}
function _getEstChecklist() { var m=document.getElementById('modal-estrategia'); return m?m._checklist:[]; }
function _renderEstChecklist() {
    var lista = document.getElementById('est-checklist-lista');
    if (!lista) return;
    var items = _getEstChecklist();
    lista.innerHTML = items.map(function(item, i) {
        return '<div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">' +
            '<input type="checkbox" ' + (item.feito?'checked':'') + ' onchange="estCheckToggle(' + i + ')" style="accent-color:var(--purple);width:16px;height:16px;cursor:pointer;">' +
            '<input type="text" value="' + item.texto.replace(/"/g,'&quot;') + '" oninput="estCheckTexto(this,' + i + ')" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:5px 8px;border-radius:6px;font-family:inherit;font-size:12px;">' +
            '<button onclick="estCheckRemover(' + i + ')" style="background:none;border:none;color:var(--red);cursor:pointer;font-size:14px;padding:2px 4px;">&#x2715;</button>' +
        '</div>';
    }).join('');
}
function estCheckAdicionar() {
    var inp = document.getElementById('est-check-novo');
    if (!inp || !inp.value.trim()) return;
    var cl = _getEstChecklist();
    cl.push({ texto: inp.value.trim(), feito: false });
    document.getElementById('modal-estrategia')._checklist = cl;
    inp.value = '';
    _renderEstChecklist();
}
function estCheckToggle(i) {
    var cl = _getEstChecklist();
    if (cl[i]) cl[i].feito = !cl[i].feito;
    document.getElementById('modal-estrategia')._checklist = cl;
    _renderEstChecklist();
}
function estCheckTexto(input, i) {
    var cl = _getEstChecklist(); if (cl[i]) cl[i].texto = input.value;
    document.getElementById('modal-estrategia')._checklist = cl;
}
function estCheckRemover(i) {
    var cl = _getEstChecklist(); cl.splice(i,1);
    document.getElementById('modal-estrategia')._checklist = cl;
    _renderEstChecklist();
}
async function salvarEstrategia(projetoId, editId) {
    var titulo    = document.getElementById('est-titulo')?.value.trim();
    var descricao = document.getElementById('est-desc')?.value.trim() || '';
    var hipotese  = document.getElementById('est-hipotese')?.value.trim() || '';
    var prioridade= document.getElementById('est-prior')?.value || 'media';
    var prazo     = document.getElementById('est-prazo')?.value || null;
    var resultado          = document.getElementById('est-resultado')?.value?.trim() || '';
    var checklist          = _getEstChecklist();
    var meta               = document.getElementById('est-meta')?.value.trim() || '';
    var capitalNecessario  = parseFloat(document.getElementById('est-capital-necessario')?.value) || 0;
    var capitalDisponivel  = parseFloat(document.getElementById('est-capital-disponivel')?.value) || 0;
    if (!titulo) { alert('Informe o titulo da estrategia'); return; }

    var ests  = _ler('proj-estrategias') || [];
    var agora = new Date().toISOString();
    if (editId) {
        var idx = ests.findIndex(function(e){ return e.id===editId; });
        if (idx>=0) Object.assign(ests[idx], { titulo, descricao, hipotese, prioridade, prazo, resultado, checklist, meta, capitalNecessario, capitalDisponivel, atualizadoEm: agora });
    } else {
        ests.push({ id: Date.now()+Math.floor(Math.random()*1000), projetoId, titulo, descricao, hipotese, prioridade, prazo, resultado, checklist, meta, capitalNecessario, capitalDisponivel, status:'pendente', log:[], criadoEm: agora });
    }
    await _salvar('proj-estrategias', ests);
    document.getElementById('modal-estrategia')?.remove();
    renderProjetos();
}
async function alterarStatusEstrategia(estId, novoStatus, projetoId) {
    var ests  = _ler('proj-estrategias') || [];
    var idx   = ests.findIndex(function(e){ return e.id===estId; });
    if (idx<0) return;
    var old   = ests[idx].status;
    ests[idx].status = novoStatus;
    if (!ests[idx].log) ests[idx].log = [];
    var statusLabel = (_EST_STATUS[novoStatus]||{}).label || novoStatus;
    ests[idx].log.push(new Date().toLocaleDateString('pt-BR') + ': ' + statusLabel);
    await _salvar('proj-estrategias', ests);
    // Se concluída ou descartada, abrir form para registrar resultado
    if ((novoStatus==='concluida'||novoStatus==='descartada') && !ests[idx].resultado) {
        abrirFormEstrategia(projetoId, estId);
    } else {
        renderProjetos();
    }
}
async function deletarEstrategia(estId, projetoId) {
    if (!confirm('Excluir esta estratégia?')) return;
    await _salvar('proj-estrategias', (_ler('proj-estrategias')||[]).filter(function(e){ return e.id!==estId; }));
    renderProjetos();
}
