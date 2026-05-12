import { matchesRepository } from "../repositories/matches.repository";
import { predictionsRepository } from "../../predictions/repositories/predictions.repository";
import { rankingService } from "../../ranking/services/ranking.service";

type SimulationPrediction = {
  matchId: number;
  homeGuess: number;
  awayGuess: number;
};

type SimulationMatch = {
  id: number;
  groupName: string;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: Date;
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
  };
}

function sortStandingRows(a: TeamStats, b: TeamStats) {
  return (
    b.points - a.points ||
    (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
    b.goalsFor - a.goalsFor ||
    a.team.localeCompare(b.team, "pt-BR")
  );
}

function buildSimulationData(matches: SimulationMatch[], predictions: SimulationPrediction[]) {
  const predictionMap = new Map<number, SimulationPrediction>();
  for (const prediction of predictions) {
    predictionMap.set(prediction.matchId, prediction);
  }

  const missingMatches = matches
    .filter((match) => !predictionMap.has(match.id))
    .map((match) => `${match.homeTeam} x ${match.awayTeam}`);

  const groups = new Map<string, Map<string, TeamStats>>();

  for (const match of matches) {
    const prediction = predictionMap.get(match.id);
    if (!prediction) {
      continue;
    }

    if (!groups.has(match.groupName)) {
      groups.set(match.groupName, new Map());
    }

    const table = groups.get(match.groupName)!;
    const home = table.get(match.homeTeam) ?? createTeamStats(match.homeTeam);
    const away = table.get(match.awayTeam) ?? createTeamStats(match.awayTeam);

    home.played += 1;
    away.played += 1;
    home.goalsFor += prediction.homeGuess;
    home.goalsAgainst += prediction.awayGuess;
    away.goalsFor += prediction.awayGuess;
    away.goalsAgainst += prediction.homeGuess;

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
      const standings = [...table.values()].sort(sortStandingRows).map((row, index) => ({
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

  const qualifiersByGroup = new Map<string, { winner: string; runnerUp: string }>();
  for (const group of groupRows) {
    qualifiersByGroup.set(group.groupName, {
      winner: group.standings[0]?.team ?? "",
      runnerUp: group.standings[1]?.team ?? "",
    });
  }

  const pairings: Array<{
    label: string;
    matches: Array<{ homeTeam: string; awayTeam: string; source: string }>;
  }> = [];

  const groupNames = groupRows.map((group) => group.groupName);
  for (let index = 0; index < groupNames.length; index += 2) {
    const firstGroup = groupNames[index];
    const secondGroup = groupNames[index + 1];

    if (!firstGroup || !secondGroup) {
      break;
    }

    const first = qualifiersByGroup.get(firstGroup);
    const second = qualifiersByGroup.get(secondGroup);
    if (!first || !second) {
      continue;
    }

    pairings.push({
      label: `${firstGroup} / ${secondGroup}`,
      matches: [
        {
          homeTeam: first.winner,
          awayTeam: second.runnerUp,
          source: `${firstGroup} 1º x ${secondGroup} 2º`,
        },
        {
          homeTeam: second.winner,
          awayTeam: first.runnerUp,
          source: `${secondGroup} 1º x ${firstGroup} 2º`,
        },
      ],
    });
  }

  return {
    groups: groupRows,
    bracket: pairings,
    missingMatches,
  };
}

export const matchesService = {
  list() {
    return matchesRepository.list();
  },

  async simulate(userId: string, predictions?: SimulationPrediction[]) {
    const matches = (await matchesRepository.listGroupMatches()) as SimulationMatch[];
    const userPredictions = predictions ?? ((await predictionsRepository.listByUser(userId)) as SimulationPrediction[]);

    return buildSimulationData(matches, userPredictions);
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
    adminId: string;
  }) {
    const match = await matchesRepository.updateResult(input.matchId, {
      homeScore: input.homeScore,
      awayScore: input.awayScore,
    });

    await matchesRepository.createAuditLog({
      adminId: input.adminId,
      action: "UPDATE_RESULT",
      entity: "MATCH",
      entityId: String(match.id),
      payload: JSON.stringify({ homeScore: input.homeScore, awayScore: input.awayScore }),
    });

    await rankingService.recalculateScoresForMatch(match.id);
    return match;
  },
};

export { buildSimulationData };
