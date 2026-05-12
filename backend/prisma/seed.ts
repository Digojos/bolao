import { PrismaClient } from "@prisma/client";
import { normalizeTeamName, tournamentFifaRankings } from "../src/utils/fifa-ranking";

const prisma = new PrismaClient();

const groupMatches = [
  // ── Rodada 1 ──────────────────────────────────────────────────────────────
  { groupName: "A", homeTeam: "México",               awayTeam: "África do Sul",            kickoffAt: "2026-06-11T19:00:00Z", order: 1  },
  { groupName: "A", homeTeam: "República da Coreia",  awayTeam: "República Tcheca",          kickoffAt: "2026-06-12T02:00:00Z", order: 2  },
  { groupName: "B", homeTeam: "Canadá",               awayTeam: "Bósnia e Herzegovina",      kickoffAt: "2026-06-12T19:00:00Z", order: 3  },
  { groupName: "D", homeTeam: "Estados Unidos",       awayTeam: "Paraguai",                  kickoffAt: "2026-06-13T01:00:00Z", order: 4  },
  { groupName: "B", homeTeam: "Catar",                awayTeam: "Suíça",                     kickoffAt: "2026-06-13T19:00:00Z", order: 5  },
  { groupName: "C", homeTeam: "Brasil",               awayTeam: "Marrocos",                  kickoffAt: "2026-06-13T22:00:00Z", order: 6  },
  { groupName: "C", homeTeam: "Haiti",                awayTeam: "Escócia",                   kickoffAt: "2026-06-14T01:00:00Z", order: 7  },
  { groupName: "D", homeTeam: "Austrália",            awayTeam: "Turquia",                   kickoffAt: "2026-06-14T04:00:00Z", order: 8  },
  { groupName: "E", homeTeam: "Alemanha",             awayTeam: "Curaçau",                   kickoffAt: "2026-06-14T17:00:00Z", order: 9  },
  { groupName: "F", homeTeam: "Holanda",              awayTeam: "Japão",                     kickoffAt: "2026-06-14T20:00:00Z", order: 10 },
  { groupName: "E", homeTeam: "Costa do Marfim",      awayTeam: "Equador",                   kickoffAt: "2026-06-14T23:00:00Z", order: 11 },
  { groupName: "F", homeTeam: "Suécia",               awayTeam: "Tunísia",                   kickoffAt: "2026-06-15T01:00:00Z", order: 12 },
  { groupName: "H", homeTeam: "Espanha",              awayTeam: "Cabo Verde",                kickoffAt: "2026-06-15T16:00:00Z", order: 13 },
  { groupName: "G", homeTeam: "Bélgica",              awayTeam: "Egito",                     kickoffAt: "2026-06-15T19:00:00Z", order: 14 },
  { groupName: "H", homeTeam: "Arábia Saudita",       awayTeam: "Uruguai",                   kickoffAt: "2026-06-15T22:00:00Z", order: 15 },
  { groupName: "G", homeTeam: "Irã",                  awayTeam: "Nova Zelândia",             kickoffAt: "2026-06-16T01:00:00Z", order: 16 },
  { groupName: "I", homeTeam: "França",               awayTeam: "Senegal",                   kickoffAt: "2026-06-16T19:00:00Z", order: 17 },
  { groupName: "I", homeTeam: "Iraque",               awayTeam: "Noruega",                   kickoffAt: "2026-06-16T22:00:00Z", order: 18 },
  { groupName: "J", homeTeam: "Argentina",            awayTeam: "Argélia",                   kickoffAt: "2026-06-17T01:00:00Z", order: 19 },
  { groupName: "J", homeTeam: "Áustria",              awayTeam: "Jordânia",                  kickoffAt: "2026-06-17T04:00:00Z", order: 20 },
  { groupName: "K", homeTeam: "Portugal",             awayTeam: "Rep. Democrática do Congo", kickoffAt: "2026-06-17T17:00:00Z", order: 21 },
  { groupName: "L", homeTeam: "Inglaterra",           awayTeam: "Croácia",                   kickoffAt: "2026-06-17T20:00:00Z", order: 22 },
  { groupName: "L", homeTeam: "Gana",                 awayTeam: "Panamá",                    kickoffAt: "2026-06-17T23:00:00Z", order: 23 },
  { groupName: "K", homeTeam: "Uzbequistão",          awayTeam: "Colômbia",                  kickoffAt: "2026-06-18T00:00:00Z", order: 24 },

  // ── Rodada 2 ──────────────────────────────────────────────────────────────
  { groupName: "A", homeTeam: "República Tcheca",     awayTeam: "África do Sul",             kickoffAt: "2026-06-18T16:00:00Z", order: 25 },
  { groupName: "B", homeTeam: "Suíça",                awayTeam: "Bósnia e Herzegovina",      kickoffAt: "2026-06-18T19:00:00Z", order: 26 },
  { groupName: "B", homeTeam: "Canadá",               awayTeam: "Catar",                     kickoffAt: "2026-06-18T22:00:00Z", order: 27 },
  { groupName: "A", homeTeam: "México",               awayTeam: "República da Coreia",       kickoffAt: "2026-06-19T01:00:00Z", order: 28 },
  { groupName: "D", homeTeam: "Estados Unidos",       awayTeam: "Austrália",                 kickoffAt: "2026-06-19T19:00:00Z", order: 29 },
  { groupName: "C", homeTeam: "Escócia",              awayTeam: "Marrocos",                  kickoffAt: "2026-06-19T22:00:00Z", order: 30 },
  { groupName: "C", homeTeam: "Brasil",               awayTeam: "Haiti",                     kickoffAt: "2026-06-20T00:30:00Z", order: 31 },
  { groupName: "D", homeTeam: "Turquia",              awayTeam: "Paraguai",                  kickoffAt: "2026-06-20T03:00:00Z", order: 32 },
  { groupName: "F", homeTeam: "Holanda",              awayTeam: "Suécia",                    kickoffAt: "2026-06-20T17:00:00Z", order: 33 },
  { groupName: "E", homeTeam: "Alemanha",             awayTeam: "Costa do Marfim",           kickoffAt: "2026-06-20T20:00:00Z", order: 34 },
  { groupName: "E", homeTeam: "Equador",              awayTeam: "Curaçau",                   kickoffAt: "2026-06-21T00:00:00Z", order: 35 },
  { groupName: "F", homeTeam: "Tunísia",              awayTeam: "Japão",                     kickoffAt: "2026-06-21T02:00:00Z", order: 36 },
  { groupName: "H", homeTeam: "Espanha",              awayTeam: "Arábia Saudita",            kickoffAt: "2026-06-21T16:00:00Z", order: 37 },
  { groupName: "G", homeTeam: "Bélgica",              awayTeam: "Irã",                       kickoffAt: "2026-06-21T19:00:00Z", order: 38 },
  { groupName: "H", homeTeam: "Uruguai",              awayTeam: "Cabo Verde",                kickoffAt: "2026-06-21T22:00:00Z", order: 39 },
  { groupName: "G", homeTeam: "Nova Zelândia",        awayTeam: "Egito",                     kickoffAt: "2026-06-22T01:00:00Z", order: 40 },
  { groupName: "J", homeTeam: "Argentina",            awayTeam: "Áustria",                   kickoffAt: "2026-06-22T17:00:00Z", order: 41 },
  { groupName: "I", homeTeam: "França",               awayTeam: "Iraque",                    kickoffAt: "2026-06-22T21:00:00Z", order: 42 },
  { groupName: "I", homeTeam: "Noruega",              awayTeam: "Senegal",                   kickoffAt: "2026-06-23T00:00:00Z", order: 43 },
  { groupName: "J", homeTeam: "Jordânia",             awayTeam: "Argélia",                   kickoffAt: "2026-06-23T03:00:00Z", order: 44 },
  { groupName: "K", homeTeam: "Portugal",             awayTeam: "Uzbequistão",               kickoffAt: "2026-06-23T17:00:00Z", order: 45 },
  { groupName: "L", homeTeam: "Inglaterra",           awayTeam: "Gana",                      kickoffAt: "2026-06-23T20:00:00Z", order: 46 },
  { groupName: "L", homeTeam: "Panamá",               awayTeam: "Croácia",                   kickoffAt: "2026-06-23T23:00:00Z", order: 47 },
  { groupName: "K", homeTeam: "Colômbia",             awayTeam: "Rep. Democrática do Congo", kickoffAt: "2026-06-24T02:00:00Z", order: 48 },

  // ── Rodada 3 ──────────────────────────────────────────────────────────────
  { groupName: "B", homeTeam: "Suíça",                awayTeam: "Canadá",                    kickoffAt: "2026-06-24T19:00:00Z", order: 49 },
  { groupName: "B", homeTeam: "Bósnia e Herzegovina", awayTeam: "Catar",                     kickoffAt: "2026-06-24T19:00:00Z", order: 50 },
  { groupName: "C", homeTeam: "Escócia",              awayTeam: "Brasil",                    kickoffAt: "2026-06-24T22:00:00Z", order: 51 },
  { groupName: "C", homeTeam: "Marrocos",             awayTeam: "Haiti",                     kickoffAt: "2026-06-24T22:00:00Z", order: 52 },
  { groupName: "A", homeTeam: "República Tcheca",     awayTeam: "México",                    kickoffAt: "2026-06-25T01:00:00Z", order: 53 },
  { groupName: "A", homeTeam: "África do Sul",        awayTeam: "República da Coreia",       kickoffAt: "2026-06-25T01:00:00Z", order: 54 },
  { groupName: "E", homeTeam: "Equador",              awayTeam: "Alemanha",                  kickoffAt: "2026-06-25T20:00:00Z", order: 55 },
  { groupName: "E", homeTeam: "Curaçau",              awayTeam: "Costa do Marfim",           kickoffAt: "2026-06-25T20:00:00Z", order: 56 },
  { groupName: "F", homeTeam: "Japão",                awayTeam: "Suécia",                    kickoffAt: "2026-06-25T23:00:00Z", order: 57 },
  { groupName: "F", homeTeam: "Tunísia",              awayTeam: "Holanda",                   kickoffAt: "2026-06-25T23:00:00Z", order: 58 },
  { groupName: "D", homeTeam: "Turquia",              awayTeam: "Estados Unidos",            kickoffAt: "2026-06-26T02:00:00Z", order: 59 },
  { groupName: "D", homeTeam: "Paraguai",             awayTeam: "Austrália",                 kickoffAt: "2026-06-26T02:00:00Z", order: 60 },
  { groupName: "I", homeTeam: "Noruega",              awayTeam: "França",                    kickoffAt: "2026-06-26T19:00:00Z", order: 61 },
  { groupName: "I", homeTeam: "Senegal",              awayTeam: "Iraque",                    kickoffAt: "2026-06-26T19:00:00Z", order: 62 },
  { groupName: "H", homeTeam: "Cabo Verde",           awayTeam: "Arábia Saudita",            kickoffAt: "2026-06-27T00:00:00Z", order: 63 },
  { groupName: "H", homeTeam: "Uruguai",              awayTeam: "Espanha",                   kickoffAt: "2026-06-27T00:00:00Z", order: 64 },
  { groupName: "G", homeTeam: "Egito",                awayTeam: "Irã",                       kickoffAt: "2026-06-27T03:00:00Z", order: 65 },
  { groupName: "G", homeTeam: "Nova Zelândia",        awayTeam: "Bélgica",                   kickoffAt: "2026-06-27T03:00:00Z", order: 66 },
  { groupName: "L", homeTeam: "Panamá",               awayTeam: "Inglaterra",                kickoffAt: "2026-06-27T21:00:00Z", order: 67 },
  { groupName: "L", homeTeam: "Croácia",              awayTeam: "Gana",                      kickoffAt: "2026-06-27T21:00:00Z", order: 68 },
  { groupName: "K", homeTeam: "Colômbia",             awayTeam: "Portugal",                  kickoffAt: "2026-06-27T23:30:00Z", order: 69 },
  { groupName: "K", homeTeam: "Rep. Democrática do Congo", awayTeam: "Uzbequistão",         kickoffAt: "2026-06-27T23:30:00Z", order: 70 },
  { groupName: "J", homeTeam: "Argélia",              awayTeam: "Áustria",                   kickoffAt: "2026-06-28T02:00:00Z", order: 71 },
  { groupName: "J", homeTeam: "Jordânia",             awayTeam: "Argentina",                 kickoffAt: "2026-06-28T02:00:00Z", order: 72 },
];

