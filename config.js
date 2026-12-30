// Único arquivo que muda de um cliente para outro.
window.CONFIG = {
    // Identificador curto, sem espaço. Separa login, dados e cache no navegador.
    // Não mude depois que o sistema estiver em uso.
    id: 'analytics2',

    // Nome que aparece nas telas e nos PDFs (o nome do aplicativo fica no manifest.json)
    nome: 'Analytics 2',

    // Supabase > Project Settings > API Keys. Use só a chave pública (publishable).
    // Nunca coloque aqui a chave secreta (secret / service_role).
    supabase: {
        url: 'https://phtduzbmmeiwdetmutrl.supabase.co',
        chavePublica: 'sb_publishable_70AfSR3Kj_g-ZwNMt_vJkg_q_xpqGlW'
    },

    // true só quando houver um CRM ligado ao mesmo banco. Mostra os campos marcados com data-crm.
    crm: false,

    // Contexto que os agentes de IA recebem. Ex.: 'Duas lojas de móveis em Recife.'
    // Não coloque dados pessoais: este arquivo é público.
    ia: {
        contextoNegocio: ''
    }
};
