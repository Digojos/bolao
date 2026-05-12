"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesService = void 0;
exports.buildSimulationData = buildSimulationData;
const matches_repository_1 = require("../repositories/matches.repository");
const predictions_repository_1 = require("../../predictions/repositories/predictions.repository");
const ranking_service_1 = require("../../ranking/services/ranking.service");
function createTeamStats(team) {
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
function sortStandingRows(a, b) {
    return (b.points - a.points ||
        (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst) ||
        b.goalsFor - a.goalsFor ||
        a.team.localeCompare(b.team, "pt-BR"));
}
function buildSimulationData(matches, predictions) {
    const predictionMap = new Map();
    for (const prediction of predictions) {
        predictionMap.set(prediction.matchId, prediction);
    }
    const missingMatches = matches
        .filter((match) => !predictionMap.has(match.id))
        .map((match) => `${match.homeTeam} x ${match.awayTeam}`);
    const groups = new Map();
    for (const match of matches) {
        const prediction = predictionMap.get(match.id);
        if (!prediction) {
            continue;
        }
        if (!groups.has(match.groupName)) {
            groups.set(match.groupName, new Map());
        }
        const table = groups.get(match.groupName);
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
        }
        else if (prediction.homeGuess < prediction.awayGuess) {
            away.won += 1;
            away.points += 3;
            home.lost += 1;
        }
        else {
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
    const qualifiersByGroup = new Map();
    for (const group of groupRows) {
        qualifiersByGroup.set(group.groupName, {
            winner: group.standings[0]?.team ?? "",
            runnerUp: group.standings[1]?.team ?? "",
        });
    }
    const pairings = [];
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
exports.matchesService = {
    list() {
        return matches_repository_1.matchesRepository.list();
    },
    async simulate(userId, predictions) {
        const matches = (await matches_repository_1.matchesRepository.listGroupMatches());
        const userPredictions = predictions ?? (await predictions_repository_1.predictionsRepository.listByUser(userId));
        return buildSimulationData(matches, userPredictions);
    },
    create(data) {
        return matches_repository_1.matchesRepository.create(data);
    },
    async updateResult(input) {
        const match = await matches_repository_1.matchesRepository.updateResult(input.matchId, {
            homeScore: input.homeScore,
            awayScore: input.awayScore,
        });
        await matches_repository_1.matchesRepository.createAuditLog({
            adminId: input.adminId,
            action: "UPDATE_RESULT",
            entity: "MATCH",
            entityId: String(match.id),
            payload: JSON.stringify({ homeScore: input.homeScore, awayScore: input.awayScore }),
        });
        await ranking_service_1.rankingService.recalculateScoresForMatch(match.id);
        return match;
    },
};
//# sourceMappingURL=matches.service.js.map