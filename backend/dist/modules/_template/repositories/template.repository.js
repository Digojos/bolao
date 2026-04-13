"use strict";
// Copie este arquivo para o novo modulo e renomeie para <modulo>.repository.ts
// Exemplo: special-bets.repository.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateRepository = void 0;
const prisma_1 = require("../../../lib/prisma");
exports.templateRepository = {
    list() {
        // Substitua "user" pela entidade real do seu modulo.
        return prisma_1.prisma.user.findMany({
            select: {
                id: true,
            },
            take: 10,
        });
    },
};
//# sourceMappingURL=template.repository.js.map