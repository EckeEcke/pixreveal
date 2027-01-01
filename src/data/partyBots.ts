import type { PartyPlayer } from "@/types/party";
import type { RoundOption } from "@/types/game";
import type { PowerupType } from "@/composables/usePowerups";

export interface PartyBotBehavior {
  // Conditional chance at each checkpoint, rolled once per round (not per tick).
  buzzChances: { revealed: number; chance: number }[];
  correctChance: number;
  // Chance to use one owned power-up during a round.
  powerupChance: number;
  buzzDelayMs: [number, number];
  answerDelayMs: [number, number];
}

export type PartyBot = Pick<PartyPlayer,
  "playerId" | "username" | "avatarIndex" | "avatarSpriteSheet" | "nameEffect" | "avatarEffect"
> & { behavior: PartyBotBehavior };

// These profiles are assigned independently of the random name and avatar.
// No attempts before 50% is revealed; early chances stay low even in a full lobby.
export const PARTY_BOT_BEHAVIORS: readonly PartyBotBehavior[] = [
  {
    buzzChances: [0, 0, 0, 0, 0.01, 0.04, 0.15, 0.35, 0.65, 1]
      .map((chance, i) => ({ revealed: (i + 1) / 10, chance })),
    correctChance: 0.65,
    powerupChance: 0.65,
    buzzDelayMs: [500, 1000],
    answerDelayMs: [650, 1800],
  },
  {
    buzzChances: [0, 0, 0, 0, 0, 0.01, 0.05, 0.20, 0.50, 1]
      .map((chance, i) => ({ revealed: (i + 1) / 10, chance })),
    correctChance: 0.85,
    powerupChance: 0.40,
    buzzDelayMs: [650, 1150],
    answerDelayMs: [900, 2200],
  },
  {
    buzzChances: [0, 0, 0, 0, 0.005, 0.02, 0.08, 0.28, 0.60, 1]
      .map((chance, i) => ({ revealed: (i + 1) / 10, chance })),
    correctChance: 0.75,
    powerupChance: 0.85,
    buzzDelayMs: [550, 1050],
    answerDelayMs: [700, 2000],
  },
];

// Multipliers apply while the effect is active; multiple effects combine.
export const PARTY_BOT_ACCURACY_MULTIPLIERS: Record<PowerupType, number> = {
  darken: 0.70,
  rotate: 0.85,
  xlz: 0.65,
  devil: 0.75,
  fart: 0.90,
  freeze: 1, // Frozen bots cannot answer at all.
  angel: 1,
  wheel: 1,
};

export function getPartyBotCorrectChance(baseChance: number, effects: PowerupType[]): number {
  return Math.max(0, Math.min(1, effects.reduce(
    (chance, effect) => chance * PARTY_BOT_ACCURACY_MULTIPLIERS[effect], baseChance,
  )));
}

export function choosePartyBotAnswer(
  options: RoundOption[], correctChance: number, random = Math.random,
): RoundOption | undefined {
  const correct = random() < correctChance;
  const candidates = options.filter(option => option.isCorrect === correct);
  const pool = candidates.length ? candidates : options;
  return pool[Math.floor(random() * pool.length)];
}
