# DOCUMENTATION

Guia oficial para desenvolvimento no backend com arquitetura classica:

- routes: apenas mapeamento HTTP e middlewares
- controllers: camada req/res
- services: regras de negocio
- repositories: acesso a dados (Prisma)

## Estrutura Atual

- backend/src/app.ts: configura o Express e registra rotas
- backend/src/index.ts: sobe o servidor
- backend/prisma/schema.prisma: models e enums do banco
- backend/src/modules/<modulo>:
  - <modulo>.routes.ts
  - controllers/
  - services/
  - repositories/

Boilerplate pronto para novos modulos:

- backend/src/modules/_template

## Fluxo Completo Para Criar Entidade + Modulo

Exemplo: entidade SpecialBet e modulo special-bets.

### Passo 1 - Criar a entidade no Prisma

Editar backend/prisma/schema.prisma.

```prisma
model SpecialBet {
  id        String   @id @default(cuid())
  userId    String
  type      String
  team      String
  points    Int      @default(0)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}
```

### Passo 2 - Gerar migration e client

Executar na pasta backend:

```bash
npm run prisma:migrate -- --name add-special-bet
npm run prisma:generate
```

### Passo 3 - Criar estrutura do modulo

Criar pastas e arquivo:

- backend/src/modules/special-bets/repositories/special-bets.repository.ts
- backend/src/modules/special-bets/services/special-bets.service.ts
- backend/src/modules/special-bets/controllers/special-bets.controller.ts
- backend/src/modules/special-bets/special-bets.routes.ts

Opcao rapida: copiar o boilerplate em backend/src/modules/_template e renomear arquivos.

### Passo 4 - Criar repository

Responsabilidade: apenas acesso ao banco.

```ts
import { prisma } from "../../../lib/prisma";

export const specialBetsRepository = {
  listByUser(userId: string) {
    return prisma.specialBet.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  },

  create(data: { userId: string; type: string; team: string }) {
    return prisma.specialBet.create({ data });
  },
};
```

### Passo 5 - Criar service

Responsabilidade: regra de negocio e orquestracao.

```ts
import { specialBetsRepository } from "../repositories/special-bets.repository";

export const specialBetsService = {
  listByUser(userId: string) {
    return specialBetsRepository.listByUser(userId);
  },

  create(userId: string, input: { type: string; team: string }) {
    return specialBetsRepository.create({ userId, ...input });
  },
};
```

### Passo 6 - Criar controller

Responsabilidade: valida req, chama service e responde HTTP.

```ts
import type { Request, Response } from "express";
import { z } from "zod";
import { specialBetsService } from "../services/special-bets.service";

const createSchema = z.object({
  type: z.string().min(1),
  team: z.string().min(2),
});

export const specialBetsController = {
  async list(req: Request, res: Response) {
    const data = await specialBetsService.listByUser(req.user!.userId);
    return res.json({ data });
  },

  async create(req: Request, res: Response) {
    const payload = createSchema.parse(req.body);
    const item = await specialBetsService.create(req.user!.userId, payload);
    return res.status(201).json({ item });
  },
};
```

### Passo 7 - Criar routes

Responsabilidade: mapear endpoint para controller + middleware.

```ts
import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { specialBetsController } from "./controllers/special-bets.controller";

export const specialBetsRouter = Router();

specialBetsRouter.get("/", requireAuth, specialBetsController.list);
specialBetsRouter.post("/", requireAuth, specialBetsController.create);
```

### Passo 8 - Registrar rota no app

Editar backend/src/app.ts:

```ts
import { specialBetsRouter } from "./modules/special-bets/special-bets.routes";

app.use("/special-bets", specialBetsRouter);
```

### Passo 9 - Validar

Executar na pasta backend:

```bash
npm run build
npm run test
```

## Regras De Camada (Obrigatorio)

- Routes nao acessam banco e nao contem regra de negocio.
- Controllers nao acessam Prisma direto.
- Services nao usam req/res de Express.
- Repositories nao conhecem HTTP.

## Quando A Entidade Afeta Ranking/Pontuacao

Se houver impacto em pontos:

1. Atualizar regra em backend/src/utils/score.ts ou em service dedicado.
2. Atualizar recalc em backend/src/modules/ranking/services/ranking.service.ts.
3. Validar persistencia em UserScore e UserRoundScore.
4. Rodar build e validar endpoint GET /ranking.

## Checklist Antes De Commit

1. Rodar migration e generate quando schema mudar.
2. Rodar build sem erros.
3. Rodar testes unitarios e integracao.
4. Revisar se route ficou apenas com mapeamento HTTP.
5. Atualizar README se houver mudanca funcional.

## Erros Comuns

### Prisma client desatualizado

Sintoma: tipos/campos nao reconhecidos.

```bash
npm run prisma:generate
```

### Migration nao aplicada

Sintoma: tabela/coluna nao existe em runtime.

```bash
npm run prisma:migrate -- --name nome-da-migration
```

### EPERM no prisma generate (Windows)

Sintoma: erro de arquivo .dll em uso.

1. Encerrar processo da API.
2. Rodar prisma:generate novamente.
3. Rodar build.
