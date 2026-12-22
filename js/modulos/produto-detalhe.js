// Detalhe do produto em validação

// ===== PRODUTO DETALHE =====
function renderProdutoDetalhe(id) {
    const validacoes = _ler('validacoes') || [];
    const metricas   = (_ler('metricas') || []);
    const playbooks  = (_ler('playbooks') || []);
    const val = validacoes.find(v => v.id === id);
    if (!val) return;

    // Inicializar fases se não existirem
    if (!val.fases) {
        val.fases = {
            atual: 1,
            fase1: { status:'em_andamento', metricas:[], vencedor:null, diario:[], aprovada:false },
            fase2: { status:'bloqueada',    metricas:[], vencedor:null, diario:[], aprovada:false },
            fase3: { status:'bloqueada',    metricas:[], vencedor:null, diario:[], aprovada:false },
            fase4: { status:'bloqueada',    metricas:[], vencedor:null, diario:[], aprovada:false },
        };
        salvarValidacaoFases(id, val.fases);
    }

    const el = document.getElementById('val-produto-content');

    // Métricas reais globais
    const metProd    = metricas.filter(m => m.produto === val.nome);
    const totalLeads = metProd.reduce((s,m) => s+(m.etapas?.[0]||0), 0);
    const totalVend  = metProd.reduce((s,m) => s+(m.etapas?.[6]||0), 0);
    const totalTraf  = metProd.reduce((s,m) => s+(m.trafego||0), 0);
    const cplReal    = totalLeads > 0 ? totalTraf/totalLeads : null;
    const taxaConv   = totalLeads > 0 ? totalVend/totalLeads*100 : null;
    const cacReal    = totalVend > 0 ? totalTraf/totalVend : null;
    const temDados   = metProd.length > 0;
    const gastoTest  = (val.criativos||[]).reduce((s,c)=>s+(parseFloat(c.gasto)||0),0);

    // Projeção mensal
    const cplUsado   = cplReal || 2;
    const taxaUsada  = taxaConv || 8;
    const orcMensal  = (val.orcamentoDiario||20) * 30;
    const leadsEstMes= orcMensal / cplUsado;
    const vendasEst  = Math.floor(leadsEstMes * (taxaUsada/100));
    const receitaEst = vendasEst * (val.precoVenda||0);
    const lucroEst   = vendasEst * (val.margem||0);
    const proLabore  = lucroEst * 0.30;
    const lucroLiq   = lucroEst - proLabore;
    const estRec     = Math.ceil(vendasEst * 1.3);
    const investEst  = estRec * (val.custoTotal||0);
    const roi        = investEst > 0 ? ((receitaEst-investEst)/investEst*100) : 0;

    // Critérios
    const crits = val.criterios || {};
    const checklist = [
        { label: 'CPL',         ok: crits.cpl?.ativo    ? (cplReal !== null && cplReal <= crits.cpl.valor)              : null, detalhe: cplReal ? `R$${cplReal.toFixed(2)} / meta ≤R$${crits.cpl?.valor}` : 'Sem dados' },
        { label: 'Conversão',   ok: crits.conv?.ativo   ? (taxaConv !== null && taxaConv >= crits.conv.valor)            : null, detalhe: taxaConv ? `${taxaConv.toFixed(1)}% / meta ≥${crits.conv?.valor}%` : 'Sem dados' },
        { label: 'Vendas mín.', ok: crits.vendas?.ativo ? totalVend >= crits.vendas.valor                               : null, detalhe: `${totalVend} / meta ${crits.vendas?.valor}` },
        { label: 'Margem',      ok: crits.margem?.ativo ? (val.margemPct||0) >= crits.margem.valor                      : null, detalhe: `${(val.margemPct||0).toFixed(1)}% / meta ≥${crits.margem?.valor}%` },
        { label: 'ROI',         ok: crits.roi?.ativo    ? roi >= crits.roi.valor                                        : null, detalhe: `${roi.toFixed(0)}% / meta ≥${crits.roi?.valor}%` },
    ].filter(c => c.ok !== null);

    // Timeline
    const hoje = new Date();
    let diasTeste = 0;
    try { const p=(val.criadoEm||'').split('/'); if(p.length===3) diasTeste=Math.floor((hoje-new Date(`${p[2]}-${p[1]}-${p[0]}`))/86400000); } catch(e){}

    const statusCores = { cadastrado:'var(--text-muted)', testando:'var(--blue)', validado:'var(--green)', escala:'#ffc107', pausado:'var(--red)' };
    const statusLabel = { cadastrado:'📋 Cadastrado', testando:'🧪 Testando', validado:'✅ Validado', escala:'🚀 Escala', pausado:'⏸️ Pausa' };
    const corStatus = statusCores[val.status] || 'var(--text-muted)';
    const tipoLabel = { video:'🎥 Vídeo', carrossel:'📸 Carrossel', imagem:'🖼️ Imagem', ugc:'👤 UGC', stories:'📱 Stories' };
    const anguloLabel = { preco:'💰 Preço', dor:'😰 Dor', curiosidade:'🤔 Curiosidade', prova:'⭐ Prova Social', urgencia:'⏰ Urgência', beneficio:'✅ Benefício' };
    const pbVinculados = (val.playbooks||[]).map(pid => playbooks.find(p=>p.id==pid)?.nome).filter(Boolean);

    el.innerHTML = `
            <!-- BOTÃO VOLTAR -->
            <div style="margin-bottom:16px;display:flex;gap:10px;align-items:center;">
                <button onclick="document.querySelector('[data-sub=sub-val-kanban]').click()" class="btn-secondary" style="padding:8px 14px;font-size:12px;">← Voltar ao Pipeline</button>
                <select onchange="atualizarStatusValidacao(${val.id},this.value);renderProdutoDetalhe(${val.id})" style="background:var(--bg-surface);border:1px solid ${corStatus};color:${corStatus};padding:8px 12px;border-radius:8px;font-family:inherit;font-size:13px;font-weight:600;">
                    <option value="cadastrado" ${val.status==='cadastrado'?'selected':''}>📋 Cadastrado</option>
                    <option value="testando"   ${val.status==='testando'  ?'selected':''}>🧪 Testando</option>
                    <option value="validado"   ${val.status==='validado'  ?'selected':''}>✅ Validado</option>
                    <option value="escala"     ${val.status==='escala'    ?'selected':''}>🚀 Escala</option>
                    <option value="pausado"    ${val.status==='pausado'   ?'selected':''}>⏸️ Pausa</option>
                </select>
                <button onclick="deletarValidacao(${val.id})" class="btn-danger" style="padding:8px 14px;font-size:12px;margin-left:auto;">🗑️ Deletar</button>
            </div>

            ${renderFasesHTML(val)}
            ${renderStackVencedorHTML(val)}

            <!-- CABEÇALHO -->
            <div style="background:var(--bg-card);border:1px solid var(--border);border-radius:12px;overflow:hidden;margin-bottom:16px;">
                ${val.foto ? `
                <div style="position:relative;height:220px;">
                    <img src="${val.foto}" style="width:100%;height:100%;object-fit:cover;">
                    <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.9) 0%,transparent 60%);"></div>
                    <div style="position:absolute;bottom:20px;left:24px;right:24px;">
                        <div style="font-size:26px;font-weight:700;color:white;">${val.nome}</div>
                        <div style="font-size:14px;color:rgba(255,255,255,0.7);margin-top:4px;">${val.nicho||''} · Dia ${diasTeste} de teste · Iniciado em ${val.criadoEm}</div>
                    </div>
                </div>` : `
                <div style="padding:24px;background:linear-gradient(135deg,var(--bg-surface),var(--bg-hover));">
                    <div style="font-size:26px;font-weight:700;color:var(--text-main);">${val.nome}</div>
                    <div style="font-size:14px;color:var(--text-muted);margin-top:4px;">${val.nicho||''} · Dia ${diasTeste} de teste · Iniciado em ${val.criadoEm}</div>
                </div>`}
            </div>

            <!-- TIMELINE -->
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">🕐 Timeline</div>
                <div style="display:flex;align-items:center;gap:0;overflow-x:auto;padding:8px 0;">
                    ${[
                { label:'Cadastrado', data:val.criadoEm, cor:'var(--text-muted)', ativo:true },
                { label:'Testando',   data:val.status!=='cadastrado'?'Em andamento':null, cor:'var(--blue)',  ativo:val.status!=='cadastrado' },
                { label:'Validado',   data:val.status==='validado'||val.status==='escala'?'✓':'', cor:'var(--green)', ativo:val.status==='validado'||val.status==='escala' },
                { label:'Escala',     data:val.status==='escala'?'✓':'', cor:'#ffc107', ativo:val.status==='escala' },
            ].map((t,i,arr) => `
                        <div style="display:flex;align-items:center;flex-shrink:0;">
                            <div style="text-align:center;">
                                <div style="width:36px;height:36px;border-radius:50%;background:${t.ativo?t.cor+'30':'var(--bg-hover)'};border:2px solid ${t.ativo?t.cor:'var(--border)'};display:flex;align-items:center;justify-content:center;margin:0 auto;">
                                    ${t.ativo ? `<div style="width:12px;height:12px;border-radius:50%;background:${t.cor};"></div>` : ''}
                                </div>
                                <div style="font-size:11px;color:${t.ativo?t.cor:'var(--text-dim)'};font-weight:${t.ativo?'600':'400'};margin-top:4px;white-space:nowrap;">${t.label}</div>
                                ${t.data ? `<div style="font-size:10px;color:var(--text-dim);">${t.data}</div>` : ''}
                            </div>
                            ${i<arr.length-1 ? `<div style="width:60px;height:2px;background:${t.ativo?t.cor:'var(--border)'};margin:0 4px;margin-bottom:20px;"></div>` : ''}
                        </div>`).join('')}
                </div>
            </div>

            <!-- GRID PRINCIPAL -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">

                <!-- FINANCEIRO -->
                <div class="form-section">
                    <div class="form-title">💰 Financeiro</div>
                    <table style="width:100%;font-size:13px;">
                        <tr><td style="color:var(--text-muted);padding:5px 0;">Preço de custo</td><td style="text-align:right;font-family:JetBrains Mono,monospace;">R$ ${(val.custo||0).toFixed(2)}</td></tr>
                        ${val.frete>0?`<tr><td style="color:var(--text-muted);padding:5px 0;">Frete</td><td style="text-align:right;font-family:JetBrains Mono,monospace;">R$ ${val.frete.toFixed(2)}</td></tr>`:''}
                        ${val.comissao>0?`<tr><td style="color:var(--text-muted);padding:5px 0;">Comissão</td><td style="text-align:right;font-family:JetBrains Mono,monospace;">R$ ${val.comissao.toFixed(2)}</td></tr>`:''}
                        ${val.outros>0?`<tr><td style="color:var(--text-muted);padding:5px 0;">Outros custos</td><td style="text-align:right;font-family:JetBrains Mono,monospace;">R$ ${val.outros.toFixed(2)}</td></tr>`:''}
                        <tr style="border-top:1px solid var(--border);"><td style="color:var(--text-muted);padding:8px 0 5px;font-weight:600;">Custo total/un</td><td style="text-align:right;font-family:JetBrains Mono,monospace;color:#ffc107;font-weight:700;">R$ ${(val.custoTotal||0).toFixed(2)}</td></tr>
                        <tr><td style="color:var(--text-muted);padding:5px 0;">Preço de venda</td><td style="text-align:right;font-family:JetBrains Mono,monospace;">R$ ${(val.precoVenda||0).toFixed(2)}</td></tr>
                        <tr><td style="color:var(--text-muted);padding:5px 0;">Margem/un</td><td style="text-align:right;font-family:JetBrains Mono,monospace;color:${(val.margem||0)>0?'var(--green)':'var(--red)'};">R$ ${(val.margem||0).toFixed(2)}</td></tr>
                        <tr><td style="color:var(--text-muted);padding:5px 0;">Margem %</td><td style="text-align:right;font-family:JetBrains Mono,monospace;color:${(val.margemPct||0)>=20?'var(--green)':'var(--red)'};">${(val.margemPct||0).toFixed(1)}%</td></tr>
                    </table>
                </div>

                <!-- MÉTRICAS REAIS -->
                <div class="form-section">
                    <div class="form-title">📊 Métricas ${temDados?'Reais':'— Sem dados ainda'}</div>
                    ${temDados ? `
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        ${[
                    { l:'CPL', v:`R$ ${cplReal.toFixed(2)}`, c: cplReal<=2?'var(--green)':cplReal<=5?'#ffc107':'var(--red)' },
                    { l:'Conversão', v:`${taxaConv.toFixed(1)}%`, c: taxaConv>=5?'var(--green)':'var(--red)' },
                    { l:'CAC', v: cacReal?`R$ ${cacReal.toFixed(2)}`:'—', c:'var(--text-main)' },
                    { l:'Total Leads', v: totalLeads, c:'var(--blue)' },
                    { l:'Vendidos', v: totalVend, c:'var(--green)' },
                    { l:'Gasto Total', v:`R$ ${totalTraf.toFixed(0)}`, c:'#ffc107' },
                ].map(k=>`
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;">
                                <div style="font-size:10px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;">${k.l}</div>
                                <div style="font-size:18px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;margin-top:4px;">${k.v}</div>
                            </div>`).join('')}
                    </div>` : '<div class="no-data" style="padding:30px;">Registre métricas com o nome exato deste produto na aba 📊 Métricas</div>'}
                </div>
            </div>

            <!-- PROJEÇÃO + CRITÉRIOS -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">

                <!-- PROJEÇÃO -->
                <div class="form-section">
                    <div class="form-title">📈 Projeção Mensal ${temDados?'(dados reais)':'(estimativa)'}</div>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                        ${[
                    { l:'Vendas/mês',   v: vendasEst+' un',       c:'var(--green)' },
                    { l:'Receita',      v:`R$ ${receitaEst.toFixed(0)}`, c:'var(--blue)' },
                    { l:'Lucro bruto',  v:`R$ ${lucroEst.toFixed(0)}`,   c:'var(--green)' },
                    { l:'Pró-labore',   v:`R$ ${proLabore.toFixed(0)}`,  c:'#ffc107' },
                    { l:'Lucro líquido',v:`R$ ${lucroLiq.toFixed(0)}`,   c:'var(--green)' },
                    { l:'Estoque rec.', v: estRec+' un',          c:'var(--text-main)' },
                    { l:'Invest. estoque',v:`R$ ${investEst.toFixed(0)}`,c:'#ffc107' },
                    { l:'ROI',          v:`${roi.toFixed(0)}%`,   c: roi>=30?'var(--green)':roi>=10?'#ffc107':'var(--red)' },
                ].map(k=>`
                            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:8px;text-align:center;">
                                <div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.4px;">${k.l}</div>
                                <div style="font-size:15px;font-weight:700;color:${k.c};font-family:JetBrains Mono,monospace;margin-top:3px;">${k.v}</div>
                            </div>`).join('')}
                    </div>
                </div>

                <!-- CRITÉRIOS -->
                <div class="form-section">
                    <div class="form-title">🎯 Critérios de Aprovação</div>
                    ${checklist.length > 0 ? checklist.map(c=>`
                        <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;background:${c.ok?'rgba(0,230,118,0.05)':'rgba(255,77,77,0.05)'};border:1px solid ${c.ok?'rgba(0,230,118,0.2)':'rgba(255,77,77,0.2)'};border-radius:8px;margin-bottom:8px;">
                            <div>
                                <div style="font-size:13px;font-weight:600;color:var(--text-main);">${c.ok?'✅':'❌'} ${c.label}</div>
                                <div style="font-size:11px;color:var(--text-muted);">${c.detalhe}</div>
                            </div>
                            <div style="font-size:20px;">${c.ok?'🟢':'🔴'}</div>
                        </div>`).join('')
            : '<div class="no-data" style="padding:20px;">Nenhum critério definido</div>'}
                    ${val.criterio ? `<div style="font-size:12px;color:var(--text-muted);margin-top:8px;font-style:italic;">+ ${val.criterio}</div>` : ''}
                </div>
            </div>

            <!-- CRIATIVOS RANKING -->
            ${(val.criativos||[]).filter(c=>c.gasto>0).length>0 ? `
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">📢 Ranking de Criativos</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
                    ${[...(val.criativos||[])].filter(c=>c.desc).sort((a,b)=>{
                const cplA = a.leads>0?a.gasto/a.leads:9999;
                const cplB = b.leads>0?b.gasto/b.leads:9999;
                return cplA-cplB;
            }).map((c,i)=>{
                const cpl = c.leads>0?(c.gasto/c.leads).toFixed(2):null;
                return `<div style="background:${i===0?'var(--green-bg)':'var(--bg-surface)'};border:1px solid ${i===0?'rgba(0,230,118,0.3)':'var(--border)'};border-radius:8px;padding:12px;">
                            <div style="font-size:11px;font-weight:600;color:${i===0?'var(--green)':'var(--text-main)'};">${i===0?'🏆 ':''} ${tipoLabel[c.tipo]||c.tipo} · ${anguloLabel[c.angulo]||c.angulo}</div>
                            <div style="font-size:11px;color:var(--text-muted);margin:4px 0;">${c.desc}</div>
                            <div style="display:flex;gap:10px;font-size:12px;font-family:JetBrains Mono,monospace;">
                                <span style="color:#ffc107;">R$${(c.gasto||0).toFixed(0)}</span>
                                <span style="color:var(--blue);">${c.leads||0} leads</span>
                                ${cpl?`<span style="color:${parseFloat(cpl)<=2?'var(--green)':parseFloat(cpl)<=5?'#ffc107':'var(--red)'};">CPL R$${cpl}</span>`:''}
                            </div>
                        </div>`;
            }).join('')}
                </div>
            </div>` : ''}

            <!-- PLAYBOOK -->
            ${(val.etapasFunil||[]).length>0 ? `
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">💬 Playbook do Funil</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;">
                    ${val.etapasFunil.map((e,i)=>`
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-left:3px solid var(--green);border-radius:8px;padding:12px;">
                        <div style="font-size:11px;font-weight:700;color:var(--green);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">${i+1}. ${e.etapa}</div>
                        ${e.script?`<div style="font-size:10px;color:var(--text-dim);margin-bottom:3px;">SCRIPT</div><div style="font-size:12px;color:var(--text-main);background:var(--bg-hover);padding:6px 8px;border-radius:6px;margin-bottom:8px;">"${e.script}"</div>`:''}
                        ${e.objetivo?`<div style="font-size:10px;color:var(--text-dim);margin-bottom:3px;">OBJETIVO</div><div style="font-size:11px;color:var(--text-muted);font-style:italic;">${e.objetivo}</div>`:''}
                    </div>`).join('')}
                </div>
            </div>` : ''}

            <!-- OBJEÇÕES -->
            ${(val.objecoes||[]).length>0 ? `
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">🛡️ Objeções e Quebras</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;">
                    ${val.objecoes.map(o=>`
                    <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;padding:12px;">
                        <div style="font-size:12px;font-weight:600;color:var(--red);margin-bottom:6px;">❌ "${o.objecao}"</div>
                        ${o.quebra?`<div style="font-size:10px;color:var(--text-dim);margin-bottom:3px;">QUEBRA</div><div style="font-size:12px;color:var(--green);">✅ ${o.quebra}</div>`:''}
                    </div>`).join('')}
                </div>
            </div>` : ''}

            <!-- FORNECEDOR + VENDEDORES -->
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">
                ${val.fornecedor?.nome ? `
                <div class="form-section">
                    <div class="form-title">🏭 Fornecedor</div>
                    <div style="font-size:14px;font-weight:600;color:var(--text-main);margin-bottom:8px;">${val.fornecedor.nome}</div>
                    ${val.fornecedor.contato?`<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">📞 ${val.fornecedor.contato}</div>`:''}
                    ${val.fornecedor.prazo?`<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">⏱ Entrega: ${val.fornecedor.prazo}</div>`:''}
                    ${val.fornecedor.minimo?`<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">📦 Pedido mínimo: ${val.fornecedor.minimo} un</div>`:''}
                    ${val.fornecedor.obs?`<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">💬 ${val.fornecedor.obs}</div>`:''}
                    ${val.fornecedor.link?`<a href="${val.fornecedor.link}" target="_blank" style="font-size:12px;color:var(--blue);">🔗 Ver produto</a>`:''}
                </div>` : '<div></div>'}

                ${(val.vendedores||[]).length>0 ? `
                <div class="form-section">
                    <div class="form-title">👥 Vendedores</div>
                    ${val.vendedores.map(v=>`
                    <div style="display:flex;align-items:center;gap:10px;padding:8px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;margin-bottom:8px;">
                        <div style="width:36px;height:36px;border-radius:50%;background:var(--green-bg);border:1px solid rgba(0,230,118,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;">👤</div>
                        <div>
                            <div style="font-size:13px;font-weight:600;color:var(--text-main);">${v.nome}</div>
                            <div style="font-size:11px;color:var(--text-muted);">${v.funcao||'Vendedor'}${v.contato?' · '+v.contato:''}</div>
                        </div>
                    </div>`).join('')}
                </div>` : '<div></div>'}
            </div>

            <!-- DIÁRIO DE BORDO -->
            <div class="form-section" style="margin-bottom:16px;">
                <div class="form-title">📓 Diário de Bordo</div>
                <div style="display:flex;gap:8px;margin-bottom:12px;">
                    <input type="text" id="diario-${val.id}" placeholder="Registre o que aconteceu hoje no teste..." style="flex:1;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:13px;">
                    <button onclick="adicionarEntradaDiarioExistente(${val.id});setTimeout(()=>renderProdutoDetalhe(${val.id}),300)" class="btn-success" style="padding:10px 16px;font-size:13px;flex-shrink:0;">+ Registrar</button>
                </div>
                ${(val.diario||[]).length>0
            ? `<div style="max-height:250px;overflow-y:auto;">
                        ${[...(val.diario||[])].reverse().map(d=>`
                        <div style="padding:10px;background:var(--bg-surface);border:1px solid var(--border);border-radius:8px;margin-bottom:6px;">
                            <div style="font-size:10px;color:var(--text-dim);font-family:JetBrains Mono,monospace;margin-bottom:4px;">${d.data} ${d.hora||''}</div>
                            <div style="font-size:13px;color:var(--text-main);">${d.texto}</div>
                        </div>`).join('')}
                       </div>`
            : '<div class="no-data" style="padding:20px;">Nenhuma entrada no diário ainda</div>'}
            </div>


            <!-- ═══ SIMULADOR DE FINANCIAMENTO (só para produtos validados) ═══ -->
            ${(val.status === 'validado' || val.status === 'escala') ? `
            <div class="form-section" style="margin-bottom:16px;border:1px solid rgba(124,58,237,0.3);background:linear-gradient(135deg,rgba(124,58,237,0.05),transparent);">
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;">
                    <div style="font-size:22px;">🏦</div>
                    <div>
                        <div class="form-title" style="margin:0;">Simulador de Financiamento</div>
                        <div style="font-size:12px;color:var(--text-muted);">Produto validado — sem caixa? Simule empréstimo e sociedade</div>
                    </div>
                </div>

                <!-- Inputs base -->
                <div class="form-grid" style="margin-bottom:16px;">
                    <div class="form-group" style="margin:0;">
                        <label>Qtd de estoque desejada</label>
                        <input type="number" id="simFinQtd" value="${estRec}" min="1" step="1" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;">
                        <label>Custo unitário (R$)</label>
                        <input type="number" id="simFinCusto" value="${(val.custoTotal||0).toFixed(2)}" step="0.01" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;">
                        <label>Preço de venda (R$)</label>
                        <input type="number" id="simFinVenda" value="${(val.precoVenda||0).toFixed(2)}" step="0.01" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                    </div>
                    <div class="form-group" style="margin:0;">
                        <label>Vendas estimadas/mês</label>
                        <input type="number" id="simFinVendas" value="${vendasEst||10}" min="1" step="1" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                    </div>
                </div>

                <!-- Tabs: Empréstimo | Sócio -->
                <div style="display:flex;gap:6px;margin-bottom:16px;">
                    <button id="simFinTab-emp" onclick="simFinAba('emp',${val.id})" style="flex:1;padding:10px;border-radius:8px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;background:var(--purple-bg);border:2px solid var(--purple);color:var(--purple-light);">🏦 Empréstimo</button>
                    <button id="simFinTab-socio" onclick="simFinAba('socio',${val.id})" style="flex:1;padding:10px;border-radius:8px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;background:var(--bg-surface);border:2px solid var(--border);color:var(--text-muted);">🤝 Sócio no Lucro</button>
                </div>

                <!-- ABA: EMPRÉSTIMO -->
                <div id="simFinPane-emp">
                    <div class="form-grid" style="margin-bottom:12px;">
                        <div class="form-group" style="margin:0;">
                            <label>Juros ao mês (%)</label>
                            <input type="number" id="simFinJuros" value="3" step="0.1" min="0" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        </div>
                        <div class="form-group" style="margin:0;">
                            <label>Prazo de pagamento (meses)</label>
                            <input type="number" id="simFinPrazo" value="3" step="1" min="1" max="24" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        </div>
                        <div class="form-group" style="margin:0;">
                            <label>Caixa próprio disponível (R$)</label>
                            <input type="number" id="simFinCaixaProprio" value="0" step="100" min="0" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        </div>
                    </div>
                    <div id="simFinResultEmp"></div>
                </div>

                <!-- ABA: SÓCIO -->
                <div id="simFinPane-socio" style="display:none;">
                    <div class="form-grid" style="margin-bottom:12px;">
                        <div class="form-group" style="margin:0;">
                            <label>% do lucro que o sócio fica</label>
                            <input type="number" id="simFinPctSocio" value="30" step="1" min="1" max="99" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        </div>
                        <div class="form-group" style="margin:0;">
                            <label>O sócio banca o estoque todo?</label>
                            <select id="simFinSocioBanca" onchange="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                                <option value="total">Sim, 100% do estoque</option>
                                <option value="parcial">Parcialmente</option>
                                <option value="nao">Não (só entra no lucro)</option>
                            </select>
                        </div>
                        <div class="form-group" id="simFinSocioPctCapDiv" style="margin:0;display:none;">
                            <label>% do estoque que o sócio banca</label>
                            <input type="number" id="simFinSocioPctCap" value="50" step="1" min="1" max="99" oninput="calcSimFin(${val.id})" style="background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;width:100%;">
                        </div>
                    </div>
                    <div id="simFinResultSocio"></div>
                </div>
            </div>` : ''}

            <!-- HIPÓTESE -->
            ${val.hipotese ? `
            <div class="form-section">
                <div class="form-title">💡 Hipótese</div>
                <div style="font-size:13px;color:var(--text-main);line-height:1.6;">${val.hipotese}</div>
            </div>` : ''}
            `;
}
