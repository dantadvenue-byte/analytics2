// Funções de apoio usadas em todo o sistema

// 2026.12.07.01: funções auxiliares GLOBAIS (antes ficavam dentro do bloco de login e os botões do Financeiro quebravam)
// 2026.12.06.01 — data de HOJE no horário do aparelho (antes: horário de Londres -> depois das 21h virava o dia seguinte)
function _hojeLocal(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
// loja do produto pelo código OU pelo nome (alguns produtos antigos guardaram o nome da loja)
function _lojaIdDoProduto(p) {
    const v = p && (p.loja != null && p.loja !== '' ? p.loja : p.lojaId);
    if (v == null || v === '') return '';
    const lojas = (typeof _ler === 'function' ? _ler('lojas') : null) || [];
    const l = lojas.find(x => String(x.id) === String(v)) || lojas.find(x => x.nome && String(x.nome).trim().toLowerCase() === String(v).trim().toLowerCase());
    return l ? String(l.id) : String(v);
}

// ===== UTILS =====
function atualizarSelects() {
    let config   = _ler('config') || { anuncios: [], cidades: [] };
    let lojas    = _ler('lojas')    || [];
    let produtos = _ler('produtos') || [];

    const lojaNames    = lojas.slice().sort((a, b) => (a.ativo === false) - (b.ativo === false)).map(l => ({ id: l.id, nome: l.nome + (l.ativo === false ? ' (desativada)' : '') })); // 2026.12.11
    const produtoNames = produtos.map(p => p.nome);

    atualizarSelectComId('prodLoja', lojaNames);
    atualizarSelectComId('metricaLoja', lojaNames);
    atualizarSelect('metricaProduto', produtoNames);
    atualizarSelect('metricaAnuncio', config.anuncios || []);
    atualizarSelectVendas();

    // select de produto nos playbooks
    const pbProd = document.getElementById('pbProduto');
    if (pbProd) {
        const val = pbProd.value;
        pbProd.innerHTML = '<option value="">-- Nenhum (geral) --</option>';
        produtos.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.nome;
            pbProd.appendChild(opt);
        });
        if (val) pbProd.value = val;
    }
}

function atualizarSelectComId(id, opcoes) {
    const select = document.getElementById(id);
    if (!select) return;
    const selecionado = select.value;
    select.innerHTML = '<option value="">-- Selecione --</option>';
    opcoes.forEach(opcao => {
        const option = document.createElement('option');
        option.value = opcao.id;
        option.textContent = opcao.nome;
        select.appendChild(option);
    });
    // manter selecionado ou auto-selecionar se só tem uma opção
    if (selecionado && opcoes.find(o => o.id == selecionado)) {
        select.value = selecionado;
    } else if (opcoes.length === 1) {
        select.value = opcoes[0].id;
    }
}

function atualizarSelect(id, opcoes) {
    const select = document.getElementById(id);
    if (!select) return;
    const selecionado = select.value;
    select.innerHTML = '';
    opcoes.forEach(opcao => {
        const option = document.createElement('option');
        option.value = opcao;
        option.textContent = opcao;
        select.appendChild(option);
    });
    if (selecionado) select.value = selecionado;
}

function mostrarMensagem(id, texto, tipo) {
    const elemento = document.getElementById(id);
    if (!elemento) return;
    elemento.innerHTML = texto;
    elemento.className = tipo === 'success' ? 'success-message' : tipo === 'error' ? 'error-message' : 'warning-message';
    elemento.style.display = 'block';
    setTimeout(() => { elemento.style.display = 'none'; }, 3000);
}
function _esc(s) {
    return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function _fmt(v) {
    if (!v && v !== 0) return '0';
    const abs = Math.abs(v);
    const prefix = v < 0 ? '-' : '';
    if (abs >= 1000000) return prefix + (abs/1000000).toFixed(1) + 'M';
    if (abs >= 1000)    return prefix + (abs/1000).toFixed(1) + 'k';
    return prefix + abs.toFixed(0);
}
// ═══════════════════════════════════════════════════
// AÇÕES DO CAIXA — Editar, Mov Rápida, Empréstimo, Painel
// ═══════════════════════════════════════════════════

function _modalBase(id, titulo, conteudo, botoes) {
    document.getElementById(id)?.remove();
    const m = document.createElement('div');
    m.id = id;
    m.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:16px;';
    m.innerHTML = `<div style="background:var(--bg-card);border:1px solid var(--border);border-radius:16px;padding:24px;width:100%;max-width:560px;max-height:90vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px;">
                    <div style="font-size:15px;font-weight:800;color:var(--text-main);">${titulo}</div>
                    <button onclick="document.getElementById('${id}').remove()" class="btn-danger" style="padding:4px 9px;font-size:12px;">✕</button>
                </div>
                ${conteudo}
                <div style="display:flex;gap:8px;margin-top:16px;">${botoes}</div>
            </div>`;
    document.body.appendChild(m);
}
