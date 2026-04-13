"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictionsService = void 0;
const sync_1 = require("csv-parse/sync");
const XLSX = __importStar(require("xlsx"));
const zod_1 = require("zod");
const predictions_repository_1 = require("../repositories/predictions.repository");
const predictionSchema = zod_1.z.object({
    matchId: zod_1.z.number().int().positive(),
    homeGuess: zod_1.z.number().int().min(0),
    awayGuess: zod_1.z.number().int().min(0),
});
function isMatchEditable(kickoffAt) {
    return kickoffAt.getTime() > Date.now();
}
function parseRowsFromFile(fileBuffer, originalName) {
    const lowerName = originalName.toLowerCase();
    if (lowerName.endsWith(".csv")) {
        const parsed = (0, sync_1.parse)(fileBuffer, {
            columns: true,
            skip_empty_lines: true,
            trim: true,
        });
        return parsed.map((row) => ({
            matchId: Number(row.matchId),
            homeGuess: Number(row.homeGuess),
            awayGuess: Number(row.awayGuess),
        }));
    }
    if (lowerName.endsWith(".xlsx")) {
        const workbook = XLSX.read(fileBuffer, { type: "buffer" });
        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
            throw new Error("Arquivo XLSX sem abas validas.");
        }
        const firstSheet = workbook.Sheets[firstSheetName];
        const rows = XLSX.utils.sheet_to_json(firstSheet);
        return rows.map((row) => ({
            matchId: Number(row.matchId),
            homeGuess: Number(row.homeGuess),
            awayGuess: Number(row.awayGuess),
        }));
    }
    throw new Error("Formato invalido. Envie arquivo CSV ou XLSX.");
}
async function applyPredictions(userId, predictions) {
    const result = {
        updated: 0,
        skipped: 0,
        errors: [],
    };
    for (const item of predictions) {
        const match = await predictions_repository_1.predictionsRepository.findMatchById(item.matchId);
        if (!match) {
            result.errors.push(`Jogo ${item.matchId} nao encontrado.`);
            continue;
        }
        if (!isMatchEditable(match.kickoffAt)) {
            result.skipped += 1;
            continue;
        }
        await predictions_repository_1.predictionsRepository.upsertPrediction({
            userId,
            matchId: item.matchId,
            homeGuess: item.homeGuess,
            awayGuess: item.awayGuess,
        });
        result.updated += 1;
    }
    return result;
}
exports.predictionsService = {
    listByUser(userId) {
        return predictions_repository_1.predictionsRepository.listByUser(userId);
    },
    async saveBulk(userId, predictions) {
        return applyPredictions(userId, predictions);
    },
    async importFile(userId, fileBuffer, originalName) {
        const rows = parseRowsFromFile(fileBuffer, originalName);
        const parsed = zod_1.z.array(predictionSchema).safeParse(rows);
        if (!parsed.success) {
            return {
                status: 400,
                body: { message: "Arquivo invalido.", issues: parsed.error.issues },
            };
        }
        const base = await applyPredictions(userId, parsed.data);
        return {
            status: 200,
            body: {
                total: parsed.data.length,
                updated: base.updated,
                skipped: base.skipped,
                errors: base.errors,
            },
        };
    },
    async buildCsvTemplate() {
        const matches = await predictions_repository_1.predictionsRepository.listMatchesForTemplate();
        const header = "matchId,homeTeam,awayTeam,homeGuess,awayGuess";
        const rows = matches.map((m) => `${m.id},${m.homeTeam},${m.awayTeam},,`);
        return [header, ...rows].join("\n");
    },
    async buildXlsxTemplate() {
        const matches = await predictions_repository_1.predictionsRepository.listMatchesForTemplate();
        const rows = matches.map((m) => ({
            matchId: m.id,
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            homeGuess: "",
            awayGuess: "",
        }));
        const worksheet = XLSX.utils.json_to_sheet(rows);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Palpites");
        return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    },
};
//# sourceMappingURL=predictions.service.js.map