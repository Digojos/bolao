# World Cup Pool MVP

Aplicacao de bolao da Copa do Mundo com autenticao, cadastro de palpites, importacao por planilha, resultados reais por admin e ranking.

## Stack

- Frontend: React + Vite + TypeScript
- Backend: Node.js + Express + TypeScript
- Banco: PostgreSQL + Prisma ORM

## Funcionalidades Implementadas

- Login com email e senha
- Registro com nome, email, senha e confirmacao
- Cadastro de palpites por formulario
- Download de template para preenchimento em CSV e XLSX
- Importacao de palpites em CSV e XLSX
- Painel admin para preencher placares reais
- Ranking ordenado por pontos e criterios de desempate
- Pontuacao persistida em banco:
  - total por jogador
  - por rodada ou fase
  - por palpite
- Recalculo automatico ao atualizar resultados reais

## Regra De Pontuacao

- 5 pontos para placar exato
- 2 pontos para acertar vencedor ou empate sem acertar placar exato
- 0 pontos para erro do resultado

## Entidades Do Banco

- User
- Match
- Prediction
- UserScore
- UserRoundScore
- AuditLog
- Enums: Role e MatchPhase

## Estrutura Do Projeto

- frontend
- backend

## Pre Requisitos

- Node.js 20 ou superior
- PostgreSQL 14 ou superior

## Setup Rapido

### 1) Configurar ambiente

No backend, copiar backend/.env.example para backend/.env e ajustar:

- DATABASE_URL
- JWT_SECRET
- PORT (opcional)

No frontend, copiar frontend/.env.example para frontend/.env e ajustar:

- VITE_API_URL

### 2) Subir backend

Executar na pasta backend:

```bash
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run dev
```

API local em http://localhost:3333

Documentacao Swagger:

- UI: http://localhost:3333/docs
- OpenAPI JSON: http://localhost:3333/docs.json

### 3) Subir frontend

Executar na pasta frontend:

```bash
npm install
npm run dev
```

Frontend local em http://localhost:5173

## Fluxo Inicial Recomendado

1. Registrar o primeiro usuario. Ele sera ADMIN automaticamente.
2. Cadastrar partidas pelo endpoint de admin.
3. Jogadores cadastram palpites.
4. Admin informa resultados reais.
5. Sistema recalcula e persiste pontuacao.
6. Ranking exibe pontos e ordem atualizada.

## Endpoints Principais

- POST /auth/register
- POST /auth/login
- GET /auth/me
- GET /matches
- POST /matches
- PUT /matches/:matchId/result
- GET /predictions
- POST /predictions/bulk
- POST /predictions/import
- GET /predictions/template/csv
- GET /predictions/template/xlsx
- GET /ranking

## Swagger

Com o backend rodando, acesse:

- /docs para a interface Swagger UI
- /docs.json para o documento OpenAPI em JSON

## Notas De Migrations

- Sempre que houver alteracao no arquivo schema Prisma:
  1. gerar migration nova
  2. rodar prisma generate
- Exemplo:

```bash
npm run prisma:migrate -- --name nome-da-migration
npm run prisma:generate
```

## Documentacao De Desenvolvimento

Guia completo para criar entidade nova e controller nova:

- DOCUMENTATION.md

## Proximos Passos Sugeridos

- Seed de jogos oficiais da Copa
- Endpoint para detalhamento de pontos por rodada
- Simulador de mata mata
- Pontuacao de campeao, vice e terceiro
- Testes automatizados de integracao
