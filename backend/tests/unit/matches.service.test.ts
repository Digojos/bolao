import { describe, expect, it } from "vitest";
import { buildSimulationData } from "../../src/modules/matches/services/matches.service";

describe("matchesService simulation", () => {
  it("deve classificar grupos e montar confrontos previstos", () => {
    const matches = [
      {
        id: 1,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Japao",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
      },
      {
        id: 2,
        groupName: "A",
        homeTeam: "Mexico",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-11T22:00:00Z"),
      },
      {
        id: 3,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-15T19:00:00Z"),
      },
      {
        id: 4,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-15T22:00:00Z"),
      },
      {
        id: 5,
        groupName: "A",
        homeTeam: "Brasil",
        awayTeam: "Gana",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 6,
        groupName: "A",
        homeTeam: "Japao",
        awayTeam: "Mexico",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 7,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Chile",
        kickoffAt: new Date("2026-06-11T19:00:00Z"),
      },
      {
        id: 8,
        groupName: "B",
        homeTeam: "Alemanha",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-11T22:00:00Z"),
      },
      {
        id: 9,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Alemanha",
        kickoffAt: new Date("2026-06-15T19:00:00Z"),
      },
      {
        id: 10,
        groupName: "B",
        homeTeam: "Chile",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-15T22:00:00Z"),
      },
      {
        id: 11,
        groupName: "B",
        homeTeam: "Franca",
        awayTeam: "Canada",
        kickoffAt: new Date("2026-06-20T19:00:00Z"),
      },
      {
        id: 12,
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
    expect(result.bracket).toHaveLength(1);
    expect(result.bracket[0]?.matches[0]).toEqual({
      homeTeam: "Brasil",
      awayTeam: "Alemanha",
      source: "A 1º x B 2º",
    });
    expect(result.bracket[0]?.matches[1]).toEqual({
      homeTeam: "Franca",
      awayTeam: "Gana",
      source: "B 1º x A 2º",
    });
  });
});