import { toast } from "vue3-toastify"
import { isHostFlag } from "@/utils/realtime"
import {
  MAX_PLAYERS_REGULAR,
  MAX_PLAYERS_PARTY_NON_HOST,
  NO_HOST_GRACE_MS,
} from "@/stores/channel.constants"
import type { Ref } from "vue"
import type { Router } from "vue-router"
import type { Player } from "@/types/player"
import type { AvatarSpriteSheet } from "@/utils/avatar"
import type { PlayerAvatarEffect, PlayerNameEffect } from "@/data/unlockables"

interface PresenceMember {
  name: string
  avatar: number
  avatarSpriteSheet?: AvatarSpriteSheet
  nameEffect?: PlayerNameEffect
  avatarEffect?: PlayerAvatarEffect
  host: string | boolean | number
  rounds?: number | string
  duration?: number | string
}

interface PresenceHash {
  [playerId: string]: PresenceMember | undefined
}

interface ConfigStore {
  maxRounds: number
  revealTime: number
}

interface LoadingState {
  isLoading: Ref<boolean>
  isReconnecting: boolean
  setReconnecting(): void
  clear(): void
}

interface PlayerManagement {
  playersOnline: Ref<Player[]>
  rehydrateAllowedIds(): void
  lockAllowedIdsForRunningGame(): void
}

interface SessionPersistence {
  readSession(): PersistedSession | null
  updateGameRunning(
    value: boolean,
    opts: { mode: string; isHost: boolean },
  ): void
}

interface PersistedSession {
  wasInGame: boolean
  mode: "regular" | "party"
  lastRole: "host" | "player"
  roomId: string
  userData: any
}

export interface UseSubscriptionLifecycleOptions {
  isHost: Ref<boolean>
  mode: Ref<"regular" | "party">
  playerId: Ref<string>
  onlineGameRunning: Ref<boolean>
  subscribeTimeoutId: Ref<number | null>
  noHostGraceTimeoutId: Ref<number | null>
  channel: any
  configStore: ConfigStore
  playerMgmt: PlayerManagement
  sessionPersistence: SessionPersistence
  loading: LoadingState
  router: Router
  reset(): void
  setGameRunning(value: boolean): void
  onResubscribed?(): void
  onPartyLobbySyncRequired?(): void
  onPartySyncRequired?(): void
}

const ENTRY_AND_JOIN_ROUTES = [
  "/",
  "/play-party",
  "/play-party/join",
  "/play-online",
  "/play-online/join",
]

const PARTY_GAME_ENTRY_ROUTES = [
  "/",
  "/play-party",
  "/play-party/join",
]

export function syncPlayersFromHash(
  hash: PresenceHash,
  configStore: ConfigStore,
): Player[] {
  return Object.keys(hash).reduce<Player[]>((acc, id) => {
    const member = hash[id]
    if (!member) return acc

    const memberIsHost = isHostFlag(member.host)

    if (memberIsHost) {
      const rounds = Number(member.rounds)
      const duration = Number(member.duration)
      if (Number.isInteger(rounds) && rounds > 0) configStore.maxRounds = rounds
      if (Number.isInteger(duration) && duration > 0) configStore.revealTime = duration
    }

    acc.push({
      playerId: id,
      username: member.name,
      avatarIndex: member.avatar,
      avatarSpriteSheet: member.avatarSpriteSheet ?? "classic",
      nameEffect: member.nameEffect ?? "none",
      avatarEffect: member.avatarEffect ?? "none",
      isHost: memberIsHost,
      isOnline: true,
      points: 0,
      hasFinished: false,
      correctAnswers: 0,
      answerHistory: [],
    })

    return acc
  }, [])
}

export function isLobbyFull(
  hash: PresenceHash,
  mode: "regular" | "party",
  isHost: boolean,
  onlineGameRunning: boolean,
): boolean {
  if (isHost || onlineGameRunning) return false

  const ids = Object.keys(hash)
  const totalMembers = ids.length
  const nonHostMembers = ids.filter((id) => !isHostFlag(hash[id]?.host)).length

  return mode === "party"
    ? nonHostMembers > MAX_PLAYERS_PARTY_NON_HOST
    : totalMembers > MAX_PLAYERS_REGULAR
}

export function hasHostInHash(hash: PresenceHash): boolean {
  return Object.keys(hash).some((id) => isHostFlag(hash[id]?.host))
}

