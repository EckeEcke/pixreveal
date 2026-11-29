import { toast } from "vue3-toastify";
import { isHostFlag } from "@/utils/realtime";
import {
  MAX_PLAYERS_REGULAR,
  MAX_PLAYERS_PARTY_NON_HOST,
} from "@/stores/channel.constants";
import type { Ref } from "vue";
import type { Router } from "vue-router";
import type { Player } from "@/types/player";
import type { AvatarSpriteSheet } from "@/utils/avatar";
import type { PlayerAvatarEffect, PlayerNameEffect } from "@/data/unlockables";

interface RawMember {
  user_id: string;
  user_info: {
    name: string;
    avatar: number;
    avatarSpriteSheet?: AvatarSpriteSheet;
    avatarEffect?: PlayerAvatarEffect;
    nameEffect?: PlayerNameEffect;
    host: string | boolean | number;
  };
}

interface ChatMessage {
  id: string;
  username: string;
  text: string;
  isSystem: boolean;
  timestamp?: string;
}

interface PlayerManagement {
  playersOnline: Ref<Player[]>;
  addPlayer(player: Player): void;
  updatePlayer(playerId: string, updates: Partial<Player>): void;
  removePlayer(playerId: string): void;
  allowRejoinDuringRunningGame(playerId: string): void;
  allowedIdsDuringGame: Ref<Set<string> | null>;
}

interface LoadingState {
  isReconnecting: boolean;
  clear(): void;
}

export interface UseMemberEventsOptions {
  channel: any;
  isHost: Ref<boolean>;
  mode: Ref<"regular" | "party">;
  playerId: Ref<string>;
  onlineGameRunning: Ref<boolean>;
  noHostGraceTimeoutId: Ref<number | null>;
  messages: Ref<ChatMessage[]>;
  playerMgmt: PlayerManagement;
  loading: LoadingState;
  router: Router;
  reset(): void;
  /**
   * Called on the host when a new/rejoining member is let into the room
   * while a game is already running. Used to push game/round state to
   * the newly joined player (party mode only, wired in channel.ts).
   */
  onPlayerAllowedDuringRunningGame?: (player: Player) => void;
  getAdditionalPlayerCount?: () => number;
}

export function buildPlayerFromMember(member: RawMember): Player {
  return {
    playerId: member.user_id,
    username: member.user_info.name,
    avatarIndex: member.user_info.avatar,
    avatarSpriteSheet: member.user_info.avatarSpriteSheet ?? "classic",
    nameEffect: member.user_info.nameEffect ?? "none",
    avatarEffect: member.user_info.avatarEffect ?? "none",
    isHost: isHostFlag(member.user_info.host),
    isOnline: true,
    points: 0,
    hasFinished: false,
    correctAnswers: 0,
    answerHistory: [],
  };
}

export function buildJoinMessage(member: RawMember): ChatMessage {
  return {
    id: `sys-${Date.now()}`,
    username: "System",
    text: `${member.user_info.name} joined the lobby`,
    isSystem: true,
  };
}

export function isLobbyOverCapacityAfterJoin(
  playersOnline: Player[],
  mode: "regular" | "party",
  additionalPlayers = 0,
): boolean {
  if (mode === "party") {
    const nonHostCount = playersOnline.filter((p) => !p.isHost).length;
    return nonHostCount + additionalPlayers > MAX_PLAYERS_PARTY_NON_HOST;
  }
  return playersOnline.length > MAX_PLAYERS_REGULAR;
}

export function useMemberEvents({
  channel,
  isHost,
  mode,
  playerId,
  onlineGameRunning,
  noHostGraceTimeoutId,
  messages,
  playerMgmt,
  loading,
  router,
  reset,
  onPlayerAllowedDuringRunningGame,
  getAdditionalPlayerCount,
}: UseMemberEventsOptions): void {
  channel.bind("realtime:member_added", (member: RawMember) => {
    const player = buildPlayerFromMember(member);
    if (mode.value === "regular" && onlineGameRunning.value) {
      if (isHost.value) channel.trigger("client-join-blocked", { targetId: player.playerId });
      return;
    }
    playerMgmt.addPlayer(player);
    messages.value.push(buildJoinMessage(member));

    if (!isHost.value && player.isHost && noHostGraceTimeoutId.value !== null) {
      window.clearTimeout(noHostGraceTimeoutId.value);
      noHostGraceTimeoutId.value = null;
      if (loading.isReconnecting && !(mode.value === "party" && onlineGameRunning.value)) loading.clear();
    }

    if (!isHost.value) return;

    const overCapacity = isLobbyOverCapacityAfterJoin(
      playerMgmt.playersOnline.value,
      mode.value,
      getAdditionalPlayerCount?.() ?? 0,
    );

    if (overCapacity) {
      channel.trigger("client-join-blocked", { targetId: member.user_id });
      return;
    }

    if (onlineGameRunning.value) {
      playerMgmt.allowRejoinDuringRunningGame(member.user_id);
      onPlayerAllowedDuringRunningGame?.(player);
    }
  });

  channel.bind("realtime:member_removed", (member: any) => {
    const id: string = member.user_id ?? member.id;
    const departed = playerMgmt.playersOnline.value.find((p) => p.playerId === id);
    playerMgmt.removePlayer(id);
    if (mode.value === "regular" && onlineGameRunning.value && departed?.isHost && !isHost.value) {
      reset();
      router.push("/");
    }
  });

  channel.bind(
    "client-avatar-updated",
    (data: {
      playerId?: string;
      username?: string;
      avatarIndex?: number;
      avatarSpriteSheet?: AvatarSpriteSheet;
      nameEffect?: PlayerNameEffect;
      avatarEffect?: PlayerAvatarEffect;
    }) => {
      if (!data?.playerId) return;

      playerMgmt.updatePlayer(data.playerId, {
        ...(data.username !== undefined ? { username: data.username } : {}),
        ...(data.avatarIndex !== undefined
          ? { avatarIndex: data.avatarIndex }
          : {}),
        ...(data.avatarSpriteSheet !== undefined
          ? { avatarSpriteSheet: data.avatarSpriteSheet }
          : {}),
        ...(data.nameEffect !== undefined ? { nameEffect: data.nameEffect } : {}),
        ...(data.avatarEffect !== undefined ? { avatarEffect: data.avatarEffect } : {}),
      });
    },
  );

  channel.bind("client-join-blocked", (data: { targetId?: string }) => {
    if (!data?.targetId || String(data.targetId) !== playerId.value) return;
    toast.error("Room is already full");
    reset();
    router.push("/");
  });
}
