import { describe, expect, it } from "vitest";
import { buildSimulationData } from "../../src/modules/matches/services/matches.service";

describe("matchesService simulation", () => {
  it("deve classificar grupos e montar confrontos previstos", () => {
    const matches = [
      {
        id: 1,
        phase: "GROUP",
        order: 1,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Japao",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
      },
      {
        id: 2,
        phase: "GROUP",
        order: 2,
        groupName: "A",
        homeTeam: "Mexico",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-11T22:00:00Z"),
      },
      {
        id: 3,
        phase: "GROUP",
        order: 3,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-15T19:00:00Z"),
      },
      {
        id: 4,
        phase: "GROUP",
        order: 4,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-15T22:00:00Z"),
      },
      {
        id: 5,
        phase: "GROUP",
        order: 5,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 6,
        phase: "GROUP",
        order: 6,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 7,
        phase: "GROUP",
        order: 7,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Chile",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
      },
      {
        id: 8,
        phase: "GROUP",
        order: 8,
        groupName: "B",
        homeTeam: "Alemanha",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-11T22:00:00Z"),
      },
      {
        id: 9,
        phase: "GROUP",
        order: 9,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Alemanha",
        kickoffAt: new Date("2026-06-15T19:00:00Z"),
      },
      {
        id: 10,
        phase: "GROUP",
        order: 10,
        groupName: "B",
        homeTeam: "Chile",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-15T22:00:00Z"),
      },
      {
        id: 11,
        phase: "GROUP",
        order: 11,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 12,
        phase: "GROUP",
        order: 12,
        groupName: "B",
        homeTeam: "Chile",
        awayTeam: "Alemanha",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
    ];

    const predictions = [
      { matchId: 1, homeGuess: 2, awayGuess: 0 },
      { matchId: 2, homeGuess: 1, awayGuess: 1 },
      { matchId: 3, homeGuess: 1, awayGuess: 0 },
      { matchId: 4, homeGuess: 0, awayGuess: 2 },
      { matchId: 5, homeGuess: 3, awayGuess: 1 },
      { matchId: 6, homeGuess: 1, awayGuess: 1 },
      { matchId: 7, homeGuess: 1, awayGuess: 0 },
      { matchId: 8, homeGuess: 2, awayGuess: 1 },
      { matchId: 9, homeGuess: 1, awayGuess: 1 },
      { matchId: 10, homeGuess: 0, awayGuess: 1 },
      { matchId: 11, homeGuess: 2, awayGuess: 0 },
      { matchId: 12, homeGuess: 1, awayGuess: 2 },
    ];

    const result = buildSimulationData(matches, predictions);

    expect(result.missingMatches).toEqual([]);
    expect(result.groups).toHaveLength(2);
    expect(result.groups[0]?.groupName).toBe("A");
    expect(result.groups[0]?.standings[0]?.team).toBe("Brasil");
    expect(result.groups[0]?.standings[1]?.team).toBe("Gana");
    expect(result.groups[1]?.groupName).toBe("B");
    expect(result.groups[1]?.standings[0]?.team).toBe("Franca");
    expect(result.groups[1]?.standings[1]?.team).toBe("Alemanha");
    expect(result.knockout.firstPhase.matches).toHaveLength(16);
    expect(result.knockout.firstPhase.matches[0]).toMatchObject({
      gameNumber: 73,
      homeTeam: "Gana",
      awayTeam: "Alemanha",
      homeSource: "2o do Grupo A",
      awaySource: "2o do Grupo B",
    });
    expect(result.knockout.firstPhase.matches[12]).toMatchObject({
      gameNumber: 85,
      homeTeam: "Franca",
    });
    expect(result.knockout.secondPhase[0]?.matches[0]).toMatchObject({
      gameNumber: 89,
      homeSource: "Vencedor do jogo 74",
      awaySource: "Vencedor do jogo 77",
    });
  });

  it("deve usar apenas os 8 melhores terceiros colocados para preencher os jogos elegiveis", () => {
    const matches = Array.from({ length: 12 }, (_, index) => {
      const groupName = String.fromCharCode(65 + index);
      const base = index * 6;

      return [
        {
          id: base + 1,
          phase: "GROUP" as const,
          order: base + 1,
          groupName,
          homeTeam: `${groupName}-1`,
          awayTeam: `${groupName}-2`,
          kickoffAt: new Date("2026-06-11T19:00:00Z"),
        },
        {
          id: base + 2,
          phase: "GROUP" as const,
          order: base + 2,
          groupName,
          homeTeam: `${groupName}-3`,
          awayTeam: `${groupName}-4`,
          kickoffAt: new Date("2026-06-11T22:00:00Z"),
        },
        {
          id: base + 3,
          phase: "GROUP" as const,
          order: base + 3,
          groupName,
          homeTeam: `${groupName}-1`,
          awayTeam: `${groupName}-3`,
          kickoffAt: new Date("2026-06-15T19:00:00Z"),
        },
        {
          id: base + 4,
          phase: "GROUP" as const,
          order: base + 4,
          groupName,
          homeTeam: `${groupName}-2`,
          awayTeam: `${groupName}-4`,
          kickoffAt: new Date("2026-06-15T22:00:00Z"),
        },
        {
          id: base + 5,
          phase: "GROUP" as const,
          order: base + 5,
          groupName,
          homeTeam: `${groupName}-1`,
          awayTeam: `${groupName}-4`,
          kickoffAt: new Date("2026-06-20T19:00:00Z"),
        },
        {
          id: base + 6,
          phase: "GROUP" as const,
          order: base + 6,
          groupName,
          homeTeam: `${groupName}-2`,
          awayTeam: `${groupName}-3`,
          kickoffAt: new Date("2026-06-20T19:00:00Z"),
        },
      ];
    }).flat();

    const thirdScores = [
      { group: "A", goalsFor: 5, goalsAgainst: 4 },
      { group: "B", goalsFor: 5, goalsAgainst: 3 },
      { group: "C", goalsFor: 4, goalsAgainst: 3 },
      { group: "D", goalsFor: 4, goalsAgainst: 4 },
      { group: "E", goalsFor: 3, goalsAgainst: 3 },
      { group: "F", goalsFor: 3, goalsAgainst: 4 },
      { group: "G", goalsFor: 2, goalsAgainst: 3 },
      { group: "H", goalsFor: 2, goalsAgainst: 4 },
      { group: "I", goalsFor: 1, goalsAgainst: 3 },
      { group: "J", goalsFor: 1, goalsAgainst: 4 },
      { group: "K", goalsFor: 0, goalsAgainst: 3 },
      { group: "L", goalsFor: 0, goalsAgainst: 4 },
    ];

    const predictions = thirdScores.flatMap((item, index) => {
      const base = index * 6;
      return [
        { matchId: base + 1, homeGuess: 1, awayGuess: 0 },
        { matchId: base + 2, homeGuess: 1, awayGuess: 0 },
        { matchId: base + 3, homeGuess: 1, awayGuess: 0 },
        { matchId: base + 4, homeGuess: 1, awayGuess: 0 },
        { matchId: base + 5, homeGuess: 1, awayGuess: 0 },
        { matchId: base + 6, homeGuess: item.goalsAgainst, awayGuess: item.goalsFor },
      ];
    });

    const result = buildSimulationData(matches, predictions);
    const referencedThirds = result.knockout.firstPhase.matches
      .map((match) => match.awaySource)
      .filter((source) => source.startsWith("3o do Grupo "))
      .map((source) => source.replace("3o do Grupo ", ""))
      .sort();

    expect(referencedThirds).toEqual(["A", "B", "C", "D", "E", "F", "G", "H"]);
  });

  it("deve usar o ranking fifa como ultimo desempate", () => {
    const matches = [
      {
        id: 1,
        phase: "GROUP" as const,
        order: 1,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Japao",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
      },
      {
        id: 2,
        phase: "GROUP" as const,
        order: 2,
        groupName: "A",
        homeTeam: "Mexico",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-11T22:00:00Z"),
      },
      {
        id: 3,
        phase: "GROUP" as const,
        order: 3,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-15T19:00:00Z"),
      },
      {
        id: 4,
        phase: "GROUP" as const,
        order: 4,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-15T22:00:00Z"),
      },
      {
        id: 5,
        phase: "GROUP" as const,
        order: 5,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 6,
        phase: "GROUP" as const,
        order: 6,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
    ];

    const predictions = [
      { matchId: 1, homeGuess: 1, awayGuess: 0 },
      { matchId: 2, homeGuess: 1, awayGuess: 0 },
      { matchId: 3, homeGuess: 0, awayGuess: 1 },
      { matchId: 4, homeGuess: 0, awayGuess: 1 },
      { matchId: 5, homeGuess: 1, awayGuess: 0 },
      { matchId: 6, homeGuess: 1, awayGuess: 0 },
    ];

    const result = buildSimulationData(matches, predictions);

    expect(result.groups[0]?.standings[1]?.team).toBe("Mexico");
    expect(result.groups[0]?.standings[2]?.team).toBe("Japao");
  });

  it("deve exigir indicacao de vencedor em empate no mata-mata para avancar no chaveamento", () => {
    const groupMatches = [
      { id: 1, phase: "GROUP" as const, order: 1, groupName: "A", homeTeam: "Brasil", awayTeam: "Japao", kickoffAt: new Date("2026-06-11T19:00:00Z") },
      { id: 2, phase: "GROUP" as const, order: 2, groupName: "A", homeTeam: "Mexico", awayTeam: "Gana", kickoffAt: new Date("2026-06-11T22:00:00Z") },
      { id: 3, phase: "GROUP" as const, order: 3, groupName: "A", homeTeam: "Brasil", awayTeam: "Mexico", kickoffAt: new Date("2026-06-15T19:00:00Z") },
      { id: 4, phase: "GROUP" as const, order: 4, groupName: "A", homeTeam: "Japao", awayTeam: "Gana", kickoffAt: new Date("2026-06-15T22:00:00Z") },
      { id: 5, phase: "GROUP" as const, order: 5, groupName: "A", homeTeam: "Brasil", awayTeam: "Gana", kickoffAt: new Date("2026-06-20T19:00:00Z") },
      { id: 6, phase: "GROUP" as const, order: 6, groupName: "A", homeTeam: "Japao", awayTeam: "Mexico", kickoffAt: new Date("2026-06-20T19:00:00Z") },
      { id: 7, phase: "GROUP" as const, order: 7, groupName: "B", homeTeam: "Franca", awayTeam: "Chile", kickoffAt: new Date("2026-06-11T19:00:00Z") },
      { id: 8, phase: "GROUP" as const, order: 8, groupName: "B", homeTeam: "Alemanha", awayTeam: "Canada", kickoffAt: new Date("2026-06-11T22:00:00Z") },
      { id: 9, phase: "GROUP" as const, order: 9, groupName: "B", homeTeam: "Franca", awayTeam: "Alemanha", kickoffAt: new Date("2026-06-15T19:00:00Z") },
      { id: 10, phase: "GROUP" as const, order: 10, groupName: "B", homeTeam: "Chile", awayTeam: "Canada", kickoffAt: new Date("2026-06-15T22:00:00Z") },
      { id: 11, phase: "GROUP" as const, order: 11, groupName: "B", homeTeam: "Franca", awayTeam: "Canada", kickoffAt: new Date("2026-06-20T19:00:00Z") },
      { id: 12, phase: "GROUP" as const, order: 12, groupName: "B", homeTeam: "Chile", awayTeam: "Alemanha", kickoffAt: new Date("2026-06-20T19:00:00Z") },
    ];

    const knockoutMatches = [
      { id: 101, phase: "ROUND_OF_16" as const, order: 73, groupName: null, homeTeam: "", awayTeam: "", kickoffAt: new Date("2026-06-28T19:00:00Z") },
      { id: 102, phase: "ROUND_OF_16" as const, order: 75, groupName: null, homeTeam: "", awayTeam: "", kickoffAt: new Date("2026-06-29T19:00:00Z") },
      { id: 103, phase: "ROUND_OF_16" as const, order: 90, groupName: null, homeTeam: "", awayTeam: "", kickoffAt: new Date("2026-07-04T19:00:00Z") },
    ];

    const predictionsBase = [
      { matchId: 1, homeGuess: 2, awayGuess: 0 },
      { matchId: 2, homeGuess: 1, awayGuess: 1 },
      { matchId: 3, homeGuess: 1, awayGuess: 0 },
      { matchId: 4, homeGuess: 0, awayGuess: 2 },
      { matchId: 5, homeGuess: 3, awayGuess: 1 },
      { matchId: 6, homeGuess: 1, awayGuess: 1 },
      { matchId: 7, homeGuess: 1, awayGuess: 0 },
      { matchId: 8, homeGuess: 2, awayGuess: 1 },
      { matchId: 9, homeGuess: 1, awayGuess: 1 },
      { matchId: 10, homeGuess: 0, awayGuess: 1 },
      { matchId: 11, homeGuess: 2, awayGuess: 0 },
      { matchId: 12, homeGuess: 1, awayGuess: 2 },
      { matchId: 101, homeGuess: 1, awayGuess: 1 },
    ];

    const resultWithoutWinner = buildSimulationData([...groupMatches, ...knockoutMatches], predictionsBase);
    const game90WithoutWinner = resultWithoutWinner.knockout.secondPhase[0]?.matches.find((item) => item.gameNumber === 90);
    expect(game90WithoutWinner?.homeTeam).toBe("Vencedor do jogo 73");

    const resultWithWinner = buildSimulationData([...groupMatches, ...knockoutMatches], [
      ...predictionsBase,
      { matchId: 101, homeGuess: 1, awayGuess: 1, winnerPick: "AWAY" as const },
    ]);
    const game90WithWinner = resultWithWinner.knockout.secondPhase[0]?.matches.find((item) => item.gameNumber === 90);
    expect(game90WithWinner?.homeTeam).toBe("Alemanha");
  });

  it("deve usar fair play como desempate antes do ranking fifa", () => {
    const matches = [
      {
        id: 1,
        phase: "GROUP" as const,
        order: 1,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Japao",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
        homeYellowCards: 1,
        awayYellowCards: 3,
        homeRedCards: 0,
        awayRedCards: 0,
      },
    ];

    const predictions = [
      { matchId: 1, homeGuess: 0, awayGuess: 0 },
    ];

    const result = buildSimulationData(matches, predictions);
    expect(result.groups[0]?.standings[0]?.team).toBe("Brasil");
    expect(result.groups[0]?.standings[1]?.team).toBe("Japao");
  });
});