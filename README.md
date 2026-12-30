# Analytics 2

Sistema de gestão: vendas, estoque, financeiro, operações e métricas. Site estático no GitHub Pages, com dados no Supabase. Não precisa de instalação nem de compilação.

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Nome, Supabase, contexto da IA | `config.js` |
| Nome do aplicativo instalado | `manifest.json` |
| O HTML de uma tela | `telas/<nome>.html` |
| Cores e aparência | `css/` |
| Estrutura do banco e permissões | `banco/estrutura.sql` |
| Regras e cálculos | `js/`, conforme a lista abaixo |

## Publicar uma alteração

1. Rode `node ferramentas/nova-versao.js`. Sem isso, o navegador pode usar arquivos antigos.
2. Envie para a branch `main`.

## Testar no computador

Abrir o `index.html` com dois cliques não funciona, porque as telas são carregadas por endereço. Rode `python3 -m http.server` na pasta e abra `http://localhost:8000`.

## Banco e usuários

`banco/estrutura.sql` cria o banco inteiro, sem dados. Para um cliente novo, rode esse arquivo no SQL Editor de um projeto Supabase vazio e troque o `config.js`.

| Papel (`crm_usuarios.role`) | Acesso |
|---|---|
| `admin` | Tudo |
| `gestor_comercial` | Operação, sem financeiro. A venda dele não entra no caixa |
| `atendente` ou sem cadastro | Nada |

Para liberar um usuário: crie em Authentication > Users e depois rode no SQL Editor:

```sql
insert into crm_usuarios (id, nome, email, role)
select id, 'Nome', email, 'admin' from auth.users where email = 'email@exemplo.com';
```

## Regras do código

- Os arquivos compartilham o mesmo espaço global, porque os botões chamam funções pelo `onclick`. Não repita nome de função: a última carregada substitui a anterior.
- Arquivo novo precisa entrar no `index.html`, antes de `js/app.js`.
- O que roda na abertura fica em `js/app.js`.
- Use `Armazem` no lugar de `localStorage`. Ele separa os dados deste sistema dos outros da mesma conta do GitHub Pages.
- Nunca coloque chave secreta no repositório.

## Arquivos

### Base
| Arquivo | Função |
|---|---|
| `js/core/armazenamento.js` | Memória do navegador, separada por sistema |
| `js/core/marca.js` | Nome do sistema e usuário na tela |
| `js/core/telas.js` | Carrega as telas |
| `js/core/autenticacao.js` | Login, sessão e saída |
| `js/core/versao.js` | Aviso de nova versão e janela da conta |
| `js/core/inicio.js` | Valores iniciais de cada coleção e monitor de conexão |
| `js/core/navegacao.js` | Troca de abas, menu lateral e barra do celular |
| `js/core/utilitarios.js` | Funções de apoio usadas em todo o sistema |
| `js/core/backup.js` | Importar e exportar dados (JSON e CSV) |
| `js/core/banco.js` | Conexão com o Supabase: ler, salvar e carregar dados |
| `js/core/sincronizacao.js` | Estoque compartilhado, tempo real e atualização automática |
| `js/core/notificacoes.js` | Avisos do sino |

### Módulos
| Arquivo | Função |
|---|---|
| `js/modulos/cadastro.js` | Cadastro de cidades e anúncios |
| `js/modulos/lojas.js` | Cadastro de lojas |
| `js/modulos/produtos.js` | Cadastro e edição de produtos |
| `js/modulos/produtos-pdf.js` | PDF de produtos |
| `js/modulos/metricas.js` | Registro e análise de métricas de anúncio |
| `js/modulos/estoque.js` | Estoque e variações |
| `js/modulos/vendas.js` | Registro, edição e exclusão de vendas |
| `js/modulos/playbooks.js` | Playbooks de venda |
| `js/modulos/dashboard-detalhes.js` | Janelas de detalhe do painel (patrimônio e lucro) |
| `js/modulos/dashboard.js` | Painel principal |
| `js/modulos/projetos.js` | Projetos, estratégias e simulações |
| `js/modulos/lojas-gestao.js` | Gestão de cada loja |
| `js/modulos/prospeccoes.js` | Prospecção de produtos |
| `js/modulos/validacao.js` | Validação de produtos |
| `js/modulos/produto-detalhe.js` | Detalhe do produto em validação |
| `js/modulos/produtos-lojas.js` | Desempenho de produtos por loja |
| `js/modulos/validacao-fases.js` | Fases da validação |
| `js/modulos/precificacao.js` | Calculadora de preço |
| `js/modulos/simulador.js` | Simulador de meta, comparativo de lojas e evolução |
| `js/modulos/roce.js` | Retorno sobre o capital (ROCE) |
| `js/modulos/simulador-financeiro.js` | Simulador de empréstimo e de sócio |
| `js/modulos/metricas-importacao.js` | Importação de CSV do Facebook Ads e do Kommo |
| `js/modulos/simulador-meta.js` | Simulador de meta por produto |

### Financeiro
| Arquivo | Função |
|---|---|
| `js/financeiro/obrigacoes.js` | Obrigações a pagar e receber |
| `js/financeiro/financeiro.js` | Navegação e início do Financeiro |
| `js/financeiro/movimentacoes.js` | Entradas, saídas e transferências |
| `js/financeiro/caixas.js` | Contas e caixas, com cálculo de saldo |
| `js/financeiro/caixas-especiais.js` | Caixa pessoal e fundo de reserva |
| `js/financeiro/visao-geral.js` | Visão geral, DRE e vendas do mês |
| `js/financeiro/compras.js` | Próximas compras |
| `js/financeiro/plano-mensal.js` | Plano mensal |
| `js/financeiro/contas-mes.js` | Contas do mês |
| `js/financeiro/caixas-acoes.js` | Ações dentro de um caixa |
| `js/financeiro/emprestimos.js` | Empréstimos a clientes |
| `js/financeiro/cartoes.js` | Cartões, faturas e parcelas |

### Operações
| Arquivo | Função |
|---|---|
| `js/operacoes/lojas.js` | Lojas em Operações |
| `js/operacoes/laboratorio.js` | Laboratório |
| `js/operacoes/notas.js` | Bloco de notas |
| `js/operacoes/navegacao.js` | Sub-abas de Operações e Gestão |
| `js/operacoes/metas.js` | Metas e ações por negócio |
| `js/operacoes/checklists.js` | Checklists |
| `js/operacoes/mapa-fontes.js` | Mapa de fontes de renda |
| `js/operacoes/fornecedores.js` | Fornecedores |
| `js/operacoes/agenda.js` | Agenda |
| `js/operacoes/tarefas.js` | Tarefas e equipe |

### Inteligência
| Arquivo | Função |
|---|---|
| `js/inteligencia/assistente.js` | Configuração do assistente de IA |
| `js/inteligencia/central.js` | Central de Inteligência |
| `js/inteligencia/ceo.js` | CEO IA: ferramentas, prompt e conversa |
| `js/inteligencia/relatorio-financeiro.js` | Relatório financeiro usado pela IA |