export function useSubscriptionLifecycle({
  isHost,
  mode,
  playerId,
  onlineGameRunning,
  subscribeTimeoutId,
  noHostGraceTimeoutId,
  channel,
  configStore,
  playerMgmt,
  sessionPersistence,
  loading,
  router,
  reset,
  setGameRunning,
  onResubscribed,
  onPartyLobbySyncRequired,
  onPartySyncRequired,
}: UseSubscriptionLifecycleOptions): void {
  channel.bind("realtime:subscription_succeeded", (members: any) => {
    if (subscribeTimeoutId.value) {
      window.clearTimeout(subscribeTimeoutId.value)
      subscribeTimeoutId.value = null
    }

    const hash: PresenceHash = members.presence?.hash ?? {}

    if (isLobbyFull(hash, mode.value, isHost.value, onlineGameRunning.value)) {
      toast.error("Room is already full")
      reset()
      router.push("/")
      return
    }

    const hostPresent = hasHostInHash(hash)
    if (!isHost.value && !hostPresent) {
      if (!loading.isReconnecting) loading.setReconnecting()

      if (noHostGraceTimeoutId.value) {
        window.clearTimeout(noHostGraceTimeoutId.value)
      }

      noHostGraceTimeoutId.value = window.setTimeout(() => {
        noHostGraceTimeoutId.value = null

        const stillNoHost = !playerMgmt.playersOnline.value.some(
          (p) => p.isHost,
        )
        if (stillNoHost) {
          if (!loading.isReconnecting) loading.setReconnecting()
          channel.trigger("client-party-state-request", {
            requestedBy: playerId.value,
          })
        }
      }, NO_HOST_GRACE_MS)
    }

    playerMgmt.playersOnline.value = syncPlayersFromHash(hash, configStore)

    if (isHost.value && onlineGameRunning.value) {
      playerMgmt.rehydrateAllowedIds()
    } else {
      playerMgmt.lockAllowedIdsForRunningGame()
    }

    const persisted = sessionPersistence.readSession()
    if (persisted?.wasInGame && persisted.mode === mode.value) setGameRunning(true)
    const needsPartySync = mode.value === "party" && !isHost.value && onlineGameRunning.value
    if (needsPartySync) onPartySyncRequired?.()
    else {
      const needsPartyLobbySync = mode.value === "party" && !isHost.value
      if (needsPartyLobbySync) onPartyLobbySyncRequired?.()
      if (loading.isReconnecting) loading.clear()
    }

    if (isHost.value && onlineGameRunning.value) {
      onResubscribed?.()
    }

    if (persisted?.wasInGame && persisted.mode === mode.value) {
      if (mode.value === "party") {
        const currentPath = router.currentRoute.value.path
        const isOnEntryRoute = PARTY_GAME_ENTRY_ROUTES.includes(currentPath)

        if (isOnEntryRoute) {
          router.push(
            persisted.lastRole === "host" ? "/party-host" : "/party-player",
          )
        }

        channel.trigger("client-party-state-request", {
          requestedBy: playerId.value,
        })
      }
    }

    const totalMembers = Object.keys(hash).length

    if (mode.value === "party" && onlineGameRunning.value) {
      channel.trigger("client-party-state-request", {
        requestedBy: playerId.value,
      })
    }

    if (!isHost.value && (!hostPresent || totalMembers <= 1)) {
      channel.trigger("client-party-state-request", {
        requestedBy: playerId.value,
      })
    }

    const currentPath = router.currentRoute.value.path
    if (ENTRY_AND_JOIN_ROUTES.includes(currentPath)) {
      if (!needsPartySync) loading.clear()
      router.push(mode.value === "party" ? "/party-lobby" : "/lobby")
    }
  })

  channel.bind("realtime:subscription_error", (err: any) => {
    if (subscribeTimeoutId.value) {
      window.clearTimeout(subscribeTimeoutId.value)
      subscribeTimeoutId.value = null
    }

    if (mode.value === "party" && onlineGameRunning.value && err?.type !== "AuthError") {
      loading.setReconnecting()
      onPartySyncRequired?.()
      return
    }

    if (err?.type === "AuthError") {
      toast.error(
        "Auth failed (invalid signature). Check APINATOR_SECRET matches your VITE_APINATOR_KEY.",
        { icon: "🔑" },
      )
    } else {
      toast.error("Failed to join room. Please try again.", { icon: "🚫" })
    }

    reset()
    router.push("/")
  })

  channel.bind("realtime:error", (err: any) => {
    console.error("[channel] realtime_error", err)
  })
}