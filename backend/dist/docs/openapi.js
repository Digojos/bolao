"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openApiDocument = void 0;
exports.openApiDocument = {
    openapi: "3.0.3",
    info: {
        title: "World Cup Pool API",
        version: "1.0.0",
        description: "API do sistema de bolao da Copa do Mundo.",
    },
    servers: [
        {
            url: "http://localhost:3333",
            description: "Local",
        },
    ],
    tags: [
        { name: "Health" },
        { name: "Auth" },
        { name: "Matches" },
        { name: "Predictions" },
        { name: "Ranking" },
    ],
    components: {
        securitySchemes: {
            bearerAuth: {
                type: "http",
                scheme: "bearer",
                bearerFormat: "JWT",
            },
        },
        schemas: {
            RegisterRequest: {
                type: "object",
                required: ["email", "password", "confirmPassword", "name"],
                properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string", minLength: 6 },
                    confirmPassword: { type: "string", minLength: 6 },
                    name: { type: "string", minLength: 2 },
                },
            },
            LoginRequest: {
                type: "object",
                required: ["email", "password"],
                properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string", minLength: 6 },
                },
            },
            PasswordResetRequest: {
                type: "object",
                required: ["email"],
                properties: {
                    email: { type: "string", format: "email" },
                },
            },
            PasswordResetConfirmRequest: {
                type: "object",
                required: ["token", "password", "confirmPassword"],
                properties: {
                    token: { type: "string" },
                    password: { type: "string", minLength: 6 },
                    confirmPassword: { type: "string", minLength: 6 },
                },
            },
            AdminPasswordResetRequest: {
                type: "object",
                required: ["email", "newPassword", "confirmPassword"],
                properties: {
                    email: { type: "string", format: "email" },
                    newPassword: { type: "string", minLength: 6 },
                    confirmPassword: { type: "string", minLength: 6 },
                },
            },
            MatchCreateRequest: {
                type: "object",
                required: ["phase", "homeTeam", "awayTeam", "kickoffAt", "order"],
                properties: {
                    phase: {
                        type: "string",
                        enum: ["GROUP", "ROUND_OF_16", "QUARTER_FINAL", "SEMI_FINAL", "THIRD_PLACE", "FINAL"],
                    },
                    groupName: { type: "string", nullable: true },
                    homeTeam: { type: "string" },
                    awayTeam: { type: "string" },
                    kickoffAt: { type: "string", format: "date-time" },
                    order: { type: "integer", minimum: 0 },
                },
            },
            MatchResultRequest: {
                type: "object",
                required: ["homeScore", "awayScore"],
                properties: {
                    homeScore: { type: "integer", minimum: 0 },
                    awayScore: { type: "integer", minimum: 0 },
                    homeYellowCards: { type: "integer", minimum: 0, nullable: true },
                    awayYellowCards: { type: "integer", minimum: 0, nullable: true },
                    homeRedCards: { type: "integer", minimum: 0, nullable: true },
                    awayRedCards: { type: "integer", minimum: 0, nullable: true },
                },
            },
            PredictionsBulkRequest: {
                type: "object",
                required: ["predictions"],
                properties: {
                    predictions: {
                        type: "array",
                        items: {
                            type: "object",
                            required: ["matchId", "homeGuess", "awayGuess"],
                            properties: {
                                matchId: { type: "integer", minimum: 1 },
                                homeGuess: { type: "integer", minimum: 0 },
                                awayGuess: { type: "integer", minimum: 0 },
                            },
                        },
                    },
                },
            },
            ErrorResponse: {
                type: "object",
                properties: {
                    message: { type: "string" },
                },
            },
        },
    },
    paths: {
        "/health": {
            get: {
                tags: ["Health"],
                summary: "Healthcheck",
                responses: {
                    "200": {
                        description: "API ativa",
                    },
                },
            },
        },
        "/auth/register": {
            post: {
                tags: ["Auth"],
                summary: "Registrar novo usuario",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/RegisterRequest",
                            },
                        },
                    },
                },
                responses: {
                    "201": { description: "Usuario registrado" },
                    "400": { description: "Dados invalidos" },
                    "409": { description: "Email ja cadastrado" },
                },
            },
        },
        "/auth/login": {
            post: {
                tags: ["Auth"],
                summary: "Login",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/LoginRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Login efetuado" },
                    "401": { description: "Credenciais invalidas" },
                },
            },
        },
        "/auth/me": {
            get: {
                tags: ["Auth"],
                summary: "Usuario autenticado",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Dados do usuario" },
                    "401": { description: "Token invalido" },
                },
            },
        },
        "/auth/password-reset/request": {
            post: {
                tags: ["Auth"],
                summary: "Solicitar reset de senha",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/PasswordResetRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Solicitacao processada" },
                },
            },
        },
        "/auth/password-reset/confirm": {
            post: {
                tags: ["Auth"],
                summary: "Confirmar reset de senha",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/PasswordResetConfirmRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Senha redefinida" },
                    "400": { description: "Token invalido ou expirado" },
                },
            },
        },
        "/auth/admin/reset-password": {
            put: {
                tags: ["Auth"],
                summary: "Redefinir senha de um usuario (admin)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/AdminPasswordResetRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Senha redefinida" },
                    "400": { description: "Dados invalidos" },
                    "403": { description: "Acesso negado" },
                    "404": { description: "Usuario nao encontrado" },
                },
            },
        },
        "/matches": {
            get: {
                tags: ["Matches"],
                summary: "Listar partidas",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Lista de partidas" },
                },
            },
            post: {
                tags: ["Matches"],
                summary: "Criar partida (admin)",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/MatchCreateRequest",
                            },
                        },
                    },
                },
                responses: {
                    "201": { description: "Partida criada" },
                    "403": { description: "Acesso negado" },
                },
            },
        },
        "/matches/{matchId}/result": {
            put: {
                tags: ["Matches"],
                summary: "Atualizar resultado real (admin)",
                security: [{ bearerAuth: [] }],
                parameters: [
                    {
                        name: "matchId",
                        in: "path",
                        required: true,
                        schema: { type: "integer", minimum: 1 },
                    },
                ],
                "/matches/official-simulation": {
                    get: {
                        tags: ["Matches"],
                        summary: "Simulacao oficial com base nos resultados reais cadastrados",
                        security: [{ bearerAuth: [] }],
                        responses: {
                            "200": { description: "Simulacao oficial retornada com sucesso" },
                            "401": { description: "Nao autenticado" },
                        },
                    },
                },
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/MatchResultRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Resultado atualizado" },
                    "403": { description: "Acesso negado" },
                },
            },
        },
        "/predictions": {
            get: {
                tags: ["Predictions"],
                summary: "Listar palpites do usuario",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Lista de palpites" },
                },
            },
        },
        "/predictions/bulk": {
            post: {
                tags: ["Predictions"],
                summary: "Salvar palpites em lote",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                $ref: "#/components/schemas/PredictionsBulkRequest",
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Palpites processados" },
                },
            },
        },
        "/predictions/import": {
            post: {
                tags: ["Predictions"],
                summary: "Importar palpites via arquivo",
                security: [{ bearerAuth: [] }],
                requestBody: {
                    required: true,
                    content: {
                        "multipart/form-data": {
                            schema: {
                                type: "object",
                                required: ["file"],
                                properties: {
                                    file: {
                                        type: "string",
                                        format: "binary",
                                    },
                                },
                            },
                        },
                    },
                },
                responses: {
                    "200": { description: "Arquivo importado" },
                    "400": { description: "Arquivo invalido" },
                },
            },
        },
        "/predictions/template/csv": {
            get: {
                tags: ["Predictions"],
                summary: "Baixar template CSV",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Arquivo CSV" },
                },
            },
        },
        "/predictions/template/xlsx": {
            get: {
                tags: ["Predictions"],
                summary: "Baixar template XLSX",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Arquivo XLSX" },
                },
            },
        },
        "/ranking": {
            get: {
                tags: ["Ranking"],
                summary: "Ranking geral",
                security: [{ bearerAuth: [] }],
                responses: {
                    "200": { description: "Ranking ordenado" },
                },
            },
        },
    },
};
//# sourceMappingURL=openapi.js.map