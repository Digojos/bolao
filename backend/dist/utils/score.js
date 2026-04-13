"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scoreMatchPrediction = scoreMatchPrediction;
function scoreMatchPrediction(homeGuess, awayGuess, realHome, realAway) {
    const exact = homeGuess === realHome && awayGuess === realAway;
    if (exact) {
        return 5;
    }
    const predictedDiff = Math.sign(homeGuess - awayGuess);
    const realDiff = Math.sign(realHome - realAway);
    if (predictedDiff === realDiff) {
        return 2;
    }
    return 0;
}
//# sourceMappingURL=score.js.map