const knockoutMatches = [
  { phase: "ROUND_OF_16" as const, homeTeam: "2o do Grupo A", awayTeam: "2o do Grupo B", kickoffAt: "2026-06-28T19:00:00Z", order: 73 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo E", awayTeam: "3o colocado (A/B/C/D/F)", kickoffAt: "2026-06-29T17:00:00Z", order: 74 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo F", awayTeam: "2o do Grupo C", kickoffAt: "2026-06-29T20:00:00Z", order: 75 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo C", awayTeam: "2o do Grupo F", kickoffAt: "2026-06-29T23:00:00Z", order: 76 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo I", awayTeam: "3o colocado (C/D/F/G/H)", kickoffAt: "2026-06-30T17:00:00Z", order: 77 },
  { phase: "ROUND_OF_16" as const, homeTeam: "2o do Grupo E", awayTeam: "2o do Grupo I", kickoffAt: "2026-06-30T20:00:00Z", order: 78 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo A", awayTeam: "3o colocado (C/E/F/H/I)", kickoffAt: "2026-06-30T23:00:00Z", order: 79 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo L", awayTeam: "3o colocado (E/H/I/J/K)", kickoffAt: "2026-07-01T17:00:00Z", order: 80 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo D", awayTeam: "3o colocado (B/E/F/I/J)", kickoffAt: "2026-07-01T20:00:00Z", order: 81 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo G", awayTeam: "3o colocado (A/E/H/I/J)", kickoffAt: "2026-07-01T23:00:00Z", order: 82 },
  { phase: "ROUND_OF_16" as const, homeTeam: "2o do Grupo K", awayTeam: "2o do Grupo L", kickoffAt: "2026-07-02T17:00:00Z", order: 83 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo H", awayTeam: "2o do Grupo J", kickoffAt: "2026-07-02T20:00:00Z", order: 84 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo B", awayTeam: "3o colocado (E/F/G/I/J)", kickoffAt: "2026-07-02T23:00:00Z", order: 85 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo J", awayTeam: "2o do Grupo H", kickoffAt: "2026-07-03T17:00:00Z", order: 86 },
  { phase: "ROUND_OF_16" as const, homeTeam: "1o do Grupo K", awayTeam: "3o colocado (D/E/I/J/L)", kickoffAt: "2026-07-03T20:00:00Z", order: 87 },
  { phase: "ROUND_OF_16" as const, homeTeam: "2o do Grupo D", awayTeam: "2o do Grupo G", kickoffAt: "2026-07-03T23:00:00Z", order: 88 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 74", awayTeam: "Vencedor do jogo 77", kickoffAt: "2026-07-04T17:00:00Z", order: 89 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 73", awayTeam: "Vencedor do jogo 75", kickoffAt: "2026-07-04T20:00:00Z", order: 90 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 76", awayTeam: "Vencedor do jogo 78", kickoffAt: "2026-07-05T17:00:00Z", order: 91 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 79", awayTeam: "Vencedor do jogo 80", kickoffAt: "2026-07-05T20:00:00Z", order: 92 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 83", awayTeam: "Vencedor do jogo 84", kickoffAt: "2026-07-06T17:00:00Z", order: 93 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 81", awayTeam: "Vencedor do jogo 82", kickoffAt: "2026-07-06T20:00:00Z", order: 94 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 86", awayTeam: "Vencedor do jogo 88", kickoffAt: "2026-07-07T17:00:00Z", order: 95 },
  { phase: "QUARTER_FINAL" as const, homeTeam: "Vencedor do jogo 85", awayTeam: "Vencedor do jogo 87", kickoffAt: "2026-07-07T20:00:00Z", order: 96 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 89", awayTeam: "Vencedor do jogo 90", kickoffAt: "2026-07-09T20:00:00Z", order: 97 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 93", awayTeam: "Vencedor do jogo 94", kickoffAt: "2026-07-10T20:00:00Z", order: 98 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 91", awayTeam: "Vencedor do jogo 92", kickoffAt: "2026-07-12T17:00:00Z", order: 99 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 95", awayTeam: "Vencedor do jogo 96", kickoffAt: "2026-07-12T20:00:00Z", order: 100 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 97", awayTeam: "Vencedor do jogo 98", kickoffAt: "2026-07-14T20:00:00Z", order: 101 },
  { phase: "SEMI_FINAL" as const, homeTeam: "Vencedor do jogo 99", awayTeam: "Vencedor do jogo 100", kickoffAt: "2026-07-15T20:00:00Z", order: 102 },
  { phase: "THIRD_PLACE" as const, homeTeam: "Perdedor do jogo 101", awayTeam: "Perdedor do jogo 102", kickoffAt: "2026-07-18T20:00:00Z", order: 103 },
  { phase: "FINAL" as const, homeTeam: "Vencedor do jogo 101", awayTeam: "Vencedor do jogo 102", kickoffAt: "2026-07-19T20:00:00Z", order: 104 },
];

async function ensureMatches(
  entries: Array<{
    phase: "GROUP" | "ROUND_OF_16" | "QUARTER_FINAL" | "SEMI_FINAL" | "THIRD_PLACE" | "FINAL";
    groupName?: string;
    homeTeam: string;
    awayTeam: string;
    kickoffAt: string;
    order: number;
  }>,
) {
  let created = 0;

  for (const match of entries) {
    const exists = await prisma.match.findFirst({
      where: {
        phase: match.phase,
        order: match.order,
      },
      select: { id: true },
    });

    if (exists) {
      continue;
    }

    await prisma.match.create({
      data: {
        phase: match.phase,
        groupName: match.groupName ?? null,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        kickoffAt: new Date(match.kickoffAt),
        order: match.order,
      },
    });

    created += 1;
  }

  return created;
}

async function ensureTeams() {
  let created = 0;

  for (const team of tournamentFifaRankings) {
    const normalizedName = normalizeTeamName(team.name);
    const exists = await prisma.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM Team WHERE normalizedName = ${normalizedName} LIMIT 1
    `;

    if (exists.length > 0) {
      await prisma.$executeRaw`
        UPDATE Team
        SET name = ${team.name}, fifaRanking = ${team.fifaRanking}
        WHERE normalizedName = ${normalizedName}
      `;
      continue;
    }

    await prisma.$executeRaw`
      INSERT INTO Team (name, normalizedName, fifaRanking, createdAt, updatedAt)
      VALUES (${team.name}, ${normalizedName}, ${team.fifaRanking}, NOW(3), NOW(3))
    `;

    created += 1;
  }

  return created;
}

async function main() {
  const groupSeed = groupMatches.map((m) => ({
    phase: "GROUP" as const,
    groupName: m.groupName,
    homeTeam: m.homeTeam,
    awayTeam: m.awayTeam,
    kickoffAt: m.kickoffAt,
    order: m.order,
  }));

  const createdTeams = await ensureTeams();
  const createdGroups = await ensureMatches(groupSeed);
  const createdKnockout = await ensureMatches(knockoutMatches);

  console.log(`✓ selecoes criadas/atualizadas: ${createdTeams}`);
  console.log(`✓ grupos criados: ${createdGroups}`);
  console.log(`✓ mata-mata criado: ${createdKnockout}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
