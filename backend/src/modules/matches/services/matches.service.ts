import { matchesRepository } from "../repositories/matches.repository";
import { predictionsRepository } from "../../predictions/repositories/predictions.repository";
import { rankingService } from "../../ranking/services/ranking.service";
import { getFifaRankingPosition, normalizeTeamName } from "../../../utils/fifa-ranking";
import { teamsRepository } from "../../teams/repositories/teams.repository";

type SimulationPrediction = {
  matchId: number;
  homeGuess: number;
  awayGuess: number;
  winnerPick?: "HOME" | "AWAY" | undefined;
};

type SimulationMatch = {
  id: number;
  phase: "GROUP" | "ROUND_OF_16" | "QUARTER_FINAL" | "SEMI_FINAL" | "THIRD_PLACE" | "FINAL";
  order: number;
  groupName: string | null;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: Date;
  homeYellowCards?: number | null;
  awayYellowCards?: number | null;
  homeRedCards?: number | null;
  awayRedCards?: number | null;
};

type TeamStats = {
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  yellowCards: number;
  redCards: number;
  fairPlayPoints: number;
};

function createTeamStats(team: string): TeamStats {
  return {
    team,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    points: 0,
    yellowCards: 0,
    redCards: 0,
    fairPlayPoints: 0,
  };
}

