export type GameModeForStats = "singleplayer" | "party" | "online" | "daily";
export type WinModeForStats = "party" | "online";

type PlayerStats = {
  gamesPlayed: number;
  answeredQuestions: number;
  correctAnswers: number;
  bestSingleplayerScore: number;
  partyWins: number;
  onlineWins: number;
};

const STORAGE_KEY = "pixreveal:playerStats";
const DEFAULT_STATS: PlayerStats = {
  gamesPlayed: 0,
  answeredQuestions: 0,
  correctAnswers: 0,
  bestSingleplayerScore: 0,
  partyWins: 0,
  onlineWins: 0,
};

const getStoredStats = (): PlayerStats => {
  if (typeof window === "undefined") return { ...DEFAULT_STATS };

  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      gamesPlayed: Number(parsed.gamesPlayed) || 0,
      answeredQuestions: Number(parsed.answeredQuestions) || 0,
      correctAnswers: Number(parsed.correctAnswers) || 0,
      bestSingleplayerScore: Number(parsed.bestSingleplayerScore) || 0,
      partyWins: Number(parsed.partyWins) || 0,
      onlineWins: Number(parsed.onlineWins) || 0,
    };
  } catch (error) {
    console.error("Failed to read player stats", error);
    return { ...DEFAULT_STATS };
  }
};

const saveStats = (stats: PlayerStats) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (error) {
    console.error("Failed to save player stats", error);
  }
};

export const getPlayerStats = (): PlayerStats => getStoredStats();

export const recordCompletedGame = (_mode: GameModeForStats) => {
  const stats = getStoredStats();
  stats.gamesPlayed += 1;
  saveStats(stats);
};

export const recordAnswerStats = (correctAnswers: number, answeredQuestions: number) => {
  if (correctAnswers <= 0 && answeredQuestions <= 0) return;
  const stats = getStoredStats();
  stats.correctAnswers += Math.max(0, correctAnswers);
  stats.answeredQuestions += Math.max(0, answeredQuestions);
  saveStats(stats);
};

export const updateBestSingleplayerScore = (score: number) => {
  if (!Number.isFinite(score) || score <= 0) return;
  const stats = getStoredStats();
  stats.bestSingleplayerScore = Math.max(stats.bestSingleplayerScore, score);
  saveStats(stats);
};

export const recordWin = (mode: WinModeForStats) => {
  const stats = getStoredStats();
  if (mode === "party") stats.partyWins += 1;
  else stats.onlineWins += 1;
  saveStats(stats);
};
