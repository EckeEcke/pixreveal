export const ROOM_ID_LENGTH = 5;
export const PLAYER_ID_LENGTH = 5;

export type ApinatorCluster = "us" | "eu";
export type RoomMode = "party" | "online";

// 1st character of a room id: Apinator cluster
const CLUSTER_PREFIXES: Record<ApinatorCluster, string> = {
  us: "U",
  eu: "E",
};

// 2nd character of a room id: game mode
const MODE_PREFIXES: Record<RoomMode, string> = {
  party: "P",
  online: "O",
};

const ALPHABET = "ABCDEFGHJKLMNPQRTVWXY346789";

const generateRandomCode = (length: number) => {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  }
  return result;
};

export const normalizeRoomId = (value: string, length: number) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, length);

// Room id layout: [cluster][mode][random...], e.g. "EP7KD" = eu, party
export const generateRoomId = (cluster: ApinatorCluster, mode: RoomMode) => {
  return `${CLUSTER_PREFIXES[cluster]}${MODE_PREFIXES[mode]}${generateRandomCode(ROOM_ID_LENGTH - 2)}`;
};

export const parseClusterFromRoomId = (roomId: string): ApinatorCluster => {
  return roomId.startsWith(CLUSTER_PREFIXES.us) ? "us" : "eu";
};

// Returns null for ids without a mode marker (e.g. rooms created before this change).
export const parseModeFromRoomId = (roomId: string): RoomMode | null => {
  const marker = roomId.charAt(1).toUpperCase();
  if (marker === MODE_PREFIXES.party) return "party";
  if (marker === MODE_PREFIXES.online) return "online";
  return null;
};

export const generatePlayerId = () => generateRandomCode(PLAYER_ID_LENGTH);