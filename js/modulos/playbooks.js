// Playbooks de venda

// ===== PLAYBOOKS =====
async function salvarPlaybook() {
    const nome = document.getElementById('pbNome').value.trim();
    if (!nome) { mostrarMensagem('mensagem-playbook', 'Digite o nome do playbook', 'error'); return; }

    const etapas = {};
    document.querySelectorAll('.pb-etapa-texto').forEach(el => {
        if (el.value.trim()) etapas[el.dataset.etapa] = el.value.trim();
    });

    const pb = {
        id: Date.now(),
        nome,
        produto: document.getElementById('pbProduto').value || '',
        descricao: document.getElementById('pbDescricao').value,
        etapas,
        metas: {
            saudacao:    parseFloat(document.getElementById('pbMetaEtapa2').value) || 70,
            qualificacao:parseFloat(document.getElementById('pbMetaEtapa3').value) || 70,
            apresentacao:parseFloat(document.getElementById('pbMetaEtapa4').value) || 60,
            oferta:      parseFloat(document.getElementById('pbMetaEtapa5').value) || 80,
            visita:      parseFloat(document.getElementById('pbMetaEtapa6').value) || 50,
            vendido:     parseFloat(document.getElementById('pbMetaEtapa7').value) || 30
        }
    };

    const playbooks = [...(_ler('playbooks') || []), pb];
    await _salvar('playbooks', playbooks);
    mostrarMensagem('mensagem-playbook', '✓ Playbook salvo!', 'success');
    limparPlaybook();
    atualizarListaPlaybooks();
}
function limparPlaybook() {
    document.getElementById('pbNome').value = '';
    document.getElementById('pbDescricao').value = '';
    document.querySelectorAll('.pb-etapa-texto').forEach(el => { el.value = ''; });
    ['pbMetaEtapa2','pbMetaEtapa3','pbMetaEtapa4','pbMetaEtapa5','pbMetaEtapa6','pbMetaEtapa7'].forEach(id => {
        document.getElementById(id).value = '';
    });
}
async function deletarPlaybook(id) {
    if (confirm('Deletar este playbook?')) {
        const playbooks = (_ler('playbooks') || []).filter(p => p.id !== id);
        await _salvar('playbooks', playbooks);
        atualizarListaPlaybooks();
    }
}
function atualizarListaPlaybooks() {
    const el = document.getElementById('lista-playbooks');
    if (!el) return;
    let playbooks = _ler('playbooks') || [];
    let produtos = _ler('produtos') || [];

    if (!playbooks.length) { el.innerHTML = '<div class="no-data">Nenhum playbook cadastrado</div>'; return; }

    const etapasNomes = ['Saudação','Qualificação','Apresentação','Oferta','Visita','Fechamento'];

    el.innerHTML = playbooks.map(pb => {
        const prod = produtos.find(p => p.id == pb.produto);
        const etapasHtml = etapasNomes.map(nome => {
            const texto = pb.etapas?.[nome];
            if (!texto) return '';
            return `<div style="margin-bottom:8px;">
                        <div style="font-size:11px;font-weight:600;color:var(--purple-light);">${nome}</div>
                        <div style="font-size:12px;color:var(--text-muted);background:var(--bg-surface);padding:6px 10px;border-radius:4px;border-left:2px solid var(--purple);">${texto}</div>
                    </div>`;
        }).join('');

        const metasHtml = pb.metas ? `
                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;">
                        ${Object.entries(pb.metas).map(([k,v]) =>
                    `<span style="background:rgba(59,130,246,0.1);color:var(--blue);padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;">${k}: ${v}%</span>`
                ).join('')}
                    </div>` : '';

        return `<div style="background:white;border:1px solid var(--border);border-radius:8px;padding:15px;margin-bottom:15px;">
                    <div style="display:flex;justify-content:space-between;align-items:start;margin-bottom:10px;">
                        <div>
                            <div style="font-size:16px;font-weight:600;color:var(--purple-light);">${pb.nome}</div>
                            ${prod ? `<div style="font-size:12px;color:#666;margin-top:2px;">📦 ${prod.nome}</div>` : ''}
                            ${pb.descricao ? `<div style="font-size:12px;color:#666;margin-top:4px;font-style:italic;">"${pb.descricao}"</div>` : ''}
                        </div>
                        <button class="btn-danger" style="padding:5px 10px;font-size:12px;" onclick="deletarPlaybook(${pb.id})">🗑️</button>
                    </div>
                    ${metasHtml}
                    ${etapasHtml ? `<div style="margin-top:12px;padding-top:12px;border-top:1px solid #f0f0f0;">${etapasHtml}</div>` : ''}
                </div>`;
    }).join('');
}
