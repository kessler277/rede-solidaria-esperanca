# Rede Solidária Esperança

Sistema de Gestão de Doações desenvolvido para o Projeto Integrador de Extensão II (PIE II) do curso de Análise e Desenvolvimento de Sistemas.

## Objetivo

Auxiliar a ONG no gerenciamento de doadores, beneficiários, doações, estoque e distribuição de alimentos.

## Tecnologias utilizadas

- HTML, CSS e JavaScript
- Vite+
- Node.js
- Express
- MySQL
- JWT
- Bcrypt

## Funcionalidades

- Login e autenticação de usuários.
- Painel administrativo com indicadores.
- Cadastro, edição e exclusão de doadores.
- Gerenciamento de beneficiários.
- Cadastro de categorias e produtos.
- Registro de doações com múltiplos itens.
- Atualização automática do estoque.
- Registro e histórico de entregas.
- Proteção contra estoque negativo.
- Rotas de gerenciamento protegidas por JWT.

## Como executar

### 1. Clonar o repositório

```bash
git clone https://github.com/kessler277/rede-solidaria-esperanca.git
cd rede-solidaria-esperanca
```

### 2. Instalar as dependências

Com Node.js e NPM instalados:

```bash
npm install
```

### 3. Configurar o banco de dados

Com o MySQL 8 instalado e em execução, abra o cliente MySQL a partir da pasta do projeto e execute, em uma instalação nova:

```sql
SOURCE database/schema.sql;
```

### 4. Configurar as variáveis de ambiente

Copie o arquivo .env.example para .env.

Preencha DB_PASSWORD com a senha do seu MySQL e JWT_SECRET com uma chave aleatória.

Para gerar uma chave:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 5. Criar o usuário de demonstração

```bash
node --env-file=.env server/seed.js
```

### 6. Iniciar o backend

```bash
npm run api
```

### 7. Iniciar o frontend em outro terminal

```bash
npm run dev
```

Acesse http://localhost:5173

No PowerShell do Windows, caso o npm seja bloqueado, utilize npm.cmd no lugar de npm.

## Usuário de demonstração

- E-mail: admin@esperanca.com
- Senha: Esperanca123!

Credenciais destinadas exclusivamente à demonstração acadêmica local.

## Compilação

```bash
npm run build
```

## Melhorias futuras

- Edição e cancelamento de doações e entregas.
- Relatórios gerenciais em PDF.
- Validação completa de CPF.
- Controle de permissões por perfil de usuário.
- Prevenção de produtos duplicados.
- Aprimoramento da responsividade em dispositivos móveis.

## Projeto acadêmico

PIE II - Análise e Desenvolvimento de Sistemas - UNIMAR.
