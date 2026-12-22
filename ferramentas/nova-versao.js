// Sobe a versão no index.html. Uso: node ferramentas/nova-versao.js
const fs = require('fs');
const path = require('path');

const arquivo = path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(arquivo, 'utf8');
const atual = html.match(/APP_VERSION = '([^']+)'/)[1];

const d = new Date();
const hoje = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('.');
const seq = atual.startsWith(hoje) ? Number(atual.split('.')[3]) + 1 : 1;
const nova = hoje + '.' + String(seq).padStart(2, '0');

fs.writeFileSync(arquivo, html.split(atual).join(nova));
console.log(atual + ' -> ' + nova);
