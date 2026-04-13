"use strict";
// Copie este arquivo para o novo modulo e renomeie para <modulo>.service.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateService = void 0;
const template_repository_1 = require("../repositories/template.repository");
exports.templateService = {
    async list() {
        // Regras de negocio e orquestracao ficam aqui.
        const data = await template_repository_1.templateRepository.list();
        return { data };
    },
};
//# sourceMappingURL=template.service.js.map