function createStandingSorter(resolveRanking: RankingResolver) {
  return (a: TeamStats, b: TeamStats) => (
    b.points - a.points ||
    (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
    b.goalsFor - a.goalsFor ||
    a.fairPlayPoints - b.fairPlayPoints ||
    resolveRanking(a.team) - resolveRanking(b.team) ||
    a.team.localeCompare(b.team, "pt-BR")
  );
}

type GroupStandingRow = TeamStats & {
  goalDifference: number;
  position: number;
  qualified: boolean;
};

type GroupSimulationRow = {
  groupName: string;
  standings: GroupStandingRow[];
};

type QualifiedThirdPlaceRow = GroupStandingRow & {
  groupName: string;
  rank: number;
};

type KnockoutMatchRow = {
  matchId: number | null;
  gameNumber: number;
  homeTeam: string;
  awayTeam: string;
  homeSource: string;
  awaySource: string;
  venue: string;
  dateLabel: string;
};

type KnockoutRoundRow = {
  label: string;
  matches: KnockoutMatchRow[];
};

type KnockoutGameMeta = {
  gameNumber: number;
  venue: string;
  dateLabel: string;
};

type KnockoutGame = KnockoutGameMeta & {
  matchId: number | null;
  homeTeam: string;
  awayTeam: string;
  homeSource: string;
  awaySource: string;
};

type KnockoutOutcome = {
  winner: string;
  loser: string;
};

type RankingResolver = (team: string) => number;

function gameWinnerLabel(gameNumber: number) {
  return `Vencedor do jogo ${gameNumber}`;
}

function gameLoserLabel(gameNumber: number) {
  return `Perdedor do jogo ${gameNumber}`;
}

function buildKnockoutRow(game: KnockoutGame): KnockoutMatchRow {
  return {
    matchId: game.matchId,
    gameNumber: game.gameNumber,
    homeTeam: game.homeTeam,
    awayTeam: game.awayTeam,
    homeSource: game.homeSource,
    awaySource: game.awaySource,
    venue: game.venue,
    dateLabel: game.dateLabel,
  };
}

function resolveOutcome(game: KnockoutGame, predictionsByMatchId: Map<number, SimulationPrediction>): KnockoutOutcome | null {
  if (!game.matchId) {
    return null;
  }

  const prediction = predictionsByMatchId.get(game.matchId);
  if (!prediction) {
    return null;
  }

  if (prediction.homeGuess > prediction.awayGuess) {
    return {
      winner: game.homeTeam,
      loser: game.awayTeam,
    };
  }

  if (prediction.homeGuess < prediction.awayGuess) {
    return {
      winner: game.awayTeam,
      loser: game.homeTeam,
    };
  }

  if (prediction.winnerPick === "HOME") {
    return {
      winner: game.homeTeam,
      loser: game.awayTeam,
    };
  }

  if (prediction.winnerPick === "AWAY") {
    return {
      winner: game.awayTeam,
      loser: game.homeTeam,
    };
  }

  return null;
}

function createThirdPlacedSorter(resolveRanking: RankingResolver) {
  return (a: QualifiedThirdPlaceRow, b: QualifiedThirdPlaceRow) => (
    b.points - a.points ||
    b.goalDifference - a.goalDifference ||
    b.goalsFor - a.goalsFor ||
    resolveRanking(a.team) - resolveRanking(b.team) ||
    a.groupName.localeCompare(b.groupName, "pt-BR") ||
    a.team.localeCompare(b.team, "pt-BR")
  );
}

function rankQualifiedThirdPlacedTeams(groups: GroupSimulationRow[], resolveRanking: RankingResolver) {
  return groups
    .map((group) => {
      const third = group.standings[2];
      if (!third) {
        return null;
      }

      return {
        ...third,
        groupName: group.groupName,
        rank: 0,
      } satisfies QualifiedThirdPlaceRow;
    })
    .filter((row): row is QualifiedThirdPlaceRow => Boolean(row))
    .sort(createThirdPlacedSorter(resolveRanking))
    .slice(0, 8)
    .map((row, index) => ({
      ...row,
      rank: index + 1,
    }));
}

function assignQualifiedThirdPlacedTeams(
  qualifiedThirds: QualifiedThirdPlaceRow[],
  constraints: Array<{ gameNumber: number; groups: readonly string[] }>,
) {
  const qualifiedThirdByGroup = new Map(qualifiedThirds.map((row) => [row.groupName, row]));
  const scoreFor = (row: QualifiedThirdPlaceRow, index: number) => (qualifiedThirds.length - row.rank) * 100 + (constraints.length - index);

  function dfs(
    index: number,
    usedGroups: Set<string>,
    selected: Map<number, { groupName: string; team: string }>,
  ): { score: number; selected: Map<number, { groupName: string; team: string }> } | null {
    if (index >= constraints.length) {
      return {
        score: 0,
        selected,
      };
    }

    const current = constraints[index]!;
    let best: { score: number; selected: Map<number, { groupName: string; team: string }> } | null = null;

    for (const groupName of current.groups) {
      if (usedGroups.has(groupName)) {
        continue;
      }

      const third = qualifiedThirdByGroup.get(groupName);
      if (!third) {
        continue;
      }

      const nextUsed = new Set(usedGroups);
      nextUsed.add(groupName);

      const nextSelected = new Map(selected);
      nextSelected.set(current.gameNumber, {
        groupName,
        team: third.team,
      });

      const tail = dfs(index + 1, nextUsed, nextSelected);
      if (!tail) {
        continue;
      }

      const total = scoreFor(third, index) + tail.score;
      if (!best || total > best.score) {
        best = {
          score: total,
          selected: tail.selected,
        };
      }
    }

    return best;
  }

  return dfs(0, new Set(), new Map())?.selected ?? new Map<number, { groupName: string; team: string }>();
}

function createGame(
  meta: KnockoutGameMeta,
  homeTeam: string,
  awayTeam: string,
  homeSource: string,
  awaySource: string,
  matchIdByOrder: Map<number, number>,
): KnockoutGame {
  return {
    ...meta,
    matchId: matchIdByOrder.get(meta.gameNumber) ?? null,
    homeTeam,
    awayTeam,
    homeSource,
    awaySource,
  };
}

function createFirstPhaseGames(groups: GroupSimulationRow[], matchIdByOrder: Map<number, number>, resolveRanking: RankingResolver) {
  const qualifiersByGroup = new Map<string, { winner: string; runnerUp: string }>();

  for (const group of groups) {
    qualifiersByGroup.set(group.groupName, {
      winner: group.standings[0]?.team ?? "",
      runnerUp: group.standings[1]?.team ?? "",
    });
  }

  const thirdConstraints = [
    { gameNumber: 74, groups: ["A", "B", "C", "D", "F"] },
    { gameNumber: 77, groups: ["C", "D", "F", "G", "H"] },
    { gameNumber: 79, groups: ["C", "E", "F", "H", "I"] },
    { gameNumber: 80, groups: ["E", "H", "I", "J", "K"] },
    { gameNumber: 81, groups: ["B", "E", "F", "I", "J"] },
    { gameNumber: 82, groups: ["A", "E", "H", "I", "J"] },
    { gameNumber: 85, groups: ["E", "F", "G", "I", "J"] },
    { gameNumber: 87, groups: ["D", "E", "I", "J", "L"] },
  ] as const;

  const qualifiedThirds = rankQualifiedThirdPlacedTeams(groups, resolveRanking);
  const thirdAssignments = assignQualifiedThirdPlacedTeams(qualifiedThirds, [...thirdConstraints]);

  const gameMeta = new Map<number, KnockoutGameMeta>([
    [73, { gameNumber: 73, dateLabel: "Domingo, 28/06/2026", venue: "Los Angeles, EUA" }],
    [74, { gameNumber: 74, dateLabel: "Segunda, 29/06/2026", venue: "Boston, EUA" }],
    [75, { gameNumber: 75, dateLabel: "Segunda, 29/06/2026", venue: "Monterrey, Mexico" }],
    [76, { gameNumber: 76, dateLabel: "Segunda, 29/06/2026", venue: "Houston, EUA" }],
    [77, { gameNumber: 77, dateLabel: "Terca, 30/06/2026", venue: "Nova York/Nova Jersey, EUA" }],
    [78, { gameNumber: 78, dateLabel: "Terca, 30/06/2026", venue: "Dallas, EUA" }],
    [79, { gameNumber: 79, dateLabel: "Terca, 30/06/2026", venue: "Cidade do Mexico, Mexico" }],
    [80, { gameNumber: 80, dateLabel: "Quarta, 01/07/2026", venue: "Atlanta, EUA" }],
    [81, { gameNumber: 81, dateLabel: "Quarta, 01/07/2026", venue: "Santa Clara, EUA" }],
    [82, { gameNumber: 82, dateLabel: "Quarta, 01/07/2026", venue: "Seattle, EUA" }],
    [83, { gameNumber: 83, dateLabel: "Quinta, 02/07/2026", venue: "Toronto, Canada" }],
    [84, { gameNumber: 84, dateLabel: "Quinta, 02/07/2026", venue: "Los Angeles, EUA" }],
    [85, { gameNumber: 85, dateLabel: "Quinta, 02/07/2026", venue: "Vancouver, Canada" }],
    [86, { gameNumber: 86, dateLabel: "Sexta, 03/07/2026", venue: "Miami, EUA" }],
    [87, { gameNumber: 87, dateLabel: "Sexta, 03/07/2026", venue: "Kansas City, EUA" }],
    [88, { gameNumber: 88, dateLabel: "Sexta, 03/07/2026", venue: "Dallas, EUA" }],
  ]);

  const thirdLabelFor = (gameNumber: number, options: string[]) => {
    const assigned = thirdAssignments.get(gameNumber);
    if (assigned) {
      return {
        team: assigned.team,
        source: `3o do Grupo ${assigned.groupName}`,
      };
    }

    return {
      team: `3o colocado (${options.join("/")})`,
      source: `3o dos Grupos ${options.join("/")}`,
    };
  };

  const q = (groupName: string) => qualifiersByGroup.get(groupName);

  const game73 = createGame(
    gameMeta.get(73)!,
    q("A")?.runnerUp ?? "2o do Grupo A",
    q("B")?.runnerUp ?? "2o do Grupo B",
    "2o do Grupo A",
    "2o do Grupo B",
    matchIdByOrder,
  );

  const game74Third = thirdLabelFor(74, ["A", "B", "C", "D", "F"]);
  const game74 = createGame(
    gameMeta.get(74)!,
    q("E")?.winner ?? "1o do Grupo E",
    game74Third.team,
    "1o do Grupo E",
    game74Third.source,
    matchIdByOrder,
  );

  const game75 = createGame(
    gameMeta.get(75)!,
    q("F")?.winner ?? "1o do Grupo F",
    q("C")?.runnerUp ?? "2o do Grupo C",
    "1o do Grupo F",
    "2o do Grupo C",
    matchIdByOrder,
  );

  const game76 = createGame(
    gameMeta.get(76)!,
    q("C")?.winner ?? "1o do Grupo C",
    q("F")?.runnerUp ?? "2o do Grupo F",
    "1o do Grupo C",
    "2o do Grupo F",
    matchIdByOrder,
  );

  const game77Third = thirdLabelFor(77, ["C", "D", "F", "G", "H"]);
  const game77 = createGame(
    gameMeta.get(77)!,
    q("I")?.winner ?? "1o do Grupo I",
    game77Third.team,
    "1o do Grupo I",
    game77Third.source,
    matchIdByOrder,
  );

  const game78 = createGame(
    gameMeta.get(78)!,
    q("E")?.runnerUp ?? "2o do Grupo E",
    q("I")?.runnerUp ?? "2o do Grupo I",
    "2o do Grupo E",
    "2o do Grupo I",
    matchIdByOrder,
  );

  const game79Third = thirdLabelFor(79, ["C", "E", "F", "H", "I"]);
  const game79 = createGame(
    gameMeta.get(79)!,
    q("A")?.winner ?? "1o do Grupo A",
    game79Third.team,
    "1o do Grupo A",
    game79Third.source,
    matchIdByOrder,
  );

  const game80Third = thirdLabelFor(80, ["E", "H", "I", "J", "K"]);
  const game80 = createGame(
    gameMeta.get(80)!,
    q("L")?.winner ?? "1o do Grupo L",
    game80Third.team,
    "1o do Grupo L",
    game80Third.source,
    matchIdByOrder,
  );

  const game81Third = thirdLabelFor(81, ["B", "E", "F", "I", "J"]);
  const game81 = createGame(
    gameMeta.get(81)!,
    q("D")?.winner ?? "1o do Grupo D",
    game81Third.team,
    "1o do Grupo D",
    game81Third.source,
    matchIdByOrder,
  );

  const game82Third = thirdLabelFor(82, ["A", "E", "H", "I", "J"]);
  const game82 = createGame(
    gameMeta.get(82)!,
    q("G")?.winner ?? "1o do Grupo G",
    game82Third.team,
    "1o do Grupo G",
    game82Third.source,
    matchIdByOrder,
  );

  const game83 = createGame(
    gameMeta.get(83)!,
    q("K")?.runnerUp ?? "2o do Grupo K",
    q("L")?.runnerUp ?? "2o do Grupo L",
    "2o do Grupo K",
    "2o do Grupo L",
    matchIdByOrder,
  );

  const game84 = createGame(
    gameMeta.get(84)!,
    q("H")?.winner ?? "1o do Grupo H",
    q("J")?.runnerUp ?? "2o do Grupo J",
    "1o do Grupo H",
    "2o do Grupo J",
    matchIdByOrder,
  );

  const game85Third = thirdLabelFor(85, ["E", "F", "G", "I", "J"]);
  const game85 = createGame(
    gameMeta.get(85)!,
    q("B")?.winner ?? "1o do Grupo B",
    game85Third.team,
    "1o do Grupo B",
    game85Third.source,
    matchIdByOrder,
  );

  const game86 = createGame(
    gameMeta.get(86)!,
    q("J")?.winner ?? "1o do Grupo J",
    q("H")?.runnerUp ?? "2o do Grupo H",
    "1o do Grupo J",
    "2o do Grupo H",
    matchIdByOrder,
  );

  const game87Third = thirdLabelFor(87, ["D", "E", "I", "J", "L"]);
  const game87 = createGame(
    gameMeta.get(87)!,
    q("K")?.winner ?? "1o do Grupo K",
    game87Third.team,
    "1o do Grupo K",
    game87Third.source,
    matchIdByOrder,
  );

  const game88 = createGame(
    gameMeta.get(88)!,
    q("D")?.runnerUp ?? "2o do Grupo D",
    q("G")?.runnerUp ?? "2o do Grupo G",
    "2o do Grupo D",
    "2o do Grupo G",
    matchIdByOrder,
  );

  const games = [
    game73,
    game74,
    game75,
    game76,
    game77,
    game78,
    game79,
    game80,
    game81,
    game82,
    game83,
    game84,
    game85,
    game86,
    game87,
    game88,
  ];

  return new Map(games.map((game) => [game.gameNumber, game]));
}

function createSecondPhaseGames(
  firstPhase: Map<number, KnockoutGame>,
  predictionsByMatchId: Map<number, SimulationPrediction>,
  matchIdByOrder: Map<number, number>,
) {
  const outcomes = new Map<number, KnockoutOutcome>();

  for (const [gameNumber, game] of firstPhase.entries()) {
    const outcome = resolveOutcome(game, predictionsByMatchId);
    if (outcome) {
      outcomes.set(gameNumber, outcome);
    }
  }

  const secondPhaseMeta = new Map<number, KnockoutGameMeta>([
    [89, { gameNumber: 89, dateLabel: "Sabado, 04/07/2026", venue: "Filadelfia, EUA" }],
    [90, { gameNumber: 90, dateLabel: "Sabado, 04/07/2026", venue: "Houston, EUA" }],
    [91, { gameNumber: 91, dateLabel: "Domingo, 05/07/2026", venue: "Nova York/Nova Jersey, EUA" }],
    [92, { gameNumber: 92, dateLabel: "Domingo, 05/07/2026", venue: "Cidade do Mexico, Mexico" }],
    [93, { gameNumber: 93, dateLabel: "Segunda, 06/07/2026", venue: "Dallas, EUA" }],
    [94, { gameNumber: 94, dateLabel: "Segunda, 06/07/2026", venue: "Seattle, EUA" }],
    [95, { gameNumber: 95, dateLabel: "Terca, 07/07/2026", venue: "Atlanta, EUA" }],
    [96, { gameNumber: 96, dateLabel: "Terca, 07/07/2026", venue: "Vancouver, Canada" }],
    [97, { gameNumber: 97, dateLabel: "Quinta, 09/07/2026", venue: "Boston, EUA" }],
    [98, { gameNumber: 98, dateLabel: "Sexta, 10/07/2026", venue: "Los Angeles, EUA" }],
    [99, { gameNumber: 99, dateLabel: "Sabado, 12/07/2026", venue: "Miami, EUA" }],
    [100, { gameNumber: 100, dateLabel: "Sabado, 12/07/2026", venue: "Kansas City, EUA" }],
    [101, { gameNumber: 101, dateLabel: "Terca, 14/07/2026", venue: "Dallas, EUA" }],
    [102, { gameNumber: 102, dateLabel: "Quarta, 15/07/2026", venue: "Atlanta, EUA" }],
    [103, { gameNumber: 103, dateLabel: "Sabado, 18/07/2026", venue: "Miami, EUA" }],
    [104, { gameNumber: 104, dateLabel: "Domingo, 19/07/2026", venue: "Nova York/Nova Jersey, EUA" }],
  ]);

  const winnerFrom = (gameNumber: number) => outcomes.get(gameNumber)?.winner ?? gameWinnerLabel(gameNumber);
  const loserFrom = (gameNumber: number) => outcomes.get(gameNumber)?.loser ?? gameLoserLabel(gameNumber);

  const games = new Map<number, KnockoutGame>();

  const create = (
    gameNumber: number,
    homeTeam: string,
    awayTeam: string,
    homeSource: string,
    awaySource: string,
  ) => {
    const game = createGame(
      secondPhaseMeta.get(gameNumber)!,
      homeTeam,
      awayTeam,
      homeSource,
      awaySource,
      matchIdByOrder,
    );

    games.set(gameNumber, game);

    const outcome = resolveOutcome(game, predictionsByMatchId);
    if (outcome) {
      outcomes.set(gameNumber, outcome);
    }

    return game;
  };

  create(89, winnerFrom(74), winnerFrom(77), gameWinnerLabel(74), gameWinnerLabel(77));
  create(90, winnerFrom(73), winnerFrom(75), gameWinnerLabel(73), gameWinnerLabel(75));
  create(91, winnerFrom(76), winnerFrom(78), gameWinnerLabel(76), gameWinnerLabel(78));
  create(92, winnerFrom(79), winnerFrom(80), gameWinnerLabel(79), gameWinnerLabel(80));
  create(93, winnerFrom(83), winnerFrom(84), gameWinnerLabel(83), gameWinnerLabel(84));
  create(94, winnerFrom(81), winnerFrom(82), gameWinnerLabel(81), gameWinnerLabel(82));
  create(95, winnerFrom(86), winnerFrom(88), gameWinnerLabel(86), gameWinnerLabel(88));
  create(96, winnerFrom(85), winnerFrom(87), gameWinnerLabel(85), gameWinnerLabel(87));
  create(97, winnerFrom(89), winnerFrom(90), gameWinnerLabel(89), gameWinnerLabel(90));
  create(98, winnerFrom(93), winnerFrom(94), gameWinnerLabel(93), gameWinnerLabel(94));
  create(99, winnerFrom(91), winnerFrom(92), gameWinnerLabel(91), gameWinnerLabel(92));
  create(100, winnerFrom(95), winnerFrom(96), gameWinnerLabel(95), gameWinnerLabel(96));
  create(101, winnerFrom(97), winnerFrom(98), gameWinnerLabel(97), gameWinnerLabel(98));
  create(102, winnerFrom(99), winnerFrom(100), gameWinnerLabel(99), gameWinnerLabel(100));
  create(103, loserFrom(101), loserFrom(102), gameLoserLabel(101), gameLoserLabel(102));
  create(104, winnerFrom(101), winnerFrom(102), gameWinnerLabel(101), gameWinnerLabel(102));

  return games;
}

function buildSimulationData(
  matches: SimulationMatch[],
  predictions: SimulationPrediction[],
  resolveRanking: RankingResolver = getFifaRankingPosition,
) {
  const predictionMap = new Map<number, SimulationPrediction>();
  for (const prediction of predictions) {
    predictionMap.set(prediction.matchId, prediction);
  }

  const groupMatches = matches.filter((match) => match.phase === "GROUP");

  const knockoutMatchIdByOrder = new Map<number, number>();
  for (const match of matches) {
    if (match.phase !== "GROUP") {
      knockoutMatchIdByOrder.set(match.order, match.id);
    }
  }

  const missingMatches = groupMatches
    .filter((match) => !predictionMap.has(match.id))
    .map((match) => `${match.homeTeam} x ${match.awayTeam}`);

  const groups = new Map<string, Map<string, TeamStats>>();

  for (const match of groupMatches) {
    const prediction = predictionMap.get(match.id);
    if (!prediction) {
      continue;
    }

    const groupName = match.groupName ?? "Sem grupo";

    if (!groups.has(groupName)) {
      groups.set(groupName, new Map());
    }

    const table = groups.get(groupName)!;
    const home = table.get(match.homeTeam) ?? createTeamStats(match.homeTeam);
    const away = table.get(match.awayTeam) ?? createTeamStats(match.awayTeam);

    home.played += 1;
    away.played += 1;
    home.goalsFor += prediction.homeGuess;
    home.goalsAgainst += prediction.awayGuess;
    away.goalsFor += prediction.awayGuess;
    away.goalsAgainst += prediction.homeGuess;

    const homeYellowCards = match.homeYellowCards ?? 0;
    const awayYellowCards = match.awayYellowCards ?? 0;
    const homeRedCards = match.homeRedCards ?? 0;
    const awayRedCards = match.awayRedCards ?? 0;

    home.yellowCards += homeYellowCards;
    away.yellowCards += awayYellowCards;
    home.redCards += homeRedCards;
    away.redCards += awayRedCards;

    // Fair Play simplificado: menos pontos é melhor (amarelo=1, vermelho=3).
    home.fairPlayPoints += homeYellowCards + homeRedCards * 3;
    away.fairPlayPoints += awayYellowCards + awayRedCards * 3;

    if (prediction.homeGuess > prediction.awayGuess) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (prediction.homeGuess < prediction.awayGuess) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }

    table.set(match.homeTeam, home);
    table.set(match.awayTeam, away);
  }

  const groupRows = [...groups.entries()]
    .sort(([groupA], [groupB]) => groupA.localeCompare(groupB, "pt-BR"))
    .map(([groupName, table]) => {
      const standings = [...table.values()].sort(createStandingSorter(resolveRanking)).map((row, index) => ({
        ...row,
        goalDifference: row.goalsFor - row.goalsAgainst,
        position: index + 1,
        qualified: index < 2,
      }));

      return {
        groupName,
        standings,
      };
    });

  const firstPhaseGames = createFirstPhaseGames(groupRows, knockoutMatchIdByOrder, resolveRanking);
  const secondPhaseGames = createSecondPhaseGames(firstPhaseGames, predictionMap, knockoutMatchIdByOrder);

  const firstPhaseOrder = Array.from({ length: 16 }, (_, idx) => 73 + idx);
  const firstPhaseRows = firstPhaseOrder
    .map((gameNumber) => firstPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  const roundOf16Rows = [89, 90, 91, 92, 93, 94, 95, 96]
    .map((gameNumber) => secondPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  const quarterFinalRows = [97, 98, 99, 100]
    .map((gameNumber) => secondPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  const semiFinalRows = [101, 102]
    .map((gameNumber) => secondPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  const thirdPlaceRows = [103]
    .map((gameNumber) => secondPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  const finalRows = [104]
    .map((gameNumber) => secondPhaseGames.get(gameNumber))
    .filter((game): game is KnockoutGame => Boolean(game))
    .map(buildKnockoutRow);

  return {
    groups: groupRows,
    knockout: {
      firstPhase: {
        label: "1a Fase (16-avos)",
        matches: firstPhaseRows,
      } as KnockoutRoundRow,
      secondPhase: [
        { label: "Oitavas de final", matches: roundOf16Rows },
        { label: "Quartas de final", matches: quarterFinalRows },
        { label: "Semifinais", matches: semiFinalRows },
        { label: "Disputa do terceiro lugar", matches: thirdPlaceRows },
        { label: "Final", matches: finalRows },
      ] as KnockoutRoundRow[],
    },
    missingMatches,
  };
}

export const matchesService = {
  list() {
    return matchesRepository.list();
  },

  async canUpdateResult(matchId: number) {
    const match = await matchesRepository.findById(matchId);
    if (!match) {
      return {
        allowed: false,
        message: "Partida nao encontrada.",
      };
    }

    if (match.phase === "GROUP") {
      return { allowed: true as const };
    }

    const groupMatches = await matchesRepository.listGroupMatches();
    const hasPendingGroupMatch = groupMatches.some(
      (groupMatch) => groupMatch.homeScore === null || groupMatch.awayScore === null,
    );

    if (hasPendingGroupMatch) {
      return {
        allowed: false,
        message: "A 2a fase so pode receber resultados depois que todos os jogos da 1a fase estiverem finalizados.",
      };
    }

    return { allowed: true as const };
  },

  async simulate(userId: string, predictions?: SimulationPrediction[]) {
    const matches = (await matchesRepository.list()) as SimulationMatch[];
    const userPredictions = predictions ?? ((await predictionsRepository.listByUser(userId)) as SimulationPrediction[]);
    const teams = await teamsRepository.listFifaRankings();
    const rankingByTeam = new Map<string, number>(
      teams.map((team: { normalizedName: string; fifaRanking: number }) => [team.normalizedName, team.fifaRanking]),
    );
    const resolveRanking: RankingResolver = (team: string) =>
      rankingByTeam.get(normalizeTeamName(team)) ?? getFifaRankingPosition(team);

    return buildSimulationData(matches, userPredictions, resolveRanking);
  },

  async simulateOfficial() {
    const matches = (await matchesRepository.list()) as Array<SimulationMatch & { homeScore: number | null; awayScore: number | null }>;

    const officialPredictions: SimulationPrediction[] = matches
      .filter((match) => match.homeScore !== null && match.awayScore !== null)
      .map((match) => ({
        matchId: match.id,
        homeGuess: match.homeScore!,
        awayGuess: match.awayScore!,
      }));

    const teams = await teamsRepository.listFifaRankings();
    const rankingByTeam = new Map<string, number>(
      teams.map((team: { normalizedName: string; fifaRanking: number }) => [team.normalizedName, team.fifaRanking]),
    );
    const resolveRanking: RankingResolver = (team: string) =>
      rankingByTeam.get(normalizeTeamName(team)) ?? getFifaRankingPosition(team);

    return buildSimulationData(matches, officialPredictions, resolveRanking);
  },

  create(data: {
    phase: "GROUP" | "ROUND_OF_16" | "QUARTER_FINAL" | "SEMI_FINAL" | "THIRD_PLACE" | "FINAL";
    groupName?: string | undefined;
    homeTeam: string;
    awayTeam: string;
    kickoffAt: string;
    order: number;
  }) {
    return matchesRepository.create(data);
  },

  async updateResult(input: {
    matchId: number;
    homeScore: number;
    awayScore: number;
    homeYellowCards?: number | null | undefined;
    awayYellowCards?: number | null | undefined;
    homeRedCards?: number | null | undefined;
    awayRedCards?: number | null | undefined;
    adminId: string;
  }) {
    const match = await matchesRepository.updateResult(input.matchId, {
      homeScore: input.homeScore,
      awayScore: input.awayScore,
      ...(input.homeYellowCards !== undefined ? { homeYellowCards: input.homeYellowCards } : {}),
      ...(input.awayYellowCards !== undefined ? { awayYellowCards: input.awayYellowCards } : {}),
      ...(input.homeRedCards !== undefined ? { homeRedCards: input.homeRedCards } : {}),
      ...(input.awayRedCards !== undefined ? { awayRedCards: input.awayRedCards } : {}),
    });

    await matchesRepository.createAuditLog({
      adminId: input.adminId,
      action: "UPDATE_RESULT",
      entity: "MATCH",
      entityId: String(match.id),
      payload: JSON.stringify({
        homeScore: input.homeScore,
        awayScore: input.awayScore,
        homeYellowCards: input.homeYellowCards,
        awayYellowCards: input.awayYellowCards,
        homeRedCards: input.homeRedCards,
        awayRedCards: input.awayRedCards,
      }),
    });

    await rankingService.recalculateScoresForMatch(match.id);
    return match;
  },
};

export { buildSimulationData };
