"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.tournamentFifaRankings = void 0;
exports.normalizeTeamName = normalizeTeamName;
exports.getFifaRankingPosition = getFifaRankingPosition;
exports.tournamentFifaRankings = [
    { name: "França", fifaRanking: 1 },
    { name: "Espanha", fifaRanking: 2 },
    { name: "Argentina", fifaRanking: 3 },
    { name: "Inglaterra", fifaRanking: 4 },
    { name: "Portugal", fifaRanking: 5 },
    { name: "Brasil", fifaRanking: 6 },
    { name: "Holanda", fifaRanking: 7 },
    { name: "Marrocos", fifaRanking: 8 },
    { name: "Bélgica", fifaRanking: 9 },
    { name: "Alemanha", fifaRanking: 10 },
    { name: "Croácia", fifaRanking: 11 },
    { name: "Colômbia", fifaRanking: 13 },
    { name: "Senegal", fifaRanking: 14 },
    { name: "México", fifaRanking: 15 },
    { name: "Estados Unidos", fifaRanking: 16 },
    { name: "Uruguai", fifaRanking: 17 },
    { name: "Japão", fifaRanking: 18 },
    { name: "Suíça", fifaRanking: 19 },
    { name: "Irã", fifaRanking: 21 },
    { name: "Turquia", fifaRanking: 22 },
    { name: "Equador", fifaRanking: 23 },
    { name: "Áustria", fifaRanking: 24 },
    { name: "República da Coreia", fifaRanking: 25 },
    { name: "Austrália", fifaRanking: 27 },
    { name: "Argélia", fifaRanking: 28 },
    { name: "Egito", fifaRanking: 29 },
    { name: "Canadá", fifaRanking: 30 },
    { name: "Noruega", fifaRanking: 31 },
    { name: "Panamá", fifaRanking: 33 },
    { name: "Costa do Marfim", fifaRanking: 34 },
    { name: "Suécia", fifaRanking: 38 },
    { name: "Paraguai", fifaRanking: 40 },
    { name: "República Tcheca", fifaRanking: 41 },
    { name: "Escócia", fifaRanking: 43 },
    { name: "Tunísia", fifaRanking: 44 },
    { name: "Rep. Democrática do Congo", fifaRanking: 46 },
    { name: "Uzbequistão", fifaRanking: 50 },
    { name: "Catar", fifaRanking: 55 },
    { name: "Iraque", fifaRanking: 57 },
    { name: "África do Sul", fifaRanking: 60 },
    { name: "Arábia Saudita", fifaRanking: 61 },
    { name: "Jordânia", fifaRanking: 63 },
    { name: "Bósnia e Herzegovina", fifaRanking: 65 },
    { name: "Cabo Verde", fifaRanking: 69 },
    { name: "Gana", fifaRanking: 74 },
    { name: "Curaçau", fifaRanking: 82 },
    { name: "Haiti", fifaRanking: 83 },
    { name: "Nova Zelândia", fifaRanking: 85 },
];
function normalizeTeamName(team) {
    return team
        .normalize("NFD")
        .replace(/[^\w\s.-]/g, "")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .toLowerCase();
}
const fifaRankByTeam = new Map(exports.tournamentFifaRankings.map((team) => [normalizeTeamName(team.name), team.fifaRanking]));
const fifaRankingAliases = new Map([
    ["republica da coreia", normalizeTeamName("República da Coreia")],
    ["republica tcheca", normalizeTeamName("República Tcheca")],
    ["rep. democratica do congo", normalizeTeamName("Rep. Democrática do Congo")],
    ["bosnia e herzegovina", normalizeTeamName("Bósnia e Herzegovina")],
    ["curacau", normalizeTeamName("Curaçau")],
]);
function getFifaRankingPosition(team) {
    const normalized = normalizeTeamName(team);
    const aliased = fifaRankingAliases.get(normalized) ?? normalized;
    return fifaRankByTeam.get(aliased) ?? Number.MAX_SAFE_INTEGER;
}
//# sourceMappingURL=fifa-ranking.js.map