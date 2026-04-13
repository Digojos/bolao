import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const matches = [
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

async function main() {
  const count = await prisma.match.count();

  if (count > 0) {
    console.log(`${count} partidas já cadastradas — seed ignorado.`);
    return;
  }

  await prisma.match.createMany({
    data: matches.map((m) => ({
      phase: "GROUP" as const,
      groupName: m.groupName,
      homeTeam: m.homeTeam,
      awayTeam: m.awayTeam,
      kickoffAt: new Date(m.kickoffAt),
      order: m.order,
    })),
  });

  console.log(`✓ ${matches.length} partidas da fase de grupos criadas.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
