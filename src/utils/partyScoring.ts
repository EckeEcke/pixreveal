export const getPartyDoublePointsStartRound = (
  maxRounds: number,
): number | null => (maxRounds >= 10 ? maxRounds - 4 : null);

export const isPartyDoublePointsRound = (
  currentRoundIndex: number,
  maxRounds: number,
): boolean => {
  const startRound = getPartyDoublePointsStartRound(maxRounds);
  return startRound !== null && currentRoundIndex + 1 >= startRound;
};

export const getPartyAnswerPoints = (
  isCorrect: boolean,
  currentRoundIndex: number,
  maxRounds: number,
): number => {
  if (!isCorrect) return -2;
  return isPartyDoublePointsRound(currentRoundIndex, maxRounds) ? 2 : 1;
};
