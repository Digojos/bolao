# Module Template

Este folder e um boilerplate para criar novos modulos na arquitetura classica.

## Como usar

1. Copie `src/modules/_template` para `src/modules/<novo-modulo>`.
2. Renomeie arquivos:
   - `template.routes.ts` -> `<novo-modulo>.routes.ts`
   - `controllers/template.controller.ts` -> `controllers/<novo-modulo>.controller.ts`
   - `services/template.service.ts` -> `services/<novo-modulo>.service.ts`
   - `repositories/template.repository.ts` -> `repositories/<novo-modulo>.repository.ts`
3. Troque nomes internos:
   - `templateRouter`
   - `templateController`
   - `templateService`
   - `templateRepository`
4. Ajuste validações zod no controller.
5. Troque consultas Prisma no repository para a entidade real.
6. Registre a rota no `src/app.ts`.
7. Rode `npm run build` e `npm run test`.

## Regras

- Routes: mapeamento HTTP.
- Controllers: req/res + validacao.
- Services: regra de negocio.
- Repositories: Prisma.
