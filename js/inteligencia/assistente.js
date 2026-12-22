// Configuração do assistente de IA








// ═══════════════════════════════════════════════════════════════
// ASSISTENTE IA — Análise financeira via Claude API
// ═══════════════════════════════════════════════════════════════
var _asstConversaAtiva = null; // id da conversa atual
function _asstLerConfig() {
    var cfgs = _ler('assistente-config') || {};
    return cfgs['main'] || {};
}
async function _asstSalvarConfig(cfg) {
    var cfgs = _ler('assistente-config') || {};
    cfgs['main'] = { ...cfg, atualizadoEm: new Date().toISOString() };
    await _salvar('assistente-config', cfgs);
}
function _asstLerConversas() {
    return _ler('assistente-conversas') || [];
}
function renderAssistente() {
    // NOVA implementação: Central de Inteligência
    // A antiga renderização virou "modo legacy" e não é mais usada por padrão
    if (typeof renderCentralInteligencia === 'function') {
        return renderCentralInteligencia();
    }
    // fallback (não deve entrar aqui)
    var el = document.getElementById('assistente-container');
    if (el) el.innerHTML = '<div style="padding:40px;text-align:center;color:var(--text-dim);">Carregando...</div>';
}
function _asstRenderSetup() {
    return '<div style="max-width:520px;margin:60px auto;background:var(--bg-card);border:1px solid var(--border);border-radius:14px;padding:28px;">' +
        '<div style="font-size:10px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.20em;font-weight:700;margin-bottom:6px;">◆ ASSISTENTE IA · SETUP</div>' +
        '<div style="font-size:22px;font-weight:800;color:var(--text-main);letter-spacing:-0.03em;margin-bottom:18px;">Configure sua API key</div>' +

        '<div style="background:rgba(59,130,246,0.05);border:1px solid rgba(59,130,246,0.20);border-radius:10px;padding:12px 14px;margin-bottom:18px;font-size:12px;color:var(--text-muted);line-height:1.6;">' +
            '<strong style="color:#60a5fa;">Como conseguir:</strong><br>' +
            '1. Vai em <a href="https://console.anthropic.com" target="_blank" style="color:#60a5fa;">console.anthropic.com</a><br>' +
            '2. Faz login → clica em <strong>API Keys</strong> no menu esquerdo<br>' +
            '3. Clica em <strong>Create Key</strong>, copia a chave (começa com <code>sk-ant-...</code>)<br>' +
            '4. Vai em <strong>Billing</strong> e coloca crédito (mínimo $5)<br>' +
        '</div>' +

        '<div class="form-group" style="margin-bottom:16px;"><label>API Key</label>' +
            '<input type="password" id="asst-key-input" placeholder="sk-ant-api03-..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:12px;border-radius:8px;font-family:JetBrains Mono,monospace;font-size:12px;">' +
        '</div>' +

        '<button onclick="_asstSalvarKey()" style="width:100%;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:12px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar e começar</button>' +

        '<div style="font-size:10px;color:var(--text-dim);margin-top:12px;text-align:center;">Sua chave é salva só no seu Supabase, ninguém mais vê.</div>' +
    '</div>';
}
async function _asstSalvarKey() {
    var key = document.getElementById('asst-key-input').value.trim();
    if (!key || !key.startsWith('sk-ant-')) {
        alert('Chave inválida. Deve começar com "sk-ant-".');
        return;
    }
    try {
        await _asstSalvarConfig({ apiKey: key });
        renderAssistente();
    } catch(err) { alert('Erro: ' + err.message); }
}
function _asstAbrirConfig() {
    var cfg = _asstLerConfig();
    var prev = document.getElementById('asst-cfg-modal');
    if (prev) prev.remove();

    var modal = document.createElement('div');
    modal.id = 'asst-cfg-modal';
    modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.75);backdrop-filter:blur(8px);display:flex;align-items:flex-start;justify-content:center;padding:24px 16px;overflow-y:auto;';
    modal.innerHTML =
        '<div style="background:linear-gradient(180deg, rgba(28,28,58,0.95), rgba(19,19,38,0.95));border:1px solid rgba(139,92,246,0.30);border-radius:18px;padding:22px;width:100%;max-width:460px;margin:auto;">' +
            '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:16px;">' +
                '<div>' +
                    '<div style="font-size:11px;color:#a78bfa;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;margin-bottom:4px;">◆ CONFIGURAÇÕES</div>' +
                    '<div style="font-size:18px;font-weight:800;color:#fff;">Assistente IA</div>' +
                '</div>' +
                '<button onclick="document.getElementById(\'asst-cfg-modal\').remove()" style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);color:#b4b4cc;width:34px;height:34px;border-radius:10px;cursor:pointer;font-size:16px;">✕</button>' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:14px;"><label>API Key</label>' +
                '<input type="password" id="asst-cfg-key" value="' + _esc(cfg.apiKey || '') + '" placeholder="sk-ant-..." style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:JetBrains Mono,monospace;font-size:12px;">' +
            '</div>' +

            '<div class="form-group" style="margin-bottom:16px;"><label>Modelo</label>' +
                '<select id="asst-cfg-model" style="width:100%;background:var(--bg-surface);border:1px solid var(--border);color:var(--text-main);padding:10px;border-radius:8px;font-family:inherit;">' +
                    '<option value="claude-haiku-4-5-20251001"' + (cfg.model === 'claude-haiku-4-5-20251001' || !cfg.model ? ' selected' : '') + '>Claude Haiku 4.5 (rápido e barato ~R$0,10/análise)</option>' +
                    '<option value="claude-sonnet-4-6"' + (cfg.model === 'claude-sonnet-4-6' ? ' selected' : '') + '>Claude Sonnet 4.6 (mais inteligente ~R$1/análise)</option>' +
                '</select>' +
            '</div>' +

            '<div style="display:flex;gap:8px;">' +
                '<button onclick="document.getElementById(\'asst-cfg-modal\').remove()" style="flex:1;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.10);color:#b4b4cc;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:600;">Cancelar</button>' +
                '<button onclick="_asstSalvarCfgModal()" style="flex:2;background:linear-gradient(135deg,#8b5cf6,#3b82f6);border:none;color:#fff;padding:11px;border-radius:9px;cursor:pointer;font-family:inherit;font-size:13px;font-weight:700;">Salvar</button>' +
            '</div>' +
        '</div>';
    modal.addEventListener('click', function(e){ if (e.target === modal) modal.remove(); });
    document.body.appendChild(modal);
}
async function _asstSalvarCfgModal() {
    var key = document.getElementById('asst-cfg-key').value.trim();
    var model = document.getElementById('asst-cfg-model').value;
    if (!key || !key.startsWith('sk-ant-')) { alert('Chave inválida'); return; }
    try {
        await _asstSalvarConfig({ apiKey: key, model: model });
        document.getElementById('asst-cfg-modal')?.remove();
        renderAssistente();
    } catch(err) { alert('Erro: ' + err.message); }
}
