# Rede Solidária Esperança

Projeto Integrador Extensionista II - Atividade 1.

Estrutura inicial do sistema de gestão de doações da ONG Rede Solidária Esperança. Nesta etapa, a página consulta a API e mostra seu status e a data e hora da resposta.

## Como executar

É necessário ter o Node.js (22.12 ou superior) instalado.

1. Instale as dependências com `npm install`.
2. Crie o arquivo `.env` copiando o conteúdo de `.env.example` (porta 3000).
3. Em um terminal, execute `npm run api`.
4. Em outro terminal, execute `npm run dev`.
5. Abra http://localhost:5173 no navegador.

A rota GET `/api/health` retorna o status da API e o horário da resposta.
