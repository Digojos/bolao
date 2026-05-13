import { prisma } from "../src/lib/prisma";

function scoreFor(order: number, offset: number) {
  return (order + offset) % 5;
}

async function main() {
  const fillAll = process.argv.includes("--all");

  const matches = await prisma.match.findMany({
    where: fillAll
      ? undefined
      : {
          phase: "GROUP",
        },
    orderBy: [{ order: "asc" }],
    select: {
      id: true,
      order: true,
      phase: true,
      homeTeam: true,
      awayTeam: true,
    },
  });

  for (const match of matches) {
    const homeScore = scoreFor(match.order, 1);
    const awayScore = scoreFor(match.order, 3);

    await prisma.match.update({
      where: { id: match.id },
      data: {
        homeScore,
        awayScore,
        homeYellowCards: scoreFor(match.order, 0),
        awayYellowCards: scoreFor(match.order, 2),
        homeRedCards: scoreFor(match.order, 4) % 2,
        awayRedCards: scoreFor(match.order, 5) % 2,
      },
    });
  }

  console.log(
    `Resultados preenchidos: ${matches.length} partidas (${fillAll ? "todas as fases" : "apenas 1a fase"}).`,
  );
}

main()
  .catch((error) => {
    console.error("Falha ao preencher resultados:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
