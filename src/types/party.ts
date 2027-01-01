import type { AvatarSpriteSheet } from "@/utils/avatar";
import type { PlayerNameEffect, PlayerAvatarEffect } from "@/data/unlockables";

export type BuzzerState = "open" | "locked" | "answering";

export type PartyPlayer = {
  playerId: string;
  username: string;
  avatarIndex: number;
  avatarSpriteSheet?: AvatarSpriteSheet;
  nameEffect?: PlayerNameEffect;
  avatarEffect?: PlayerAvatarEffect;
  points: number;
  wrongAnswers: number;
  correctAnswers: number;
  quickestAnswer: number | null;
  powerupsUsed: number;
  emojisSent: number;
  isDecrypter: boolean;
  devilVictim: boolean;
  devilSurvivor: boolean;
};

export type PartyPlayerStats = {
  playerId: string;
  username: string;
  avatarIndex: number;
  avatarSpriteSheet?: AvatarSpriteSheet;
  nameEffect?: PlayerNameEffect;
  avatarEffect?: PlayerAvatarEffect;
  wrongAnswers: number;
  correctAnswers: number;
  quickestAnswer: number | null;
  powerupsUsed: number;
  emojisSent: number;
  isDecrypter: boolean;
  devilVictim: boolean;
  devilSurvivor: boolean;
};

export type PartyStatePayload = {
  sentAt: number;
  isGameOver: boolean;
  roundIndex: number;
  buzzerState: BuzzerState;
  activePlayerId: string | null;
  answerDeadlineAt: number | null;
  darkenUntilAt?: number | null;
  darkenByPlayerId?: string | null;
  darkenUsedBy?: Record<string, boolean>;
  xlzCharges?: number;
  xlzByPlayerId?: string | null;
  xlzUsedBy?: Record<string, boolean>;
  devilCharges?: number;
  devilByPlayerId?: string | null;
  devilUsedBy?: Record<string, boolean>;
  angelPendingByPlayerId?: Record<string, boolean>;
  wheelPendingByPlayerId?: Record<string, boolean>;
  angelActiveForPlayerId?: string | null;
  wheelActiveForPlayerId?: string | null;
  freezeUntilAt?: number | null;
  freezeByPlayerId?: string | null;
  freezeUsedBy?: Record<string, boolean>;
  rotateUntilAt?: number | null;
  rotateByPlayerId?: string | null;
  rotateUsedBy?: Record<string, boolean>;
  fartCharges?: number;
  fartByPlayerId?: string | null;
  fartUsedBy?: Record<string, boolean>;
  playerLastSeen?: Record<string, number>;
  players: PartyPlayer[];
  roundTimeLimit: number;
  buzzerTimeLimit: number;
  isSuddenDeath?: boolean;
  suddenDeathPlayerIds?: string[];
  buzzTransitionPending?: boolean;
  buzzedPlayerIds?: string[];
};

export type PartyRoundSnapshot = {
  roundIndex: number;
  pixels: number[][];
  givenAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  elapsedMs: number | null;
  visiblePixelCount: number;
  player: {
    playerId: string;
    username: string;
    avatarIndex: number;
    avatarSpriteSheet?: AvatarSpriteSheet;
    nameEffect?: PlayerNameEffect;
    avatarEffect?: PlayerAvatarEffect;
  };
};