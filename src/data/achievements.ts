export type AchievementId =
  | "edit-player"
  | "play-singleplayer"
  | "speed-demon"
  | "perfect-round"
  | "play-daily"
  | "play-party"
  | "play-online"
  | "win-party"
  | "win-online"
  | "completionist";

export type Achievement = {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "edit-player",
    title: "Edit Player",
    description: "Change your name and avatar.",
    icon: "🎭",
  },
  {
    id: "play-singleplayer",
    title: "Welcome to PixReveal",
    description: "Play a game in any singleplayer mode.",
    icon: "👋",
  },
  {
    id: "speed-demon",
    title: "Speed Demon",
    description: "Correctly identify a drawing within the first 2 seconds in a singleplayer game.",
    icon: "💨",
  },
  {
    id: "perfect-round",
    title: "Perfect Round",
    description: "Answer every question correctly in a singleplayer game.",
    icon: "💯",
  },
  {
    id: "play-daily",
    title: "Daily Challenger",
    description: "Play the Daily Challenge.",
    icon: "📅",
  },
  {
    id: "play-party",
    title: "Party Gamer",
    description: "Play a Party match as a player.",
    icon: "🎉",
  },
  {
    id: "play-online",
    title: "Online Gamer",
    description: "Play an Online match.",
    icon: "🌐",
  },
  {
    id: "win-party",
    title: "Win a Party Game",
    description: "Finish a Party game in first place.",
    icon: "🏆",
  },
  {
    id: "win-online",
    title: "Win an Online Game",
    description: "Finish an Online game in first place.",
    icon: "👑",
  },
  {
    id: "completionist",
    title: "Completionist",
    description: "Unlock all achievements.",
    icon: "🏁",
  },
];