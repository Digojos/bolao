import ExcelJS from "exceljs";
import { z } from "zod";
import { predictionsRepository } from "../repositories/predictions.repository";

type PredictionInput = {
  matchId: number;
  homeGuess: number;
  awayGuess: number;
};

type ImportRow = {
  matchId: number;
  homeGuess: number;
  awayGuess: number;
};

type ImportParseResult = {
  rows: ImportRow[];
  blankMatches: string[];
};

const predictionSchema = z.object({
  matchId: z.number().int().positive(),
  homeGuess: z.number().int().min(0),
  awayGuess: z.number().int().min(0),
});

const PREDICTIONS_EDIT_DEADLINE = new Date("2026-06-10T23:59:59-03:00");

function isPredictionsWindowClosed() {
  return Date.now() >= PREDICTIONS_EDIT_DEADLINE.getTime();
}

function getPredictionsWindowClosedMessage() {
  return "Nao e mais possivel alterar palpites. O prazo encerrou em 10 de junho as 23:59.";
}

function isMatchEditable(kickoffAt: Date) {
  return kickoffAt.getTime() > Date.now();
}

function isEmptyCell(value: unknown) {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  return false;
}

async function parseRowsFromFile(fileBuffer: Buffer, originalName: string): Promise<ImportParseResult> {
  if (!originalName.toLowerCase().endsWith(".xlsx")) {
    throw new Error("Formato invalido. Envie um arquivo XLSX.");
  }

  const workbook = new ExcelJS.Workbook();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await workbook.xlsx.load(fileBuffer as any);

  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error("Arquivo XLSX sem planilha valida.");

  const rows: ImportRow[] = [];
  const blankMatches: string[] = [];

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return; // header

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

async function applyPredictions(userId: string, predictions: PredictionInput[]) {
  const result = {
    updated: 0,
    skipped: 0,
    errors: [] as string[],
  };

  for (const item of predictions) {
    const match = await predictionsRepository.findMatchById(item.matchId);

    if (!match) {
      result.errors.push(`Jogo ${item.matchId} nao encontrado.`);
      continue;
    }

    if (!isMatchEditable(match.kickoffAt)) {
      result.skipped += 1;
      continue;
    }

    await predictionsRepository.upsertPrediction({
      userId,
      matchId: item.matchId,
      homeGuess: item.homeGuess,
      awayGuess: item.awayGuess,
    });

    result.updated += 1;
  }

  return result;
}

export const predictionsService = {
  listByUser(userId: string) {
    return predictionsRepository.listByUser(userId);
  },

  async saveBulk(userId: string, predictions: PredictionInput[]) {
    if (isPredictionsWindowClosed()) {
      return {
        status: 400 as const,
        body: { message: getPredictionsWindowClosedMessage() },
      };
    }

    const result = await applyPredictions(userId, predictions);
    return {
      status: 200 as const,
      body: result,
    };
  },

  async importFile(userId: string, fileBuffer: Buffer, originalName: string) {
    if (isPredictionsWindowClosed()) {
      return {
        status: 400 as const,
        body: { message: getPredictionsWindowClosedMessage() },
      };
    }

    const parsedFile = await parseRowsFromFile(fileBuffer, originalName);

    if (parsedFile.blankMatches.length > 0) {
      return {
        status: 400 as const,
        body: {
          message: "Existem partidas com palpite em branco.",
          blankMatches: parsedFile.blankMatches,
        },
      };
    }

    const parsed = z.array(predictionSchema).safeParse(parsedFile.rows);

    if (!parsed.success) {
      return {
        status: 400 as const,
        body: { message: "Arquivo invalido.", issues: parsed.error.issues },
      };
    }

    const base = await applyPredictions(userId, parsed.data);

    return {
      status: 200 as const,
      body: {
        total: parsed.data.length,
        updated: base.updated,
        skipped: base.skipped,
        errors: base.errors,
      },
    };
  },

  async buildXlsxTemplate(userId: string) {
    const [matches, predictions] = await Promise.all([
      predictionsRepository.listMatchesForTemplate(),
      predictionsRepository.listPredictionsForTemplate(userId),
    ]);

    const predictionsByMatchId = new Map(predictions.map((p) => [p.matchId, p]));

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Palpites");

    // Columns: matchId | homeTeam | homeGuess | X | awayGuess | awayTeam
    sheet.columns = [
      { header: "matchId",   key: "matchId",   width: 10 },
      { header: "Time Casa", key: "homeTeam",  width: 28 },
      { header: "Placar",    key: "homeGuess", width: 10 },
      { header: "X",         key: "vs",        width: 5  },
      { header: "Placar",    key: "awayGuess", width: 10 },
      { header: "Time Fora", key: "awayTeam",  width: 28 },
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
    const COLOR_SCORE_FILLED  = "FFFFF9C4"; // amarelo
    const COLOR_SCORE_BLANK   = "FFFFE0CC"; // laranja claro
    const COLOR_ROW_FILLED    = "FFF0FFF4"; // verde muito suave (fundo da linha)
    const COLOR_ROW_BLANK     = "FFFFF8F0"; // laranja muito suave (fundo da linha)

    for (const m of matches as { id: number; homeTeam: string; awayTeam: string }[]) {
      const savedPrediction = predictionsByMatchId.get(m.id);
      const hasPrediction = savedPrediction !== undefined;

      const row = sheet.addRow({
        matchId:   m.id,
        homeTeam:  m.homeTeam,
        homeGuess: savedPrediction?.homeGuess ?? null,
        vs:        "X",
        awayGuess: savedPrediction?.awayGuess ?? null,
        awayTeam:  m.awayTeam,
      });

      const rowBg   = hasPrediction ? COLOR_ROW_FILLED  : COLOR_ROW_BLANK;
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

