// Copie este arquivo para o novo modulo e renomeie para <modulo>.repository.ts
// Exemplo: special-bets.repository.ts

import { prisma } from "../../../lib/prisma";

export const templateRepository = {
  list() {
    // Substitua "user" pela entidade real do seu modulo.
    return prisma.user.findMany({
      select: {
        id: true,
      },
      take: 10,
    });
  },
};
