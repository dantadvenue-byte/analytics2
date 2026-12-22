// Fornecedores

function renderFornecedores() {
    var el      = document.getElementById('forn-lista');
    if (!el) return;
    var forns   = _ler('fornecedores') || [];
    var compras = _ler('forn-compras') || [];
    var busca   = (document.getElementById('forn-busca')?.value || '').toLowerCase();
    var cat     = document.getElementById('forn-filtro-cat')?.value || '';
    var lista   = forns.filter(function(f) {
        if (busca && !f.nome.toLowerCase().includes(busca) && !(f.contato||'').toLowerCase().includes(busca)) return false;
        if (cat && f.categoria !== cat) return false;
        return true;
    });
    if (!lista.length) {
        el.innerHTML = '<div style="text-align:center;padding:60px 20px;color:var(--text-dim);"><div style="font-size:48px;margin-bottom:12px;">🏭</div><div style="font-size:15px;font-weight:700;color:var(--text-muted);margin-bottom:6px;">Nenhum fornecedor cadastrado</div><button onclick="abrirFormFornecedor()" class="btn-primary" style="margin-top:12px;">+ Adicionar Fornecedor</button></div>';
        return;
    }
    var catLabel = { produto:'📦 Produto', servico:'🔧 Serviço', logistica:'🚚 Logística', marketing:'📢 Marketing', outro:'📁 Outro' };
    el.innerHTML = '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;">' +
    lista.map(function(f) {
        var fComps = compras.filter(function(c){ return c.fornecedorId === f.id; });
        var totalGasto = fComps.reduce(function(s,c){ return s+(c.valor||0); }, 0);
        var ultima = fComps.sort(function(a,b){ return b.data.localeCompare(a.data); })[0];
        return '<div style="background:var(--bg-surface);border:1px solid var(--border);border-radius:12px;padding:16px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">' +
                '<div>' +
                    '<div style="font-size:15px;font-weight:700;color:var(--text-main);">🏭 ' + f.nome + '</div>' +
                    '<div style="font-size:11px;color:var(--text-dim);margin-top:2px;">' + (catLabel[f.categoria]||'📁') + (f.prazoEntrega ? ' · ' + f.prazoEntrega + 'd p/ entregar' : '') + '</div>' +
                '</div>' +
                '<div style="display:flex;gap:5px;">' +
                    '<button onclick="abrirFormCompraForn(' + f.id + ')" style="background:rgba(16,185,129,0.1);border:1px solid rgba(16,185,129,0.3);color:var(--green);padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11px;font-weight:700;font-family:inherit;">+ Compra</button>' +
                    '<button onclick="abrirFormFornecedor(' + f.id + ')" style="background:none;border:1px solid var(--border);color:var(--text-muted);padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11px;">✏️</button>' +
                    '<button onclick="deletarFornecedor(' + f.id + ')" style="background:none;border:1px solid rgba(244,63,94,0.3);color:var(--red);padding:4px 8px;border-radius:6px;cursor:pointer;font-size:11px;">🗑️</button>' +
                '</div>' +
            '</div>' +
            (f.contato ? '<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px;">📞 ' + f.contato + '</div>' : '') +
            (f.site ? '<div style="font-size:12px;color:var(--blue);margin-bottom:8px;">🌐 ' + f.site + '</div>' : '') +
            (f.obs ? '<div style="font-size:11px;color:var(--text-dim);background:var(--bg-hover);border-radius:6px;padding:6px 8px;margin-bottom:8px;">' + f.obs + '</div>' : '') +
            '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px;">' +
                '<div style="text-align:center;background:var(--bg-hover);border-radius:7px;padding:7px;"><div style="font-size:9px;color:var(--text-dim);">Compras</div><div style="font-size:14px;font-weight:800;color:var(--blue);">' + fComps.length + '</div></div>' +
                '<div style="text-align:center;background:var(--bg-hover);border-radius:7px;padding:7px;"><div style="font-size:9px;color:var(--text-dim);">Total gasto</div><div style="font-size:13px;font-weight:800;color:#ffc107;">R$ ' + totalGasto.toFixed(0) + '</div></div>' +
                '<div style="text-align:center;background:var(--bg-hover);border-radius:7px;padding:7px;"><div style="font-size:9px;color:var(--text-dim);">Última compra</div><div style="font-size:11px;font-weight:700;color:var(--text-muted);">' + (ultima ? ultima.data : '—') + '</div></div>' +
            '</div>' +
            (fComps.length ? '<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;"><div style="font-size:10px;color:var(--text-dim);text-transform:uppercase;font-weight:700;margin-bottom:5px;">Últimas compras</div>' +
                fComps.slice(-3).reverse().map(function(c){ return '<div style="display:flex;justify-content:space-between;font-size:11px;padding:3px 0;border-bottom:1px solid var(--border);"><span style="color:var(--text-muted);">' + c.data + (c.descricao ? ' · ' + c.descricao : '') + '</span><span style="color:var(--blue);font-weight:700;">R$ ' + (c.valor||0).toFixed(0) + '</span></div>'; }).join('') +
            '</div>' : '') +
        '</div>';
    }).join('') + '</div>';
}
function abrirFormFornecedor(editId) {
    var forns = _ler('fornecedores') || [];
    var f     = editId ? forns.find(function(x){ return x.id===editId; }) : null;
    _modalBase('modal-forn', (f?'✏️ Editar':'🏭 Novo') + ' Fornecedor',
        '<div class="form-group"><label>Nome *</label>' +
        '<input type="text" id="fn-nome" value="' + (f?f.nome:'') + '" placeholder="Ex: Fornecedor ABC" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Categoria</label>' +
        '<select id="fn-cat" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
        '<option value="produto"' + (f&&f.categoria==='produto'?' selected':'') + '>📦 Produto</option>' +
        '<option value="servico"' + (f&&f.categoria==='servico'?' selected':'') + '>🔧 Serviço</option>' +
        '<option value="logistica"' + (f&&f.categoria==='logistica'?' selected':'') + '>🚚 Logística</option>' +
        '<option value="marketing"' + (f&&f.categoria==='marketing'?' selected':'') + '>📢 Marketing</option>' +
        '<option value="outro"' + (f&&f.categoria==='outro'?' selected':'') + '>📁 Outro</option>' +
        '</select></div>' +
        '<div class="form-group"><label>Prazo de entrega (dias)</label>' +
        '<input type="number" id="fn-prazo" value="' + (f&&f.prazoEntrega?f.prazoEntrega:'') + '" placeholder="Ex: 7" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div></div>' +
        '<div class="form-group"><label>Contato (WhatsApp / telefone)</label>' +
        '<input type="text" id="fn-contato" value="' + (f&&f.contato?f.contato:'') + '" placeholder="(91) 99999-9999" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Site / Instagram</label>' +
        '<input type="text" id="fn-site" value="' + (f&&f.site?f.site:'') + '" placeholder="https://..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Observações</label>' +
        '<textarea id="fn-obs" placeholder="Condições de pagamento, qualidade, notas..." style="width:100%;min-height:60px;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;font-size:12px;resize:vertical;">' + (f&&f.obs?f.obs:'') + '</textarea></div>',
        '<button onclick="salvarFornecedor(' + (editId||'null') + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Salvar</button>' +
        '<button onclick="document.getElementById(\x27modal-forn\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
}
async function salvarFornecedor(editId) {
    var nome  = document.getElementById('fn-nome')?.value.trim();
    var cat   = document.getElementById('fn-cat')?.value;
    var prazo = parseInt(document.getElementById('fn-prazo')?.value)||0;
    var cont  = document.getElementById('fn-contato')?.value.trim()||'';
    var site  = document.getElementById('fn-site')?.value.trim()||'';
    var obs   = document.getElementById('fn-obs')?.value.trim()||'';
    if (!nome) { alert('Informe o nome'); return; }
    var forns = _ler('fornecedores') || [];
    if (editId) {
        var idx = forns.findIndex(function(f){ return f.id===editId; });
        if (idx>=0) Object.assign(forns[idx], { nome, categoria:cat, prazoEntrega:prazo, contato:cont, site, obs });
    } else {
        forns.push({ id: Date.now()+Math.floor(Math.random()*1000), nome, categoria:cat, prazoEntrega:prazo, contato:cont, site, obs, criadoEm: new Date().toISOString() });
    }
    await _salvar('fornecedores', forns);
    document.getElementById('modal-forn')?.remove();
    renderFornecedores();
}
async function deletarFornecedor(id) {
    if (!confirm('Excluir este fornecedor?')) return;
    await _salvar('fornecedores', (_ler('fornecedores')||[]).filter(function(f){ return f.id!==id; }));
    renderFornecedores();
}
function abrirFormCompraForn(fornId) {
    var forns = _ler('fornecedores') || [];
    var f     = forns.find(function(x){ return x.id===fornId; });
    _modalBase('modal-forn-compra', '🛒 Registrar Compra — ' + (f?f.nome:''),
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">' +
        '<div class="form-group"><label>Valor (R$) *</label>' +
        '<input type="number" id="fc-valor" placeholder="0,00" step="0.01" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Data *</label>' +
        '<input type="date" id="fc-data" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div></div>' +
        '<div class="form-group"><label>Descrição</label>' +
        '<input type="text" id="fc-desc" placeholder="Ex: 10 unidades do produto X" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>' +
        '<div class="form-group"><label>Prazo de entrega</label>' +
        '<input type="date" id="fc-prazo" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;"></div>',
        '<button onclick="salvarCompraForn(' + fornId + ')" class="btn-primary" style="flex:1;padding:10px;">💾 Registrar</button>' +
        '<button onclick="document.getElementById(\x27modal-forn-compra\x27).remove()" class="btn-secondary" style="padding:10px 16px;">Cancelar</button>'
    );
    setTimeout(function(){ var d=document.getElementById('fc-data'); if(d) d.value=_hojeLocal(); }, 50);
}
async function salvarCompraForn(fornId) {
    var valor = parseFloat(document.getElementById('fc-valor')?.value)||0;
    var data  = document.getElementById('fc-data')?.value;
    var desc  = document.getElementById('fc-desc')?.value.trim()||'';
    var prazo = document.getElementById('fc-prazo')?.value||'';
    if (!valor||!data) { alert('Preencha valor e data'); return; }
    var comps = _ler('forn-compras') || [];
    comps.push({ id: Date.now()+Math.floor(Math.random()*1000), fornecedorId:fornId, valor, data, descricao:desc, prazoEntrega:prazo, criadoEm: new Date().toISOString() });
    await _salvar('forn-compras', comps);
    document.getElementById('modal-forn-compra')?.remove();
    renderFornecedores();
}
