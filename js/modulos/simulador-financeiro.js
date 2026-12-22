// Simulador de empréstimo e de sócio

// ═══════════════════════════════════════════════════
// SIMULADOR DE FINANCIAMENTO — Validação
// ═══════════════════════════════════════════════════
let _simFinAbaAtual = 'emp';
function simFinAba(aba, valId) {
    _simFinAbaAtual = aba;
    ['emp','socio'].forEach(a => {
        const btn  = document.getElementById(`simFinTab-${a}`);
        const pane = document.getElementById(`simFinPane-${a}`);
        const ativo = a === aba;
        if (btn) {
            btn.style.background = ativo ? 'var(--purple-bg)' : 'var(--bg-surface)';
            btn.style.borderColor = ativo ? 'var(--purple)' : 'var(--border)';
            btn.style.color = ativo ? 'var(--purple-light)' : 'var(--text-muted)';
        }
        if (pane) pane.style.display = ativo ? 'block' : 'none';
    });
    // toggle sócio parcial
    const socioBanca = document.getElementById('simFinSocioBanca');
    const parcialDiv = document.getElementById('simFinSocioPctCapDiv');
    if (socioBanca && parcialDiv) {
        socioBanca.onchange = () => {
            parcialDiv.style.display = socioBanca.value === 'parcial' ? '' : 'none';
            calcSimFin(valId);
        };
    }
    calcSimFin(valId);
}
function calcSimFin(valId) {
    // ── Inputs base ──
    const qtd    = parseInt(document.getElementById('simFinQtd')?.value)   || 1;
    const custo  = parseFloat(document.getElementById('simFinCusto')?.value)|| 0;
    const venda  = parseFloat(document.getElementById('simFinVenda')?.value)|| 0;
    const vendasMes = parseInt(document.getElementById('simFinVendas')?.value)|| 1;
    const investTotal = qtd * custo;
    const margem = venda - custo;
    const margemPct = venda > 0 ? (margem/venda)*100 : 0;
    const receitaMes = vendasMes * venda;
    const lucroMes   = vendasMes * margem;

    if (_simFinAbaAtual === 'emp') {
        _calcSimEmprestimo(qtd, custo, venda, vendasMes, investTotal, margem, lucroMes, receitaMes);
    } else {
        _calcSimSocio(qtd, custo, venda, vendasMes, investTotal, margem, lucroMes, receitaMes);
    }
}
function _calcSimEmprestimo(qtd, custo, venda, vendasMes, investTotal, margem, lucroMes, receitaMes) {
    const el = document.getElementById('simFinResultEmp');
    if (!el) return;

    const jurosMes    = (parseFloat(document.getElementById('simFinJuros')?.value) || 3) / 100;
    const prazo       = parseInt(document.getElementById('simFinPrazo')?.value) || 3;
    const caixaProprio= parseFloat(document.getElementById('simFinCaixaProprio')?.value) || 0;

    const valorEmprest = Math.max(investTotal - caixaProprio, 0);

    // Sistema Price (parcela fixa)
    const parcela = valorEmprest > 0 && jurosMes > 0
        ? valorEmprest * (jurosMes * Math.pow(1+jurosMes, prazo)) / (Math.pow(1+jurosMes, prazo) - 1)
        : valorEmprest / prazo;
    const totalPago   = parcela * prazo;
    const totalJuros  = totalPago - valorEmprest;

    // Lucro líquido após parcela
    const lucroAposParcela = lucroMes - parcela;

    // Breakeven: vendas necessárias para pagar parcela + repor custo
    const vendasBreakeven = margem > 0 ? Math.ceil(parcela / margem) : null;
    const mesesBreakeven  = lucroAposParcela > 0 ? Math.ceil(valorEmprest / lucroAposParcela) : null;

    // Sobra de estoque ao final
    const estoqueRestante = Math.max(qtd - vendasMes * prazo, 0);
    const valorEstoqueRestante = estoqueRestante * custo;

    // Viabilidade
    const viavel = lucroAposParcela > 0;
    const roiEmp = valorEmprest > 0 ? ((lucroMes * prazo - totalJuros) / investTotal * 100) : 0;

    el.innerHTML = `
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:16px;">
                <div style="background:var(--bg-hover);border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:9px;color:var(--text-dim);text-transform:uppercase;margin-bottom:4px;">Investimento total</div>
                    <div style="font-size:18px;font-weight:800;color:var(--text-main);">R$ ${investTotal.toLocaleString('pt-BR',{minimumFractionDigits:0})}</div>
                    ${caixaProprio > 0 ? `<div style="font-size:10px;color:var(--green);">seu: R$ ${caixaProprio.toFixed(0)} · emp: R$ ${valorEmprest.toFixed(0)}</div>` : ''}
                </div>
                <div style="background:rgba(255,193,7,0.08);border:1px solid rgba(255,193,7,0.2);border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:9px;color:#ffc107;text-transform:uppercase;margin-bottom:4px;">Parcela/mês (Price)</div>
                    <div style="font-size:18px;font-weight:800;color:#ffc107;">R$ ${parcela.toFixed(0)}</div>
                    <div style="font-size:10px;color:var(--text-dim);">${prazo}x · ${(jurosMes*100).toFixed(1)}%am</div>
                </div>
                <div style="background:rgba(255,77,77,0.06);border:1px solid rgba(255,77,77,0.15);border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:9px;color:var(--red);text-transform:uppercase;margin-bottom:4px;">Total de juros</div>
                    <div style="font-size:18px;font-weight:800;color:var(--red);">R$ ${totalJuros.toFixed(0)}</div>
                    <div style="font-size:10px;color:var(--text-dim);">${valorEmprest>0?(totalJuros/valorEmprest*100).toFixed(1):'0'}% do empréstimo</div>
                </div>
                <div style="background:${viavel?'var(--green-bg)':'rgba(255,77,77,0.06)'};border:1px solid ${viavel?'rgba(16,185,129,0.2)':'rgba(255,77,77,0.2)'};border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:9px;color:${viavel?'var(--green)':'var(--red)'};text-transform:uppercase;margin-bottom:4px;">Sobra/mês após parcela</div>
                    <div style="font-size:18px;font-weight:800;color:${viavel?'var(--green)':'var(--red)'};">R$ ${lucroAposParcela.toFixed(0)}</div>
                    <div style="font-size:10px;color:var(--text-dim);">lucro R$ ${lucroMes.toFixed(0)} - parcela</div>
                </div>
                ${estoqueRestante > 0 ? `
                <div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:10px;padding:12px;text-align:center;">
                    <div style="font-size:9px;color:var(--blue);text-transform:uppercase;margin-bottom:4px;">Estoque restante</div>
                    <div style="font-size:18px;font-weight:800;color:var(--blue);">${estoqueRestante} un</div>
                    <div style="font-size:10px;color:var(--text-dim);">val. R$ ${valorEstoqueRestante.toFixed(0)}</div>
                </div>` : ''}
            </div>

            <!-- Breakeven -->
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px;">
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:12px;">🎯 Ponto de Equilíbrio (Breakeven)</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                    <div style="text-align:center;padding:10px;background:var(--bg-hover);border-radius:8px;">
                        <div style="font-size:10px;color:var(--text-dim);margin-bottom:4px;">Vendas/mês para cobrir a parcela</div>
                        <div style="font-size:24px;font-weight:900;color:${vendasBreakeven&&vendasBreakeven<=vendasMes?'var(--green)':'#ffc107'};">${vendasBreakeven ?? '—'} un</div>
                        <div style="font-size:11px;color:var(--text-dim);">você planeja vender ${vendasMes}/mês → ${vendasBreakeven&&vendasBreakeven<=vendasMes?'✅ viável':'⚠️ revise'}</div>
                    </div>
                    <div style="text-align:center;padding:10px;background:var(--bg-hover);border-radius:8px;">
                        <div style="font-size:10px;color:var(--text-dim);margin-bottom:4px;">Meses para quitar + lucrar</div>
                        <div style="font-size:24px;font-weight:900;color:${mesesBreakeven&&mesesBreakeven<=prazo?'var(--green)':'var(--red)'};">${mesesBreakeven ? mesesBreakeven+'m' : '∞'}</div>
                        <div style="font-size:11px;color:var(--text-dim);">prazo: ${prazo} meses → ${mesesBreakeven&&mesesBreakeven<=prazo?'✅ quita antes':'⚠️ leva mais tempo'}</div>
                    </div>
                </div>
            </div>

            <!-- Tabela mês a mês -->
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;">
                <div style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">📅 Projeção Mês a Mês</div>
                <div style="overflow-x:auto;">
                <table style="width:100%;font-size:12px;border-collapse:collapse;">
                    <thead><tr style="background:var(--bg-hover);">
                        <th style="padding:8px 12px;text-align:left;color:var(--text-dim);font-weight:600;">Mês</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Receita</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Lucro bruto</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Parcela</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Sobra</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Dívida restante</th>
                    </tr></thead>
                    <tbody>
                    ${Array.from({length:prazo}, (_,i) => {
                const divida = Math.max(valorEmprest - (parcela - valorEmprest*jurosMes) * i, 0);
                const sobra  = lucroMes - parcela;
                return `<tr style="border-top:1px solid var(--border);${sobra<0?'background:rgba(255,77,77,0.04);':''}">
                            <td style="padding:8px 12px;color:var(--text-muted);">Mês ${i+1}</td>
                            <td style="padding:8px 12px;text-align:right;color:var(--blue);">R$ ${receitaMes.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;color:var(--green);">R$ ${lucroMes.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;color:#ffc107;">R$ ${parcela.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;font-weight:700;color:${sobra>=0?'var(--green)':'var(--red)'};">R$ ${sobra.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;color:var(--text-muted);">R$ ${Math.max(valorEmprest - parcela*(i+1) + totalJuros/prazo*(i+1) - valorEmprest*jurosMes*(i+1), 0).toFixed(0)}</td>
                        </tr>`;
            }).join('')}
                    </tbody>
                </table>
                </div>
            </div>

            ${!viavel ? `<div style="margin-top:12px;background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.25);border-radius:10px;padding:12px;font-size:13px;color:var(--red);">
                ⚠️ <strong>Atenção:</strong> com ${vendasMes} vendas/mês e parcela de R$ ${parcela.toFixed(0)}, o negócio fica negativo. Aumente as vendas estimadas, reduza o prazo ou negocie juros menores.
            </div>` : `<div style="margin-top:12px;background:var(--green-bg);border:1px solid rgba(16,185,129,0.25);border-radius:10px;padding:12px;font-size:13px;color:var(--green-light);">
                ✅ Financiamento viável! Você sobra R$ ${lucroAposParcela.toFixed(0)}/mês após pagar a parcela. ROI estimado: ${roiEmp.toFixed(0)}%.
            </div>`}`;
}
function _calcSimSocio(qtd, custo, venda, vendasMes, investTotal, margem, lucroMes, receitaMes) {
    const el = document.getElementById('simFinResultSocio');
    if (!el) return;

    const pctSocio   = (parseFloat(document.getElementById('simFinPctSocio')?.value) || 30) / 100;
    const socioBanca = document.getElementById('simFinSocioBanca')?.value || 'total';
    const pctCapSocio= socioBanca === 'total' ? 1
                     : socioBanca === 'parcial' ? (parseFloat(document.getElementById('simFinSocioPctCap')?.value)||50)/100
                     : 0;

    const capitalSocio = investTotal * pctCapSocio;
    const capitalSeu   = investTotal - capitalSocio;
    const meuLucroPct  = 1 - pctSocio;

    const meuLucroMes    = lucroMes * meuLucroPct;
    const lucroSocioMes  = lucroMes * pctSocio;
    const lucroSocioTotal= lucroSocioMes * 12; // anual

    // Breakeven: vendas para você cobrir seu capital
    const vendasBreakeven = margem > 0 && meuLucroPct > 0
        ? Math.ceil(capitalSeu / (margem * meuLucroPct)) : null;
    const mesesBreakeven  = meuLucroMes > 0 ? Math.ceil(capitalSeu / meuLucroMes) : null;

    const roiSeu = capitalSeu > 0 ? (meuLucroMes * 12 / capitalSeu * 100) : null;
    const roiSocio = capitalSocio > 0 ? (lucroSocioTotal / capitalSocio * 100) : null;

    el.innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
                <!-- Você -->
                <div style="background:var(--purple-bg);border:1px solid rgba(124,58,237,0.2);border-radius:12px;padding:14px;">
                    <div style="font-size:12px;font-weight:700;color:var(--purple-light);margin-bottom:10px;">👤 Você</div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">Capital investido</span><span style="font-weight:700;">R$ ${capitalSeu.toFixed(0)}</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">% do lucro</span><span style="font-weight:700;color:var(--purple-light);">${(meuLucroPct*100).toFixed(0)}%</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">Lucro/mês</span><span style="font-weight:700;color:var(--green);">R$ ${meuLucroMes.toFixed(0)}</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">ROI anual</span><span style="font-weight:700;color:${roiSeu&&roiSeu>=50?'var(--green)':'#ffc107'};">${roiSeu ? roiSeu.toFixed(0)+'%' : '∞'}</span></div>
                    ${mesesBreakeven ? `<div style="margin-top:8px;padding:6px;background:rgba(124,58,237,0.1);border-radius:6px;font-size:11px;color:var(--purple-light);text-align:center;">🎯 Recupera capital em <strong>${mesesBreakeven} ${mesesBreakeven===1?'mês':'meses'}</strong></div>` : ''}
                </div>
                <!-- Sócio -->
                <div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,0.2);border-radius:12px;padding:14px;">
                    <div style="font-size:12px;font-weight:700;color:var(--blue);margin-bottom:10px;">🤝 Sócio</div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">Capital investido</span><span style="font-weight:700;">R$ ${capitalSocio.toFixed(0)}</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">% do lucro</span><span style="font-weight:700;color:var(--blue);">${(pctSocio*100).toFixed(0)}%</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">Lucro/mês</span><span style="font-weight:700;color:var(--green);">R$ ${lucroSocioMes.toFixed(0)}</span></div>
                    <div style="margin-bottom:6px;display:flex;justify-content:space-between;font-size:12px;"><span style="color:var(--text-muted);">ROI anual</span><span style="font-weight:700;color:${roiSocio&&roiSocio>=50?'var(--green)':'#ffc107'};">${roiSocio ? roiSocio.toFixed(0)+'%' : '∞'}</span></div>
                </div>
            </div>

            <!-- Comparativo: vale mais empréstimo ou sócio? -->
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:12px;">
                <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px;">📊 O que você tem com e sem o sócio</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
                    <div style="padding:10px;background:var(--bg-hover);border-radius:8px;text-align:center;">
                        <div style="color:var(--text-dim);margin-bottom:4px;">Lucro/mês SEM sócio (100%)</div>
                        <div style="font-size:20px;font-weight:800;color:var(--green);">R$ ${lucroMes.toFixed(0)}</div>
                        <div style="font-size:10px;color:var(--text-dim);">mas você banca R$ ${investTotal.toFixed(0)}</div>
                    </div>
                    <div style="padding:10px;background:var(--purple-bg);border:1px solid rgba(124,58,237,0.15);border-radius:8px;text-align:center;">
                        <div style="color:var(--purple-light);margin-bottom:4px;">Lucro/mês COM sócio (${(meuLucroPct*100).toFixed(0)}%)</div>
                        <div style="font-size:20px;font-weight:800;color:var(--purple-light);">R$ ${meuLucroMes.toFixed(0)}</div>
                        <div style="font-size:10px;color:var(--text-dim);">você banca apenas R$ ${capitalSeu.toFixed(0)}</div>
                    </div>
                </div>
                <div style="margin-top:10px;padding:10px;background:var(--bg-hover);border-radius:8px;font-size:12px;">
                    <strong style="color:var(--text-main);">Custo da sociedade:</strong>
                    <span style="color:var(--red);">R$ ${(lucroMes - meuLucroMes).toFixed(0)}/mês</span>
                    <span style="color:var(--text-muted);"> cedido ao sócio</span>
                    <span style="color:var(--text-dim);"> vs </span>
                    <strong style="color:var(--text-main);">o sócio banca:</strong>
                    <span style="color:var(--green);">R$ ${capitalSocio.toFixed(0)}</span>
                </div>
            </div>

            <!-- Projeção 12 meses -->
            <div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:10px;overflow:hidden;">
                <div style="padding:10px 14px;border-bottom:1px solid var(--border);font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;">📅 Projeção 12 meses</div>
                <div style="overflow-x:auto;">
                <table style="width:100%;font-size:12px;border-collapse:collapse;">
                    <thead><tr style="background:var(--bg-hover);">
                        <th style="padding:8px 12px;text-align:left;color:var(--text-dim);font-weight:600;">Mês</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--purple-light);font-weight:600;">Seu lucro</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--purple-light);font-weight:600;">Seu acumulado</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--blue);font-weight:600;">Lucro sócio</th>
                        <th style="padding:8px 12px;text-align:right;color:var(--text-dim);font-weight:600;">Cap. recuperado</th>
                    </tr></thead>
                    <tbody>
                    ${Array.from({length:12}, (_,i) => {
                const acum = meuLucroMes * (i+1);
                const capRec = Math.min(acum / Math.max(capitalSeu,1) * 100, 100);
                return `<tr style="border-top:1px solid var(--border);">
                            <td style="padding:8px 12px;color:var(--text-muted);">Mês ${i+1}</td>
                            <td style="padding:8px 12px;text-align:right;color:var(--purple-light);font-weight:600;">R$ ${meuLucroMes.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;color:${acum>=capitalSeu?'var(--green)':'var(--text-main)'};">${acum>=capitalSeu?'✅ ':''} R$ ${acum.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;color:var(--blue);">R$ ${lucroSocioMes.toFixed(0)}</td>
                            <td style="padding:8px 12px;text-align:right;">
                                <div style="background:var(--bg-hover);border-radius:3px;height:6px;"><div style="width:${capRec.toFixed(0)}%;background:${capRec>=100?'var(--green)':'var(--purple-light)'};height:100%;border-radius:3px;"></div></div>
                                <div style="font-size:10px;color:var(--text-dim);margin-top:2px;">${capRec.toFixed(0)}%</div>
                            </td>
                        </tr>`;
            }).join('')}
                    </tbody>
                </table>
                </div>
            </div>`;
}
