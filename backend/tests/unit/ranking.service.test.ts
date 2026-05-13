import { beforeEach, describe, expect, it, vi } from "vitest";
import { rankingService } from "../../src/modules/ranking/services/ranking.service";
import { rankingRepository } from "../../src/modules/ranking/repositories/ranking.repository";

vi.mock("../../src/modules/ranking/repositories/ranking.repository", () => ({
  rankingRepository: {
    findUsersWithScore: vi.fn(),
    findLatestSettledMatchUpdate: vi.fn(),
    findUserWithScore: vi.fn(),
    findUserRoundScores: vi.fn(),
    findSettledPredictionBreakdownByUser: vi.fn(),
    findMatchWithPredictions: vi.fn(),
    transaction: vi.fn(),
    updatePredictionPoints: vi.fn(),
    findSettledPredictionsByUser: vi.fn(),
    upsertUserScore: vi.fn(),
    clearUserRoundScores: vi.fn(),
    createUserRoundScores: vi.fn(),
  },
}));

describe("rankingService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve retornar ranking com userId e lastUpdatedAt", async () => {
    vi.mocked(rankingRepository.findUsersWithScore).mockResolvedValue([
      {
        id: "u1",
        name: "Alice",
        email: "alice@example.com",
        userScore: { totalPoints: 12, exactHits: 2, outcomeHits: 1 },
      },
      {
        id: "u2",
        name: "Bruno",
        email: "bruno@example.com",
        userScore: { totalPoints: 10, exactHits: 1, outcomeHits: 2 },
      },
    ]);
    vi.mocked(rankingRepository.findLatestSettledMatchUpdate).mockResolvedValue({
      updatedAt: new Date("2026-07-01T13:45:00Z"),
    });

    const result = await rankingService.getRanking();

    expect(result.lastUpdatedAt).toBe("2026-07-01T13:45:00.000Z");
    expect(result.ranking).toEqual([
      {
        rank: 1,
        userId: "u1",
        name: "Alice",
        email: "alice@example.com",
        totalPoints: 12,
        exactHits: 2,
        outcomeHits: 1,
      },
      {
        rank: 2,
        userId: "u2",
        name: "Bruno",
        email: "bruno@example.com",
        totalPoints: 10,
        exactHits: 1,
        outcomeHits: 2,
      },
    ]);
  });

  it("deve retornar detalhamento do usuario com rounds e partidas", async () => {
    vi.mocked(rankingRepository.findUserWithScore).mockResolvedValue({
      id: "u1",
      name: "Alice",
      email: "alice@example.com",
      userScore: { totalPoints: 7, exactHits: 1, outcomeHits: 1 },
    });
    vi.mocked(rankingRepository.findUserRoundScores).mockResolvedValue([
      { roundKey: "GROUP_A", points: 5, exactHits: 1, outcomeHits: 0 },
      { roundKey: "ROUND_OF_16", points: 2, exactHits: 0, outcomeHits: 1 },
    ]);
    vi.mocked(rankingRepository.findSettledPredictionBreakdownByUser).mockResolvedValue([
      {
        homeGuess: 2,
        awayGuess: 0,
        points: 5,
        match: {
          id: 1,
          order: 1,
          phase: "GROUP",
          groupName: "A",
          homeTeam: "Brasil",
          awayTeam: "Japao",
          homeScore: 2,
          awayScore: 0,
          kickoffAt: new Date("2026-06-11T19:00:00Z"),
        },
      },
      {
        homeGuess: 1,
        awayGuess: 0,
        points: 2,
        match: {
          id: 73,
          order: 73,
          phase: "ROUND_OF_16",
          groupName: null,
          homeTeam: "Brasil",
          awayTeam: "Alemanha",
          homeScore: 2,
          awayScore: 1,
          kickoffAt: new Date("2026-06-28T19:00:00Z"),
        },
      },
    ]);

    const result = await rankingService.getUserBreakdown("u1");

    expect(result).toEqual({
      user: {
        userId: "u1",
        name: "Alice",
        email: "alice@example.com",
        totalPoints: 7,
        exactHits: 1,
        outcomeHits: 1,
      },
      rounds: [
        { roundKey: "GROUP_A", points: 5, exactHits: 1, outcomeHits: 0 },
        { roundKey: "ROUND_OF_16", points: 2, exactHits: 0, outcomeHits: 1 },
      ],
      matches: [
        {
          matchId: 1,
          gameNumber: 1,
          roundKey: "GROUP_A",
          phase: "GROUP",
          groupName: "A",
          homeTeam: "Brasil",
          awayTeam: "Japao",
          homeGuess: 2,
          awayGuess: 0,
          homeScore: 2,
          awayScore: 0,
          points: 5,
          kickoffAt: new Date("2026-06-11T19:00:00Z"),
        },
        {
          matchId: 73,
          gameNumber: 73,
          roundKey: "ROUND_OF_16",
          phase: "ROUND_OF_16",
          groupName: null,
          homeTeam: "Brasil",
          awayTeam: "Alemanha",
          homeGuess: 1,
          awayGuess: 0,
          homeScore: 2,
          awayScore: 1,
          points: 2,
          kickoffAt: new Date("2026-06-28T19:00:00Z"),
        },
      ],
    });
  });
});
