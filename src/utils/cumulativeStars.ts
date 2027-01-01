const STORAGE_KEY = "pixreveal:cumulativeStars";

const getStoredStars = (): number => {
  if (typeof window === "undefined") return 0;

  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY) ?? 0);
    return Number.isFinite(value) && value >= 0 ? value : 0;
  } catch (error) {
    console.error("Failed to read cumulative stars", error);
    return 0;
  }
};

export const getCumulativeStars = (): number => getStoredStars();

export const addCumulativeStars = (earnedPoints: number): number => {
  if (!Number.isFinite(earnedPoints) || earnedPoints <= 0) {
    return getStoredStars();
  }

  const total = getStoredStars() + earnedPoints;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(total));
    } catch (error) {
      console.error("Failed to save cumulative stars", error);
    }
  }
  return total;
};
