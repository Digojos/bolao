"use strict";
// Copie este arquivo para o novo modulo e renomeie para <modulo>.controller.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateController = void 0;
const zod_1 = require("zod");
const template_service_1 = require("../services/template.service");
const listQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().optional(),
});
exports.templateController = {
    async list(req, res) {
        listQuerySchema.parse(req.query);
        const result = await template_service_1.templateService.list();
        return res.json(result);
    },
};
//# sourceMappingURL=template.controller.js.map