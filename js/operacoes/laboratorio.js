// Laboratório

// ═══════════════════════════════════════════════════════════════
// OPERAÇÕES → LABORATÓRIO (Simulador · Validação · Projetos)
// ═══════════════════════════════════════════════════════════════
var _opLabAtivo = 'simulador'; // aba interna ativa
function _opRenderLaboratorio() {
    var el = document.getElementById('op-laboratorio-tab');
    if (!el) return;

    // Renderiza o esqueleto uma vez (mini-tabs + wrappers vazios)
    if (!el.querySelector('#op-lab-mini-tabs')) {
        el.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.20em;font-weight:700;margin-bottom:6px;">◆ OPERAÇÕES · LABORATÓRIO</div>' +
                    '<div style="font-size:22px;font-weight:800;color:var(--text-main);letter-spacing:-0.03em;">Simulações e experimentos</div>' +
                '</div>' +
            '</div>' +
            '<div id="op-lab-mini-tabs" style="display:flex;gap:6px;margin-bottom:16px;background:var(--bg-card);border:1px solid var(--border);border-radius:10px;padding:5px;">' +
                '<button data-lab="simulador" onclick="_opLabTrocar(\'simulador\')" style="flex:1;background:transparent;border:none;color:var(--text-muted);padding:8px 12px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;"><span style="width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,rgba(59,130,246,0.30),rgba(59,130,246,0.10));border:1px solid rgba(59,130,246,0.30);color:#60a5fa;display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-6px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg></span>Simulador</button>' +
                '<button data-lab="validacao" onclick="_opLabTrocar(\'validacao\')" style="flex:1;background:transparent;border:none;color:var(--text-muted);padding:8px 12px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;"><span style="width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,rgba(59,130,246,0.30),rgba(59,130,246,0.10));border:1px solid rgba(59,130,246,0.30);color:#60a5fa;display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-6px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/></svg></span>Validação</button>' +
                '<button data-lab="projetos" onclick="_opLabTrocar(\'projetos\')" style="flex:1;background:transparent;border:none;color:var(--text-muted);padding:8px 12px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;"><span style="width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,rgba(59,130,246,0.30),rgba(59,130,246,0.10));border:1px solid rgba(59,130,246,0.30);color:#60a5fa;display:inline-flex;align-items:center;justify-content:center;margin-right:6px;vertical-align:-6px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg></span>Projetos</button>' +
            '</div>' +
            '<div id="op-lab-wrap"></div>';
    }
    _opLabTrocar(_opLabAtivo || 'simulador');
}
function _opLabTrocar(aba) {
    _opLabAtivo = aba;
    // Atualiza estilo dos mini-tabs
    document.querySelectorAll('#op-lab-mini-tabs [data-lab]').forEach(function(btn){
        var ativo = btn.dataset.lab === aba;
        btn.style.background = ativo ? 'var(--purple-light)' : 'transparent';
        btn.style.color = ativo ? '#fff' : 'var(--text-muted)';
    });

    var wrap = document.getElementById('op-lab-wrap');
    if (!wrap) return;

    // Mover o container correto pra dentro do wrap
    var containerId = { simulador: 'simulador', validacao: 'gs-validacao', projetos: 'gs-projetos' }[aba];
    var orig = document.getElementById(containerId);
    if (orig && orig.parentElement !== wrap) {
        wrap.appendChild(orig);
    }
    if (orig) orig.style.display = 'block';

    // Chamar função de renderização apropriada
    try {
        if (aba === 'simulador' && typeof calcularSimulador === 'function') {
            calcularSimulador();
            if (typeof renderEvolucao === 'function') renderEvolucao();
            if (typeof renderComparativoLojas === 'function') renderComparativoLojas();
        } else if (aba === 'validacao' && typeof renderValidacao === 'function') {
            renderValidacao();
        } else if (aba === 'projetos' && typeof renderProjetos === 'function') {
            renderProjetos();
        }
    } catch(e) { console.warn('[Lab]', aba, e); }
}
