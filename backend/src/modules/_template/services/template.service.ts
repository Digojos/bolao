// Copie este arquivo para o novo modulo e renomeie para <modulo>.service.ts

import { templateRepository } from "../repositories/template.repository";

export const templateService = {
  async list() {
    // Regras de negocio e orquestracao ficam aqui.
    const data = await templateRepository.list();
    return { data };
  },
};
