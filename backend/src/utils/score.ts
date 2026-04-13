export function scoreMatchPrediction(
  homeGuess: number,
  awayGuess: number,
  realHome: number,
  realAway: number,
): number {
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
