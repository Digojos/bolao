"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.predictionsService = void 0;
const exceljs_1 = __importDefault(require("exceljs"));
const zod_1 = require("zod");
const predictions_repository_1 = require("../repositories/predictions.repository");
const predictionSchema = zod_1.z.object({
    matchId: zod_1.z.number().int().positive(),
    homeGuess: zod_1.z.number().int().min(0),
    awayGuess: zod_1.z.number().int().min(0),
});
const PREDICTIONS_EDIT_DEADLINE = new Date("2026-06-10T23:59:59-03:00");
function isPredictionsWindowClosed() {
    return Date.now() >= PREDICTIONS_EDIT_DEADLINE.getTime();
}
function getPredictionsWindowClosedMessage() {
    return "Nao e mais possivel alterar palpites. O prazo encerrou em 10 de junho as 23:59.";
}
function isMatchEditable(kickoffAt) {
    return kickoffAt.getTime() > Date.now();
}
function isEmptyCell(value) {
    if (value === null || value === undefined)
        return true;
    if (typeof value === "string")
        return value.trim() === "";
    return false;
}
async function parseRowsFromFile(fileBuffer, originalName) {
    if (!originalName.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Formato invalido. Envie um arquivo XLSX.");
    }
    const workbook = new exceljs_1.default.Workbook();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await workbook.xlsx.load(fileBuffer);
    const sheet = workbook.worksheets[0];
    if (!sheet)
        throw new Error("Arquivo XLSX sem planilha valida.");
    const rows = [];
    const blankMatches = [];
    sheet.eachRow((row, rowNumber) => {
        if (rowNumber === 1)
            return; // header
        const homeTeam = String(row.getCell(2).value ?? "").trim();
        const awayTeam = String(row.getCell(6).value ?? "").trim();
        const matchId = Number(row.getCell(1).value);
        const homeGuessRaw = row.getCell(3).value;
        const awayGuessRaw = row.getCell(5).value;
        const homeGuess = Number(homeGuessRaw);
        const awayGuess = Number(awayGuessRaw);
        const homeGuessEmpty = isEmptyCell(homeGuessRaw);
        const awayGuessEmpty = isEmptyCell(awayGuessRaw);
        if (!homeGuessEmpty && !awayGuessEmpty && !isNaN(matchId) && matchId > 0) {
            rows.push({ matchId, homeGuess, awayGuess });
            return;
        }
        if (!isNaN(matchId) && matchId > 0 && (homeGuessEmpty || awayGuessEmpty) && homeTeam && awayTeam) {
            blankMatches.push(`${homeTeam} x ${awayTeam} - Palpite em branco`);
        }
    });
    return { rows, blankMatches };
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
        if (isPredictionsWindowClosed()) {
            return {
                status: 400,
                body: { message: getPredictionsWindowClosedMessage() },
            };
        }
        const result = await applyPredictions(userId, predictions);
        return {
            status: 200,
            body: result,
        };
    },
    async importFile(userId, fileBuffer, originalName) {
        if (isPredictionsWindowClosed()) {
            return {
                status: 400,
                body: { message: getPredictionsWindowClosedMessage() },
            };
        }
        const parsedFile = await parseRowsFromFile(fileBuffer, originalName);
        if (parsedFile.blankMatches.length > 0) {
            return {
                status: 400,
                body: {
                    message: "Existem partidas com palpite em branco.",
                    blankMatches: parsedFile.blankMatches,
                },
            };
        }
        const parsed = zod_1.z.array(predictionSchema).safeParse(parsedFile.rows);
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
    async buildXlsxTemplate(userId) {
        const [matches, predictions] = await Promise.all([
            predictions_repository_1.predictionsRepository.listMatchesForTemplate(),
            predictions_repository_1.predictionsRepository.listPredictionsForTemplate(userId),
        ]);
        const predictionsByMatchId = new Map(predictions.map((p) => [p.matchId, p]));
        const workbook = new exceljs_1.default.Workbook();
        const sheet = workbook.addWorksheet("Palpites");
        // Columns: matchId | homeTeam | homeGuess | X | awayGuess | awayTeam
        sheet.columns = [
            { header: "matchId", key: "matchId", width: 10 },
            { header: "Time Casa", key: "homeTeam", width: 28 },
            { header: "Placar", key: "homeGuess", width: 10 },
            { header: "X", key: "vs", width: 5 },
            { header: "Placar", key: "awayGuess", width: 10 },
            { header: "Time Fora", key: "awayTeam", width: 28 },
        ];
        // Header styling
        const headerRow = sheet.getRow(1);
        headerRow.eachCell((cell) => {
            cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0A6B3E" } };
            cell.alignment = { horizontal: "center", vertical: "middle" };
        });
        headerRow.height = 22;
        // Cores das células de placar:
        // Amarelo suave  → palpite já preenchido
        // Laranja claro  → sem palpite (precisa preencher)
        const COLOR_SCORE_FILLED = "FFFFF9C4"; // amarelo
        const COLOR_SCORE_BLANK = "FFFFE0CC"; // laranja claro
        const COLOR_ROW_FILLED = "FFF0FFF4"; // verde muito suave (fundo da linha)
        const COLOR_ROW_BLANK = "FFFFF8F0"; // laranja muito suave (fundo da linha)
        for (const m of matches) {
            const savedPrediction = predictionsByMatchId.get(m.id);
            const hasPrediction = savedPrediction !== undefined;
            const row = sheet.addRow({
                matchId: m.id,
                homeTeam: m.homeTeam,
                homeGuess: savedPrediction?.homeGuess ?? null,
                vs: "X",
                awayGuess: savedPrediction?.awayGuess ?? null,
                awayTeam: m.awayTeam,
            });
            const rowBg = hasPrediction ? COLOR_ROW_FILLED : COLOR_ROW_BLANK;
            const scoreBg = hasPrediction ? COLOR_SCORE_FILLED : COLOR_SCORE_BLANK;
            // Fundo da linha inteira
            row.eachCell((cell) => {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: rowBg } };
            });
            row.getCell(1).protection = { locked: true };
            row.getCell(2).protection = { locked: true };
            row.getCell(2).alignment = { horizontal: "right" };
            row.getCell(3).fill = { type: "pattern", pattern: "solid", fgColor: { argb: scoreBg } };
            row.getCell(3).alignment = { horizontal: "center" };
            row.getCell(4).value = "X";
            row.getCell(4).alignment = { horizontal: "center" };
            row.getCell(4).font = { bold: true };
            row.getCell(5).fill = { type: "pattern", pattern: "solid", fgColor: { argb: scoreBg } };
            row.getCell(5).alignment = { horizontal: "center" };
            row.getCell(6).protection = { locked: true };
            row.getCell(6).alignment = { horizontal: "left" };
        }
        const buffer = await workbook.xlsx.writeBuffer();
        return Buffer.from(buffer);
    },
};
//# sourceMappingURL=predictions.service.js.map