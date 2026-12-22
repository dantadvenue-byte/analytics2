// Fases da validação

// ===== PIPELINE DE FASES =====
const FASES_CONFIG = [
    {
        num: 1, nome: 'Anúncio', emoji: '📢', dias: '1-3',
        objetivo: 'Validar se o produto tem apelo e se as pessoas clicam',
        criterios: { ctr: 2, cpl: 5 },
        instrucao: 'Teste 2-3 criativos diferentes com o mesmo público. Meça CTR e CPL.',
        o_que_testar: 'Tipo de criativo (vídeo, imagem, carrossel) e ângulo (preço, dor, curiosidade)',
        cor: 'var(--blue)',
        gastoEstimado: (orc) => orc * 3
    },
    {
        num: 2, nome: 'Playbook', emoji: '💬', dias: '4-7',
        objetivo: 'Validar se os leads têm intenção real de compra',
        criterios: { conv: 5 },
        instrucao: 'Teste 2 abordagens diferentes no WhatsApp com os leads chegando.',
        o_que_testar: 'Script de saudação, ângulo de apresentação, oferta',
        cor: '#ffc107',
        gastoEstimado: (orc) => orc * 4
    },
    {
        num: 3, nome: 'Preço', emoji: '💰', dias: '8-14',
        objetivo: 'Descobrir o preço que maximiza lucro total',
        criterios: { margem: 20 },
        instrucao: 'Teste 2 preços diferentes com a mesma combinação aprovada nas fases 1 e 2.',
        o_que_testar: 'Preço unitário, condições de pagamento, desconto vs sem desconto',
        cor: 'var(--green)',
        gastoEstimado: (orc) => orc * 7
    },
    {
        num: 4, nome: 'Escala', emoji: '🚀', dias: '15-21',
        objetivo: 'Confirmar que os KPIs se mantêm com maior orçamento',
        criterios: { roi: 30 },
        instrucao: 'Use a combinação vencedora e dobre o orçamento gradualmente.',
        o_que_testar: 'Estabilidade dos KPIs com 2x, 3x o orçamento inicial',
        cor: '#ffc107',
        gastoEstimado: (orc) => orc * 7 * 2
    }
];
async function salvarValidacaoFases(id, fases) {
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === id);
    if (idx !== -1) { validacoes[idx].fases = fases; await _salvar('validacoes', validacoes); }
}
function renderFasesHTML(val) {
    const fases = val.fases || { atual: 1,
        fase1:{status:'em_andamento',metricas:[],vencedor:null,diario:[],aprovada:false},
        fase2:{status:'bloqueada',metricas:[],vencedor:null,diario:[],aprovada:false},
        fase3:{status:'bloqueada',metricas:[],vencedor:null,diario:[],aprovada:false},
        fase4:{status:'bloqueada',metricas:[],vencedor:null,diario:[],aprovada:false},
    };
    const orcDiario = val.orcamentoDiario || 20;
    const custoTotal = val.custoTotal || 0;

    const statusCor = { em_andamento:'var(--blue)', aprovada:'var(--green)', bloqueada:'var(--text-dim)', falhou:'var(--red)' };
    const statusLabel = { em_andamento:'🔵 Em andamento', aprovada:'✅ Aprovada', bloqueada:'🔒 Bloqueada', falhou:'🔴 Falhou' };

    let html = `
            <!-- PROGRESS BAR GERAL -->
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">🧪 Pipeline de Validação — Linha de Teste</div>
                <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin-bottom:16px;position:relative;">
                    <!-- Linha conectora -->
                    <div style="position:absolute;top:20px;left:12.5%;right:12.5%;height:2px;background:var(--border);z-index:0;"></div>
                    ${FASES_CONFIG.map(f => {
                const fase = fases[`fase${f.num}`];
                const cor = fase?.aprovada ? 'var(--green)' : fase?.status === 'em_andamento' ? f.cor : 'var(--border)';
                const bg  = fase?.aprovada ? 'var(--green-bg)' : fase?.status === 'em_andamento' ? f.cor+'20' : 'var(--bg-hover)';
                const progresso = calcularProgressoFase(fase, f);
                return `
                        <div style="text-align:center;position:relative;z-index:1;">
                            <div style="width:40px;height:40px;border-radius:50%;background:${bg};border:2px solid ${cor};display:flex;align-items:center;justify-content:center;margin:0 auto;font-size:18px;" title="${f.nome}">
                                ${fase?.aprovada ? '✅' : fase?.status==='em_andamento' ? f.emoji : fase?.status==='falhou'?'❌':'🔒'}
                            </div>
                            <div style="font-size:12px;font-weight:600;color:${cor};margin-top:6px;">Fase ${f.num}</div>
                            <div style="font-size:11px;color:var(--text-muted);">${f.nome}</div>
                            <div style="font-size:10px;color:var(--text-dim);">Dias ${f.dias}</div>
                            ${fase?.status==='em_andamento'?`
                            <div style="background:var(--bg-hover);border-radius:3px;height:4px;margin-top:4px;width:80%;margin-left:10%;">
                                <div style="width:${progresso}%;background:${f.cor};height:100%;border-radius:3px;transition:width 0.5s;"></div>
                            </div>
                            <div style="font-size:9px;color:${f.cor};margin-top:2px;">${progresso.toFixed(0)}%</div>`:''}
                        </div>`;
            }).join('')}
                </div>

                <!-- Estimativa de investimento total -->
                <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;margin-bottom:16px;">
                    <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">💰 Estimativa de Investimento por Fase</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        ${FASES_CONFIG.map(f => `
                        <div style="background:var(--bg-hover);border:1px solid var(--border);border-radius:6px;padding:6px 10px;text-align:center;flex:1;min-width:100px;">
                            <div style="font-size:10px;color:var(--text-muted);">${f.emoji} Fase ${f.num}</div>
                            <div style="font-size:14px;font-weight:700;color:${f.cor};font-family:JetBrains Mono,monospace;">R$ ${f.gastoEstimado(orcDiario).toFixed(0)}</div>
                            <div style="font-size:9px;color:var(--text-dim);">${f.dias} dias</div>
                        </div>`).join('')}
                        <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.2);border-radius:6px;padding:6px 10px;text-align:center;flex:1;min-width:100px;">
                            <div style="font-size:10px;color:var(--green);">Total</div>
                            <div style="font-size:14px;font-weight:700;color:var(--green);font-family:JetBrains Mono,monospace;">R$ ${FASES_CONFIG.reduce((s,f)=>s+f.gastoEstimado(orcDiario),0).toFixed(0)}</div>
                            <div style="font-size:9px;color:var(--text-dim);">21 dias</div>
                        </div>
                    </div>
                </div>

                <!-- Cards de cada fase -->
                ${FASES_CONFIG.map(f => {
            const fase = fases[`fase${f.num}`];
            const bloqueada = fase?.status === 'bloqueada';
            const aprovada  = fase?.aprovada;
            const emAndamento = fase?.status === 'em_andamento';
            const cor = aprovada ? 'var(--green)' : emAndamento ? f.cor : bloqueada ? 'var(--text-dim)' : 'var(--red)';

            return `
                    <div style="background:var(--bg-surface);border:1px solid ${cor}${bloqueada?'':'40'};border-left:4px solid ${cor};border-radius:8px;padding:16px;margin-bottom:12px;${bloqueada?'opacity:0.5;':''}" id="fase-card-${f.num}-${val.id}">
                        <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:10px;">
                            <div>
                                <div style="font-size:15px;font-weight:700;color:${cor};">${f.emoji} Fase ${f.num} — ${f.nome} <span style="font-size:11px;font-weight:400;color:var(--text-dim);">(dias ${f.dias})</span></div>
                                <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${f.objetivo}</div>
                            </div>
                            <div style="font-size:11px;font-weight:600;color:${cor};background:${cor}15;padding:3px 10px;border-radius:10px;white-space:nowrap;">${statusLabel[fase?.status||'bloqueada']}</div>
                        </div>

                        ${!bloqueada ? `
                        <!-- Instrução -->
                        <div style="background:var(--bg-hover);border-radius:6px;padding:10px;margin-bottom:12px;font-size:12px;">
                            <div style="color:var(--text-muted);margin-bottom:4px;font-size:10px;text-transform:uppercase;letter-spacing:0.5px;">📋 O que fazer</div>
                            <div style="color:var(--text-main);">${f.instrucao}</div>
                            <div style="color:var(--text-muted);margin-top:4px;font-size:11px;">🎯 O que testar: ${f.o_que_testar}</div>
                        </div>

                        <!-- Métricas da fase -->
                        <div style="margin-bottom:12px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">📊 Métricas desta fase</div>
                            <div id="fase-metricas-${f.num}-${val.id}">
                                ${renderMetricasFase(fase, f, val)}
                            </div>
                            <!-- Formulário para adicionar métrica -->
                            ${!aprovada ? `
                            <div style="background:var(--bg-hover);border:1px dashed var(--border);border-radius:8px;padding:12px;margin-top:8px;">
                                <div style="font-size:11px;color:var(--text-muted);margin-bottom:8px;">➕ Adicionar resultado de teste</div>
                                <div style="display:grid;grid-template-columns:1fr 80px 80px 80px 1fr auto;gap:8px;align-items:end;">
                                    <div class="form-group" style="margin:0;"><label style="font-size:10px;">Nome do teste</label>
                                        <input type="text" id="fm-nome-${f.num}-${val.id}" placeholder="${f.num===1?'Ex: Vídeo ângulo dor':f.num===2?'Ex: Playbook direto':f.num===3?'Ex: R$497':'Ex: 2x orçamento'}" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;width:100%;">
                                    </div>
                                    <div class="form-group" style="margin:0;"><label style="font-size:10px;">CPL (R$)</label>
                                        <input type="number" id="fm-cpl-${f.num}-${val.id}" placeholder="0" step="0.01" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;width:100%;">
                                    </div>
                                    <div class="form-group" style="margin:0;"><label style="font-size:10px;">CTR (%)</label>
                                        <input type="number" id="fm-ctr-${f.num}-${val.id}" placeholder="0" step="0.1" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;width:100%;">
                                    </div>
                                    <div class="form-group" style="margin:0;"><label style="font-size:10px;">Conv. (%)</label>
                                        <input type="number" id="fm-conv-${f.num}-${val.id}" placeholder="0" step="0.1" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;width:100%;">
                                    </div>
                                    <div class="form-group" style="margin:0;"><label style="font-size:10px;">Observação</label>
                                        <input type="text" id="fm-obs-${f.num}-${val.id}" placeholder="O que percebeu?" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;width:100%;">
                                    </div>
                                    <button onclick="adicionarMetricaFase(${val.id},${f.num})" class="btn-success" style="padding:7px 12px;font-size:12px;margin-top:15px;">✓</button>
                                </div>
                            </div>` : ''}
                        </div>

                        <!-- Vencedor da fase -->
                        <div style="margin-bottom:12px;">
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">🏆 ${aprovada?'Vencedor desta fase':'Definir vencedor'}</div>
                            ${aprovada && fase?.vencedor
                        ? `<div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.3);border-radius:8px;padding:10px;font-size:13px;color:var(--green);font-weight:600;">🏆 ${fase.vencedor}</div>`
                        : !aprovada ? `
                                <div style="display:flex;gap:8px;">
                                    <input type="text" id="fm-venc-${f.num}-${val.id}" placeholder="Ex: Vídeo ângulo dor — CPL R$1,80" style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:8px;border-radius:8px;font-family:inherit;font-size:13px;">
                                    <button onclick="aprovarFase(${val.id},${f.num})" class="btn-success" style="padding:8px 14px;font-size:12px;white-space:nowrap;">✅ Aprovar Fase</button>
                                    <button onclick="reprovarFase(${val.id},${f.num})" class="btn-danger" style="padding:8px 14px;font-size:12px;">❌ Falhou</button>
                                </div>` : ''}
                        </div>

                        <!-- Diário da fase -->
                        <div>
                            <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">📓 Diário da Fase</div>
                            <div style="display:flex;gap:8px;margin-bottom:6px;">
                                <input type="text" id="fm-diario-${f.num}-${val.id}" placeholder="Registre o que aconteceu hoje..." style="flex:1;background:var(--bg-hover);border:1px solid var(--border);color:var(--text-main);padding:7px;border-radius:6px;font-family:inherit;font-size:12px;">
                                <button onclick="adicionarDiarioFase(${val.id},${f.num})" class="btn-secondary" style="padding:7px 12px;font-size:11px;">+ Anotar</button>
                            </div>
                            <div style="max-height:100px;overflow-y:auto;">
                                ${(fase?.diario||[]).slice().reverse().map(d=>`
                                <div style="font-size:11px;padding:5px 0;border-bottom:1px solid var(--border);color:var(--text-muted);">
                                    <span style="font-family:JetBrains Mono,monospace;color:var(--text-dim);">${d.data}</span>
                                    <span style="color:var(--text-main);margin-left:6px;">${d.texto}</span>
                                </div>`).join('') || '<div style="font-size:11px;color:var(--text-dim);">Sem anotações</div>'}
                            </div>
                        </div>
                        ` : `<div style="font-size:12px;color:var(--text-dim);text-align:center;padding:12px;">🔒 Desbloqueie aprovando a fase anterior</div>`}
                    </div>`;
        }).join('')}
            </div>`;

    return html;
}
function renderMetricasFase(fase, config, val) {
    const mets = fase?.metricas || [];
    if (!mets.length) return '<div style="font-size:11px;color:var(--text-dim);">Nenhum teste registrado ainda</div>';

    const melhor = [...mets].sort((a,b) => {
        if (config.num === 1) return (a.cpl||99) - (b.cpl||99);
        if (config.num === 2) return (b.conv||0) - (a.conv||0);
        if (config.num === 3) return (b.lucro||0) - (a.lucro||0);
        return (b.conv||0) - (a.conv||0);
    })[0];

    return mets.map((m, i) => {
        const isMelhor = m === melhor;
        const cplOk  = m.cpl  ? m.cpl  <= (config.criterios.cpl||99)  : true;
        const ctrOk  = m.ctr  ? m.ctr  >= (config.criterios.ctr||0)   : true;
        const convOk = m.conv ? m.conv >= (config.criterios.conv||0)   : true;
        const ok = cplOk && ctrOk && convOk;
        return `
                <div style="background:${isMelhor?'var(--green-bg)':'var(--bg-hover)'};border:1px solid ${isMelhor?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:6px;padding:8px 10px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;font-size:12px;">
                    <div>
                        <span style="font-weight:600;color:${isMelhor?'var(--green)':'var(--text-main)'};">${isMelhor?'🏆 ':''}${m.nome}</span>
                        ${m.obs?`<span style="color:var(--text-muted);margin-left:6px;font-size:11px;">${m.obs}</span>`:''}
                    </div>
                    <div style="display:flex;gap:10px;font-family:JetBrains Mono,monospace;">
                        ${m.cpl?`<span style="color:${m.cpl<=2?'var(--green)':m.cpl<=5?'#ffc107':'var(--red)'};">CPL R$${m.cpl.toFixed(2)}</span>`:''}
                        ${m.ctr?`<span style="color:${m.ctr>=2?'var(--green)':'var(--red)'};">CTR ${m.ctr.toFixed(1)}%</span>`:''}
                        ${m.conv?`<span style="color:${m.conv>=5?'var(--green)':'var(--red)'};">Conv ${m.conv.toFixed(1)}%</span>`:''}
                        <span style="font-size:14px;">${ok?'✅':'❌'}</span>
                    </div>
                </div>`;
    }).join('');
}
function calcularProgressoFase(fase, config) {
    const mets = fase?.metricas || [];
    if (!mets.length) return 0;
    let score = 0;
    if (config.criterios.cpl)  { const best = Math.min(...mets.filter(m=>m.cpl).map(m=>m.cpl)); if (best <= config.criterios.cpl) score += 50; else score += Math.max(0, 50 - (best-config.criterios.cpl)*5); }
    if (config.criterios.conv) { const best = Math.max(...mets.filter(m=>m.conv).map(m=>m.conv)); if (best >= config.criterios.conv) score += 50; else score += (best/config.criterios.conv)*50; }
    if (config.criterios.ctr)  { const best = Math.max(...mets.filter(m=>m.ctr).map(m=>m.ctr)); if (best >= config.criterios.ctr) score += 50; }
    if (!config.criterios.conv && !config.criterios.cpl && !config.criterios.ctr) score = mets.length > 0 ? 60 : 0;
    return Math.min(score, 95);
}
function renderStackVencedorHTML(val) {
    const fases = val.fases;
    if (!fases) return '';
    const f1 = fases.fase1?.aprovada, f2 = fases.fase2?.aprovada, f3 = fases.fase3?.aprovada, f4 = fases.fase4?.aprovada;
    if (!f1 && !f2 && !f3) return '';

    const venc1 = fases.fase1?.vencedor || '—';
    const venc2 = fases.fase2?.vencedor || '—';
    const venc3 = fases.fase3?.vencedor || '—';
    const completo = f1 && f2 && f3;

    return `
            <div class="form-section" style="border-color:${completo?'rgba(0,230,118,0.4)':'var(--border)'};margin-bottom:16px;">
                <div class="form-title" style="color:${completo?'var(--green)':'var(--text-muted)'};">
                    ${completo?'🏆':'⚙️'} Stack Vencedor ${completo?'— Pronto para Escalar!':'(em construção)'}
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:${completo?'16px':'0'};">
                    ${[
                { label:'📢 Anúncio vencedor', val:venc1, ok:f1 },
                { label:'💬 Playbook vencedor', val:venc2, ok:f2 },
                { label:'💰 Preço vencedor', val:venc3, ok:f3 },
            ].map(s=>`
                    <div style="background:${s.ok?'var(--green-bg)':'var(--bg-hover)'};border:1px solid ${s.ok?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:8px;padding:12px;text-align:center;">
                        <div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;">${s.label}</div>
                        <div style="font-size:13px;font-weight:600;color:${s.ok?'var(--green)':'var(--text-dim)'};">${s.ok?s.val:'🔒 Pendente'}</div>
                    </div>`).join('')}
                </div>
                ${completo ? `
                <div style="background:var(--green-bg);border:1px solid rgba(0,230,118,0.3);border-radius:8px;padding:14px;font-size:13px;">
                    <div style="font-weight:700;color:var(--green);margin-bottom:6px;">✅ Combinação validada! Escale com confiança:</div>
                    <div style="color:var(--text-main);">Use <strong>${venc1}</strong> + <strong>${venc2}</strong> ao preço de <strong>${venc3}</strong>.</div>
                    <div style="color:var(--text-muted);margin-top:4px;font-size:12px;">Aumente o orçamento gradualmente e monitore se os KPIs se mantêm.</div>
                </div>` : ''}
            </div>`;
}
async function adicionarMetricaFase(valId, faseNum) {
    const nome = document.getElementById(`fm-nome-${faseNum}-${valId}`)?.value.trim();
    if (!nome) return;
    const nova = {
        nome,
        cpl:  parseFloat(document.getElementById(`fm-cpl-${faseNum}-${valId}`)?.value) || null,
        ctr:  parseFloat(document.getElementById(`fm-ctr-${faseNum}-${valId}`)?.value) || null,
        conv: parseFloat(document.getElementById(`fm-conv-${faseNum}-${valId}`)?.value) || null,
        obs:  document.getElementById(`fm-obs-${faseNum}-${valId}`)?.value || '',
        data: new Date().toLocaleDateString('pt-BR')
    };
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === valId);
    if (idx === -1) return;
    if (!validacoes[idx].fases) return;
    validacoes[idx].fases[`fase${faseNum}`].metricas.push(nova);
    await _salvar('validacoes', validacoes);
    renderProdutoDetalhe(valId);
}
async function adicionarDiarioFase(valId, faseNum) {
    const texto = document.getElementById(`fm-diario-${faseNum}-${valId}`)?.value.trim();
    if (!texto) return;
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === valId);
    if (idx === -1) return;
    if (!validacoes[idx].fases[`fase${faseNum}`].diario) validacoes[idx].fases[`fase${faseNum}`].diario = [];
    validacoes[idx].fases[`fase${faseNum}`].diario.push({ data: new Date().toLocaleDateString('pt-BR'), texto });
    await _salvar('validacoes', validacoes);
    renderProdutoDetalhe(valId);
}
async function aprovarFase(valId, faseNum) {
    const vencedor = document.getElementById(`fm-venc-${faseNum}-${valId}`)?.value.trim();
    if (!vencedor) { alert('Defina o vencedor desta fase antes de aprovar'); return; }
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === valId);
    if (idx === -1) return;
    const fases = validacoes[idx].fases;
    fases[`fase${faseNum}`].aprovada  = true;
    fases[`fase${faseNum}`].status    = 'aprovada';
    fases[`fase${faseNum}`].vencedor  = vencedor;
    const proxima = `fase${faseNum+1}`;
    if (fases[proxima]) { fases[proxima].status = 'em_andamento'; fases.atual = faseNum+1; }
    if (faseNum === 4) { validacoes[idx].status = 'validado'; }
    await _salvar('validacoes', validacoes);
    renderProdutoDetalhe(valId);
}
async function reprovarFase(valId, faseNum) {
    if (!confirm(`Marcar Fase ${faseNum} como falhou? O produto será pausado.`)) return;
    const validacoes = [...(_ler('validacoes') || [])];
    const idx = validacoes.findIndex(v => v.id === valId);
    if (idx === -1) return;
    validacoes[idx].fases[`fase${faseNum}`].status = 'falhou';
    validacoes[idx].status = 'pausado';
    await _salvar('validacoes', validacoes);
    renderProdutoDetalhe(valId);
}
