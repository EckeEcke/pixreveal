import { defineStore } from "pinia"
import { ref, computed, watch } from "vue"
import { useChannelStore } from "./channel"
import { useGameStore } from "./game"
import { useSoundStore } from "./sound"
import type { Round } from "@/types/game"
import { useConfigStore } from "./config"
import { useRouter } from "vue-router"
import {
  workerClearInterval,
  workerClearTimeout,
  workerSetInterval,
  workerSetTimeout,
} from "@/services/workerTimers"
import type {
  BuzzerState,
  PartyRoundSnapshot,
  PartyPlayer,
  PartyStatePayload,
} from "@/types/party"
import type { Player } from "@/types/player"
import { usePowerups } from "@/composables/usePowerups"
import { useBuzzerRetry } from "@/composables/useBuzzerRetry"
import { useAnswerRetry } from "@/composables/useAnswerRetry"
import { usePartyHeartbeat } from "@/composables/usePartyHeartbeat"
import { useSuddenDeath } from "@/composables/useSuddenDeath"
import { usePartyBots } from "@/composables/usePartyBots"
import type { PowerupType } from "@/composables/usePowerups"
import { MAX_PLAYERS_PARTY_NON_HOST } from "@/stores/channel.constants"
import { getPartyBotCorrectChance, type PartyBot } from "@/data/partyBots"
import { getPartyAnswerPoints } from "@/utils/partyScoring"
import { addCumulativeStars } from "@/utils/cumulativeStars"
import { useAchievementsStore } from "@/stores/achievements"

type PartyLobbyBot = Pick<
  PartyBot,
  "playerId" | "username" | "avatarIndex" | "avatarSpriteSheet" | "nameEffect" | "avatarEffect"
>

export const usePartyStore = defineStore("party", () => {
  const channelStore = useChannelStore()
  const achievementsStore = useAchievementsStore()
  const gameStore = useGameStore()
  const soundStore = useSoundStore()
  const configStore = useConfigStore()
  const router = useRouter()

  // ─── Core state ─────────────────────────────────────────────────────────────

  const players = ref<PartyPlayer[]>([])
  const buzzerState = ref<BuzzerState>("locked")
  const activePlayerId = ref<string | null>(null)
  const answerStartedAt = ref<number | null>(null)
  const hasAnswered = ref(false)
  const isRevealing = ref(true)
  const roundTimeLimit = ref(15)
  const buzzerTimeLimit = ref(15)
  const roundResult = ref<"correct" | "incorrect" | null>(null)
  const answerDeadlineAt = ref<number | null>(null)
  const buzzTransitionPending = ref(false)
  const wheelAnswerPending = ref(false)
  const buzzedPlayerIds = ref<string[]>([])
  const emojiStatistics = ref<string[]>([])
  const roundSnapshots = ref<PartyRoundSnapshot[]>([])
  const lastGivenAnswer = ref<string | null>(null)
  const lastAnswerPlayer = ref<PartyRoundSnapshot["player"] | null>(null)
  const lastAnswerIsCorrect = ref(false)
  const lastAnswerElapsedMs = ref<number | null>(null)
  const replayNavAllowedUntilAt = ref<number>(0)
  const remoteLobbyBots = ref<PartyLobbyBot[]>([])
  const remoteLobbyRevealStyle = ref<"classic" | "gravity" | "cell-split">("classic")

  let buzzerTimer: number | null = null
  let answerTimer: number | null = null
  let stateBroadcastInterval: number | null = null

  // ─── Derived ────────────────────────────────────────────────────────────────

  const isHost = computed(() => channelStore.isHost)
  const channel = computed(() => channelStore.activeChannel)

  const activePlayer = computed(() =>
    players.value.find((p) => p.playerId === activePlayerId.value)
  )

  // ─── Player helpers ──────────────────────────────────────────────────────────

  const incrementPlayerPowerupsUsed = (playerId: string) => {
    const player = players.value.find((p) => p.playerId === playerId)
    if (player) {
      player.powerupsUsed += 1
      broadcastPlayerScores()
    }
  }

  const incrementPlayerEmojisSent = (playerId: string) => {
    const player = players.value.find((p) => p.playerId === playerId)
    if (player) player.emojisSent += 1
  }

  // ─── Composables ────────────────────────────────────────────────────────────

  const heartbeat = usePartyHeartbeat({
    getPlayerId: () => channelStore.playerId,
    getIsHost: () => isHost.value,
    getChannel: () => channel.value,
    getOnlineGameRunning: () => channelStore.onlineGameRunning,
  })

  const powerups = usePowerups({
    getPlayerId: () => channelStore.playerId,
    getIsHost: () => isHost.value,
    getChannel: () => channel.value,
    getCurrentRoundIndex: () => gameStore.currentRoundIndex,
    getOnlineGameRunning: () => channelStore.onlineGameRunning,
    onBroadcastPartyState: (reason) => broadcastPartyState(reason),
    onIncrementPowerupsUsed: (playerId) =>
      incrementPlayerPowerupsUsed(playerId),
  })

  const buzzerRetry = useBuzzerRetry({
    getPlayerId: () => channelStore.playerId,
    getChannel: () => channel.value,
    getBuzzerState: () => buzzerState.value,
  })

  const answerRetry = useAnswerRetry({
    getPlayerId: () => channelStore.playerId,
    getChannel: () => channel.value,
    getIsHost: () => isHost.value,
    onResolveAnswer: (playerId, isCorrect, answer) =>
      resolveAnswer(playerId, isCorrect, answer),
  })

  const suddenDeath = useSuddenDeath({
    getChannel: () => channel.value,
    getCurrentRoundIndex: () => gameStore.currentRoundIndex,
    getCurrentRound: () => gameStore.currentRound,
    getPlayers: () => players.value,
    onAddSuddenDeathRound: () => gameStore.addSuddenDeathRound(),
    onOpenBuzzer: () => openBuzzer(),
    onBroadcastPartyState: (reason) => broadcastPartyState(reason),
    setIsRevealing: (v) => {
      isRevealing.value = v
    },
    setAnswerDeadlineAt: (v) => {
      answerDeadlineAt.value = v
    },
  })

  const humanLobbyPlayers = computed(() =>
    channelStore.playersOnline.filter((player: Player) => player.isOnline && !player.isHost)
  )
  const isPlayerFrozen = (id: string) =>
    typeof powerups.freezeUntilAt.value === "number" &&
    powerups.freezeUntilAt.value > Date.now() && powerups.freezeByPlayerId.value !== id

  const canPlayerBuzz = (id: string) =>
    players.value.some(player => player.playerId === id) &&
    !buzzedPlayerIds.value.includes(id) && !isPlayerFrozen(id) &&
    (!suddenDeath.isSuddenDeath.value || suddenDeath.suddenDeathPlayerIds.value.includes(id))

  const useBotPowerup = (id: string, type: PowerupType) => {
    if (!isHost.value || !channelStore.onlineGameRunning || isPlayerFrozen(id)) return false
    if (type === "darken" && powerups.isDarken.value) return false
    if (type === "rotate" && powerups.isRotate.value) return false
    const handlers = {
      darken: powerups.handleDarkenRequest,
      freeze: powerups.handleFreezeRequest,
      xlz: powerups.handleXlzRequest,
      devil: powerups.handleDevilRequest,
      rotate: powerups.handleRotateRequest,
      fart: powerups.handleFartRequest,
      angel: powerups.handleAngelRequest,
      wheel: powerups.handleWheelRequest,
    }
    handlers[type]({ playerId: id })
    return true
  }

  const resolveWheelResult = (segment: {
    playerId: string;
    outcome: number | "angel" | "devil";
  }) => {
    const activatorId = powerups.wheelActiveForPlayerId.value
    if (!activatorId) return false
    if (segment.outcome === "angel") {
      powerups.angelActiveForPlayerId.value = activatorId
    } else if (segment.outcome === "devil") {
      powerups.devilCharges.value += 1
      powerups.devilByPlayerId.value = activatorId
    } else {
      const target = players.value.find((player) => player.playerId === segment.playerId)
      if (target) target.points += segment.outcome
    }
    powerups.wheelActiveForPlayerId.value = null
    broadcastPlayerScores()
    broadcastPartyState("wheel-result")
    startAnswerPhase()
    return true
  }

  const botController = usePartyBots({
    canManage: () => isHost.value && channelStore.mode === "party" && !!channel.value && !channelStore.onlineGameRunning,
    canAct: () => isHost.value && channelStore.mode === "party" && !!channel.value && channelStore.onlineGameRunning && !gameStore.isGameOver,
    getHumanNames: () => humanLobbyPlayers.value.map(player => player.username),
    getRoundIndex: () => gameStore.currentRoundIndex,
    getBuzzerState: () => buzzerState.value,
    getActivePlayerId: () => activePlayerId.value,
    isAnswerReady: () => !buzzTransitionPending.value && roundResult.value === null,
    canParticipate: (id) => players.value.some(player => player.playerId === id) &&
      !buzzedPlayerIds.value.includes(id) &&
      (!suddenDeath.isSuddenDeath.value || suddenDeath.suddenDeathPlayerIds.value.includes(id)),
    isFrozen: isPlayerFrozen,
    getAnswerOptions: () => gameStore.currentRound?.options ?? [],
    getCorrectChance: (id, baseChance) => {
      const effects: PowerupType[] = []
      if (powerups.isDarken.value) effects.push("darken")
      if (powerups.isRotate.value) effects.push("rotate")
      if (powerups.isXlzActive.value) effects.push("xlz")
      if (powerups.isDevilActive.value) effects.push("devil")
      if (powerups.fartCharges.value > 0 && powerups.fartByPlayerId.value !== id) effects.push("fart")
      return getPartyBotCorrectChance(baseChance, effects)
    },
    buzz: (id) => handleBuzz(id),
    answer: (id, correct, title) => resolveAnswer(id, correct, title),
    usePowerup: useBotPowerup,
  })

  const lobbyBots = computed(() =>
    isHost.value ? botController.bots.value : remoteLobbyBots.value,
  )
  const lobbyRevealStyle = computed(() =>
    isHost.value ? configStore.partyRevealStyle : remoteLobbyRevealStyle.value,
  )

  const broadcastLobbyRevealStyle = () => {
    if (!isHost.value || channelStore.mode !== "party" || !channel.value) return
    channel.value.trigger("client-party-lobby-reveal-style", {
      revealStyle: configStore.partyRevealStyle,
    })
  }

  const broadcastLobbyBots = () => {
    if (!isHost.value || channelStore.mode !== "party" || !channel.value) return
    channel.value.trigger("client-party-lobby-bots", {
      bots: botController.bots.value.map((bot) => ({
        playerId: bot.playerId,
        username: bot.username,
        avatarIndex: bot.avatarIndex,
        avatarSpriteSheet: bot.avatarSpriteSheet,
        nameEffect: bot.nameEffect,
        avatarEffect: bot.avatarEffect,
      })),
    })
    broadcastLobbyRevealStyle()
  }

  watch(
    () => configStore.partyRevealStyle,
    broadcastLobbyRevealStyle,
  )

  const addBot = () => {
    const previousCount = botController.bots.value.length
    botController.addBot()
    if (botController.bots.value.length !== previousCount) broadcastLobbyBots()
  }

  const removeBot = (playerId: string) => {
    const previousCount = botController.bots.value.length
    botController.removeBot(playerId)
    if (botController.bots.value.length !== previousCount) broadcastLobbyBots()
  }

  watch(
    () => [channelStore.currentRoomId, channelStore.mode, channelStore.isHost] as const,
    ([roomId, mode, host], previous) => {
      if (previous && (roomId !== previous[0] || mode !== previous[1])) {
        remoteLobbyBots.value = []
        remoteLobbyRevealStyle.value = "classic"
      }
      if (!host || mode !== "party" || !roomId || (previous?.[0] && previous[0] !== roomId)) botController.clear()
    },
  )

  // ─── Replay navigation window ────────────────────────────────────────────────

  const allowReplayNavigationWindow = (ms = 4000) => {
    replayNavAllowedUntilAt.value = Date.now() + ms
  }

  const consumeReplayNavigationWindow = () => {
    const ok = replayNavAllowedUntilAt.value > Date.now()
    replayNavAllowedUntilAt.value = 0
    return ok
  }

  // ─── Powerup award (last place, random) ──────────────────────────────────────

  const awardPowerupToLastPlace = () => {
    if (!isHost.value) return;
    if (!configStore.powerupAwardsEnabled) return;
    if (players.value.length === 0) return;

    const minPoints = Math.min(...players.value.map((p) => p.points));
    const maxPoints = Math.max(...players.value.map((p) => p.points));
    const allowWheel = maxPoints - minPoints >= 5;
    const candidates = players.value.filter((p) => p.points === minPoints);
    if (candidates.length === 0) return;

    const chosen =
      candidates[Math.floor(Math.random() * candidates.length)];
    if (!chosen) return;

    if (botController.receivePowerup(chosen.playerId, allowWheel)) return;

    const awardId = `${gameStore.currentRoundIndex}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    channel.value?.trigger("client-party-powerup-award", {
      targetPlayerId: chosen.playerId,
      awardId,
      allowWheel,
    });
  };

  // ─── Party state ─────────────────────────────────────────────────────────────

  const buildPartyState = (): PartyStatePayload => ({
    sentAt: Date.now(),
    isGameOver: gameStore.isGameOver,
    roundIndex: gameStore.currentRoundIndex,
    buzzerState: buzzerState.value,
    activePlayerId: activePlayerId.value,
    answerDeadlineAt: answerDeadlineAt.value,
    buzzTransitionPending: buzzTransitionPending.value,
    darkenUntilAt: powerups.darkenUntilAt?.value ?? null,
    darkenByPlayerId: powerups.darkenByPlayerId?.value ?? null,
    darkenUsedBy: powerups.darkenUsedBy?.value ?? {},
    xlzCharges: powerups.xlzCharges?.value ?? 0,
    xlzByPlayerId: powerups.xlzByPlayerId?.value ?? null,
    xlzUsedBy: powerups.xlzUsedBy?.value ?? {},
    devilCharges: powerups.devilCharges?.value ?? 0,
    devilByPlayerId: powerups.devilByPlayerId?.value ?? null,
    devilUsedBy: powerups.devilUsedBy?.value ?? {},
    angelPendingByPlayerId: powerups.angelPendingByPlayerId?.value ?? {},
    wheelPendingByPlayerId: powerups.wheelPendingByPlayerId?.value ?? {},
    angelActiveForPlayerId: powerups.angelActiveForPlayerId?.value ?? null,
    wheelActiveForPlayerId: powerups.wheelActiveForPlayerId?.value ?? null,
    freezeUntilAt: powerups.freezeUntilAt?.value ?? null,
    freezeByPlayerId: powerups.freezeByPlayerId?.value ?? null,
    freezeUsedBy: powerups.freezeUsedBy?.value ?? {},
    rotateUntilAt: powerups.rotateUntilAt?.value ?? null,
    rotateByPlayerId: powerups.rotateByPlayerId?.value ?? null,
    rotateUsedBy: powerups.rotateUsedBy?.value ?? {},
    fartCharges: powerups.fartCharges?.value ?? 0,
    fartByPlayerId: powerups.fartByPlayerId?.value ?? null,
    fartUsedBy: powerups.fartUsedBy?.value ?? {},
    playerLastSeen: isHost.value ? heartbeat.playerLastSeen?.value : undefined,
    players: players.value,
    roundTimeLimit: roundTimeLimit.value,
    buzzerTimeLimit: buzzerTimeLimit.value,
    isSuddenDeath: suddenDeath.isSuddenDeath?.value ?? false,
    suddenDeathPlayerIds: suddenDeath.suddenDeathPlayerIds?.value ?? [],
    buzzedPlayerIds: buzzedPlayerIds.value,
  })

  const ensureAnswerTimer = () => {
    if (!isHost.value) return
    if (buzzerState.value !== "answering" || !activePlayerId.value) return
    if (buzzTransitionPending.value) return
    if (answerTimer) return

    const now = Date.now()
    const deadline =
      answerDeadlineAt.value ?? now + roundTimeLimit.value * 1000
    answerDeadlineAt.value = deadline

    const delay = Math.max(0, deadline - now)
    answerTimer = workerSetTimeout(() => {
      answerTimer = null
      if (buzzerState.value === "answering" && activePlayerId.value) {
        resolveAnswer(activePlayerId.value, false)
      }
    }, delay)
  }

  const broadcastPartyState = (reason: string) => {
    if (!isHost.value) return
    ensureAnswerTimer()
    channel.value?.trigger("client-party-state", {
      reason,
      state: buildPartyState(),
    })
  }

  const broadcastPlayerScores = () => {
    if (!isHost.value) return
    channel.value?.trigger("client-party-player-scores", {
      players: players.value.map((p) => ({
        playerId: p.playerId,
        username: p.username,
        avatarIndex: p.avatarIndex,
        avatarSpriteSheet: p.avatarSpriteSheet,
        points: p.points,
        wrongAnswers: p.wrongAnswers,
        correctAnswers: p.correctAnswers,
        quickestAnswer: p.quickestAnswer,
        powerupsUsed: p.powerupsUsed,
        emojisSent: p.emojisSent,
        isDecrypter: p.isDecrypter,
        devilVictim: p.devilVictim,
        devilSurvivor: p.devilSurvivor,
      })),
    })
  }

  // ─── Game flow ───────────────────────────────────────────────────────────────

  const startGame = () => {
    const participants = [...humanLobbyPlayers.value, ...botController.bots.value]
    if (!isHost.value || channelStore.mode !== "party" || !channel.value ||
        channelStore.onlineGameRunning || humanLobbyPlayers.value.length < 1 ||
        participants.length < 2 || participants.length > MAX_PLAYERS_PARTY_NON_HOST) return
    botController.resetMatch()
    players.value = participants.map((p) => ({
        playerId: p.playerId,
        username: p.username,
        avatarIndex: p.avatarIndex,
        avatarSpriteSheet: p.avatarSpriteSheet,
        nameEffect: p.nameEffect,
        avatarEffect: p.avatarEffect,
        points: 0,
        wrongAnswers: 0,
        correctAnswers: 0,
        quickestAnswer: null,
        powerupsUsed: 0,
        emojisSent: 0,
        isDecrypter: false,
        devilVictim: false,
        devilSurvivor: false,
      }))

    powerups.reset()
    emojiStatistics.value = []
    roundSnapshots.value = []
    lastGivenAnswer.value = null
    lastAnswerPlayer.value = null
    lastAnswerIsCorrect.value = false
    lastAnswerElapsedMs.value = null
    gameStore.prepareGame(configStore.revealTime)
    channelStore.setGameRunning(true)

    channel.value?.trigger("client-party-game-started", {
      rounds: gameStore.rounds,
      revealTime: configStore.revealTime,
    })

    router.push("/party-host")
    broadcastPlayerScores()
    broadcastPartyState("game-started")
  }

  const addLatePlayer = (player: Player) => {
    if (!isHost.value) return
    if (players.value.some((p) => p.playerId === player.playerId)) return
    if (players.value.length >= MAX_PLAYERS_PARTY_NON_HOST) return

    players.value.push({
      playerId: player.playerId,
      username: player.username,
      avatarIndex: player.avatarIndex,
      avatarSpriteSheet: player.avatarSpriteSheet,
      points: 0,
      wrongAnswers: 0,
      correctAnswers: 0,
      quickestAnswer: null,
      powerupsUsed: 0,
      emojisSent: 0,
      isDecrypter: false,
      devilVictim: false,
      devilSurvivor: false,
    })

    channel.value?.trigger("client-party-sync-new-player", {
      targetId: player.playerId,
      rounds: gameStore.rounds,
      revealTime: configStore.revealTime,
    })

    broadcastPlayerScores()
    broadcastPartyState("new-player-joined")
  }

  const openBuzzer = () => {
    gameStore.setGameState("revealing")
    buzzerState.value = "open"
    activePlayerId.value = null
    answerStartedAt.value = null
    buzzTransitionPending.value = false
    roundResult.value = null
    lastGivenAnswer.value = null
    lastAnswerPlayer.value = null
    lastAnswerIsCorrect.value = false
    lastAnswerElapsedMs.value = null
    hasAnswered.value = false
    answerDeadlineAt.value = null
    buzzedPlayerIds.value = []

    channel.value?.trigger("client-party-buzzer-open", {})
    broadcastPartyState("buzzer-open")

    if (buzzerTimer) workerClearTimeout(buzzerTimer)
    buzzerTimer = workerSetTimeout(() => {
      if (buzzerState.value === "open") skipRound()
    }, buzzerTimeLimit.value * 1000)
  }

  const handleBuzz = (playerId: string) => {
    if (!isHost.value || buzzerState.value !== "open" || !canPlayerBuzz(playerId)) return false

    powerups.consumeAngelPending(playerId)
    powerups.consumeWheelPending(playerId)

    if (buzzerTimer) {
      workerClearTimeout(buzzerTimer)
      buzzerTimer = null
    }

    buzzerState.value = "answering"
    activePlayerId.value = playerId
    const wheelPending = powerups.wheelActiveForPlayerId.value
    buzzTransitionPending.value = !wheelPending
    wheelAnswerPending.value = Boolean(wheelPending)
    answerStartedAt.value = null
    answerDeadlineAt.value = null

    channel.value?.trigger("client-party-buzzer-locked", {
      playerId,
      options: gameStore.currentRound?.options,
    })
    broadcastPartyState("buzzer-locked")
    return true
  }

  const startAnswerPhase = () => {
    if (!isHost.value) return
    if (!buzzTransitionPending.value && !wheelAnswerPending.value) return
    if (!activePlayerId.value) return
    if (powerups.wheelActiveForPlayerId.value) return

    buzzTransitionPending.value = false
    wheelAnswerPending.value = false
    answerStartedAt.value = Date.now()
    answerDeadlineAt.value = Date.now() + roundTimeLimit.value * 1000
    if (activePlayerId.value === channelStore.playerId)
      hasAnswered.value = false

    if (answerTimer) {
      workerClearTimeout(answerTimer)
      answerTimer = null
    }
    ensureAnswerTimer()
    broadcastPartyState("buzzer-answer-started")
  }

  const handleRoundTimeout = () => {
    if (!isHost.value) return
    if (buzzerTimer) {
      workerClearTimeout(buzzerTimer)
      buzzerTimer = null
    }
    resolveAnswer(null, false)
  }

  const resolveAnswer = (
    playerId: string | null,
    isCorrect: boolean,
    givenAnswer: string | null = null,
  ) => {
    if (roundResult.value !== null) return
    if (playerId && givenAnswer) {
      const player = players.value.find((candidate) => candidate.playerId === playerId)
      if (player) {
        lastGivenAnswer.value = givenAnswer
        lastAnswerIsCorrect.value = isCorrect
        lastAnswerPlayer.value = {
          playerId: player.playerId,
          username: player.username,
          avatarIndex: player.avatarIndex,
          avatarSpriteSheet: player.avatarSpriteSheet,
        }
      }
    }
    if (answerTimer) {
      workerClearTimeout(answerTimer)
      answerTimer = null
    }
    answerDeadlineAt.value = null

    const elapsedMs =
      playerId && typeof answerStartedAt.value === "number"
        ? Math.max(0, Date.now() - answerStartedAt.value)
        : null
    answerStartedAt.value = null
    lastAnswerElapsedMs.value = elapsedMs

    const remainingPlayers = playerId
      ? players.value.filter(
          (p) =>
            p.playerId !== playerId &&
            !buzzedPlayerIds.value.includes(p.playerId) &&
            (!suddenDeath.isSuddenDeath.value || suddenDeath.suddenDeathPlayerIds.value.includes(p.playerId))
        )
      : []
    const shouldReopenBuzzer =
      !isCorrect && playerId !== null && remainingPlayers.length > 0

    if (shouldReopenBuzzer && playerId) {
      buzzedPlayerIds.value = Array.from(
        new Set([...buzzedPlayerIds.value, playerId])
      )
    }

    if (!shouldReopenBuzzer) {
      roundResult.value = isCorrect ? "correct" : "incorrect"
    } else {
      roundResult.value = null
    }

    if (!playerId) {
      activePlayerId.value = null
      hasAnswered.value = false
    }

    if (playerId) {
      const player = players.value.find((p) => p.playerId === playerId)
      if (player) {
        const pointsEarned = getPartyAnswerPoints(
          isCorrect,
          gameStore.currentRoundIndex,
          configStore.maxRounds,
        )
        player.points += pointsEarned

        if (playerId === channelStore.playerId && pointsEarned > 0) {
          const cumulativeStars = addCumulativeStars(pointsEarned)
          if (cumulativeStars >= 1000) {
            void achievementsStore.unlock("star-collector")
          }
          if (powerups.angelActiveForPlayerId.value === playerId) {
            powerups.angelActiveForPlayerId.value = null
          }
        }

        if (isCorrect) {
          player.correctAnswers += 1
          if (powerups.isXlzActive?.value) player.isDecrypter = true
          if (powerups.isDevilActive?.value) player.devilSurvivor = true
        } else {
          player.wrongAnswers += 1
          if (powerups.isDevilActive?.value) player.devilVictim = true
          if (suddenDeath.isSuddenDeath?.value) {
            suddenDeath.eliminatePlayer(playerId)
          }
        }

        if (typeof elapsedMs === "number") {
          if (
            player.quickestAnswer === null ||
            elapsedMs < player.quickestAnswer
          ) {
            player.quickestAnswer = elapsedMs
          }
        }

        powerups.consumeXlzCharge()
        powerups.consumeDevilCharge()
        powerups.consumeFartCharge(playerId)
      }
    }

    if (isHost.value) {
      if (shouldReopenBuzzer) {
        activePlayerId.value = null
        buzzerState.value = "open"
        answerStartedAt.value = null
        answerDeadlineAt.value = null
        hasAnswered.value = false

        channel.value?.trigger("client-party-buzzer-open", {})
        if (buzzerTimer) workerClearTimeout(buzzerTimer)
        buzzerTimer = workerSetTimeout(() => {
          if (buzzerState.value === "open") skipRound()
        }, buzzerTimeLimit.value * 1000)
        soundStore.playSound("partyIncorrect")
        broadcastPartyState("buzzer-reopen")
      } else {
        isRevealing.value = false
        channel.value?.trigger("client-party-round-result", {
          playerId,
          isCorrect,
          correctAnswer: gameStore.currentRound?.answer,
        })

        workerSetTimeout(() => {
          buzzerState.value = "locked"
          broadcastPlayerScores()
          awardPowerupToLastPlace()
          broadcastPartyState("round-result-finalized")
        }, 1000)
      }
    }
  }

  const nextRound = () => {
    powerups.angelActiveForPlayerId.value = null
    powerups.wheelActiveForPlayerId.value = null
    wheelAnswerPending.value = false
    isRevealing.value = true
    gameStore.nextRound()
    if (gameStore.isGameOver) {
      endGame()
      return
    }
    answerDeadlineAt.value = null
    channel.value?.trigger("client-party-next-round", {
      roundIndex: gameStore.currentRoundIndex,
    })
    broadcastPartyState("next-round")
    // openBuzzer()
  }

  const skipRound = () => {
    if (!isHost.value) return

    channel.value?.trigger("client-party-round-result", {
      playerId: null,
      isCorrect: false,
      correctAnswer: gameStore.currentRound?.answer,
    })

    isRevealing.value = false
    buzzerState.value = "locked"
    roundResult.value = "incorrect"
    lastGivenAnswer.value = null
    lastAnswerPlayer.value = null
    lastAnswerIsCorrect.value = false
    lastAnswerElapsedMs.value = null
    activePlayerId.value = null
    hasAnswered.value = false
    answerDeadlineAt.value = null

    broadcastPlayerScores()
    awardPowerupToLastPlace();
    broadcastPartyState("skip-round")
  }

  const endGame = () => {
    botController.resetActions()
    gameStore.isGameOver = true
    channelStore.setGameRunning(false)
    if (stateBroadcastInterval) {
      workerClearInterval(stateBroadcastInterval)
      stateBroadcastInterval = null
    }
    channel.value?.trigger("client-party-game-over", {
      players: players.value,
    })
    broadcastPartyState("game-over")
    router.push("/gameover-party-host")
  }

  const recordRoundSnapshot = (pixels: number[][]) => {
    if (!isHost.value || !lastGivenAnswer.value || !lastAnswerPlayer.value) return

    const snapshot: PartyRoundSnapshot = {
      roundIndex: gameStore.currentRoundIndex,
      pixels: pixels.map((row) => [...row]),
      givenAnswer: lastGivenAnswer.value,
      correctAnswer: gameStore.currentRound?.answer ?? "",
      isCorrect: lastAnswerIsCorrect.value,
      elapsedMs: lastAnswerElapsedMs.value,
      visiblePixelCount: pixels.reduce(
        (total, row) => total + row.filter((pixel) => pixel !== 0).length,
        0,
      ),
      player: { ...lastAnswerPlayer.value },
    }

    const current = roundSnapshots.value.find(
      (candidate) => candidate.isCorrect === snapshot.isCorrect,
    )
    const isBetter = (candidate: PartyRoundSnapshot, existing: PartyRoundSnapshot) => {
      if (candidate.elapsedMs === null) return false
      if (existing.elapsedMs === null) return true

      const faster = candidate.elapsedMs < existing.elapsedMs
      const fewerPixels = candidate.visiblePixelCount < existing.visiblePixelCount
      const slower = candidate.elapsedMs > existing.elapsedMs
      const morePixels = candidate.visiblePixelCount > existing.visiblePixelCount

      return candidate.isCorrect
        ? faster || (candidate.elapsedMs === existing.elapsedMs && fewerPixels)
        : slower || (candidate.elapsedMs === existing.elapsedMs && morePixels)
    }

    if (!current) {
      roundSnapshots.value.push(snapshot)
    } else if (isBetter(snapshot, current)) {
      roundSnapshots.value.splice(roundSnapshots.value.indexOf(current), 1, snapshot)
    }
  }

  const sendEmoji = (emoji: string) => {
    if (!emoji) return
    channel.value?.trigger("client-party-emoji", {
      emoji,
      playerId: channelStore.playerId,
    })
  }

  // ─── Event binding ───────────────────────────────────────────────────────────

  const eventsBound = ref(false)
  const boundChannel = ref<any>(null)
  let boundIsHost: boolean | null = null
  const eventBindings: { event: string; handler: (...args: any[]) => void }[] =
    []

  const unbindEvents = () => {
    if (!boundChannel.value) return
    eventBindings.forEach(({ event, handler }) =>
      boundChannel.value.unbind(event, handler)
    )
    eventBindings.length = 0
    boundChannel.value = null
    eventsBound.value = false
    boundIsHost = null

    if (stateBroadcastInterval) {
      workerClearInterval(stateBroadcastInterval)
      stateBroadcastInterval = null
    }

    buzzerRetry.reset()
    answerRetry.reset()
    heartbeat.stop()

    isRevealing.value = true
  }

  const setupEvents = () => {
    const c = channel.value
    if (!c || channelStore.mode !== "party") return
    if (
      eventsBound.value &&
      boundChannel.value === c &&
      boundIsHost === isHost.value
    )
      return

    unbindEvents()
    boundChannel.value = c
    eventsBound.value = true
    boundIsHost = isHost.value

    const bindEvent = (name: string, handler: (...args: any[]) => void) => {
      c.bind(name, handler)
      eventBindings.push({ event: name, handler })
    }

    heartbeat.markHostActivity()
    heartbeat.start()

    // ── Shared events (Host & Clients) ─────────────────────────────────────────

    bindEvent("client-player-inactive", (data: { playerId: string }) => {
      heartbeat.markHostActivity()
      if (!isHost.value) return
      // A controller may return with the same identity; keep its accumulated stats.
      channelStore.removePlayer(data.playerId)
    })

    bindEvent("client-host-inactive", (data: { playerId: string }) => {
      heartbeat.markHostActivity()
      if (data.playerId === channelStore.playerId) return
      reset({ keepEvents: true })
      channelStore.reset?.()
      router.push("/")
    })

    bindEvent("client-party-game-started", (data: any) => {
      heartbeat.markHostActivity()
      channelStore.setGameRunning(true)
      powerups.powerupInventory.value = []
      gameStore.prepareGame(data.revealTime, data.rounds)
      allowReplayNavigationWindow()
      router.push("/party-player")
    })

    bindEvent(
      "client-party-sync-new-player",
      (data: { targetId?: string; rounds?: Round[]; revealTime?: number }) => {
        if (isHost.value) return
        if (!data?.targetId || data.targetId !== channelStore.playerId) return

        heartbeat.markHostActivity()
        channelStore.setGameRunning(true)
        if (Array.isArray(data.rounds)) {
          gameStore.prepareGame(data.revealTime ?? configStore.revealTime, data.rounds)
        }
        allowReplayNavigationWindow()
        router.push("/party-player")
      }
    )

    bindEvent("client-party-buzzer-open", () => {
      heartbeat.markHostActivity()
      buzzerState.value = "open"
      roundResult.value = null
      activePlayerId.value = null
      hasAnswered.value = false
      answerDeadlineAt.value = null
      buzzerRetry.handleBuzzerOpen()
    })

    bindEvent(
      "client-party-buzzer-locked",
      (data: { playerId: string; options?: any[] }) => {
        heartbeat.markHostActivity()
        buzzerRetry.handleBuzzerOpen()
        activePlayerId.value = data.playerId

        if (data.playerId === channelStore.playerId) {
          buzzerState.value = "answering"
          hasAnswered.value = false
        } else {
          buzzerState.value = "locked"
        }
      }
    )

    bindEvent(
      "client-party-buzz-ack",
      (data: { targetId?: string; seq?: number; accepted?: boolean }) => {
        buzzerRetry.handleBuzzAck(data)
      }
    )

    bindEvent(
      "client-party-answer-ack",
      (data: { targetId?: string; seq?: number }) => {
        answerRetry.handleAnswerAck(data)
      }
    )

    bindEvent("client-party-round-result", (data: any) => {
      heartbeat.markHostActivity()
      roundResult.value = data.isCorrect ? "correct" : "incorrect"
      buzzerState.value = "locked"
      activePlayerId.value = data.playerId
      answerDeadlineAt.value = null
    })

    bindEvent(
      "client-party-player-scores",
      (data: { players: PartyPlayer[] }) => {
        const previousMe = players.value.find(
          (player) => player.playerId === channelStore.playerId,
        )
        const nextMe = data.players.find(
          (player) => player.playerId === channelStore.playerId,
        )
        if (previousMe && nextMe && nextMe.points > previousMe.points) {
          const cumulativeStars = addCumulativeStars(
            nextMe.points - previousMe.points,
          )
          if (cumulativeStars >= 1000) {
            void achievementsStore.unlock("star-collector")
          }
        }
        players.value = data.players
      }
    )

    bindEvent(
      "client-party-next-round",
      (data?: { roundIndex?: number; newRound?: Round }) => {
        heartbeat.markHostActivity()
        if (data?.newRound) gameStore.rounds.push(data.newRound)
        gameStore.nextRound()
        hasAnswered.value = false
      }
    )

    bindEvent(
      "client-party-state",
      (data: { state?: PartyStatePayload; reason?: string }) => {
        if (isHost.value) return
        const state = data?.state
        if (!state || !Array.isArray(state.players) || !Number.isInteger(state.roundIndex) ||
            !["open", "locked", "answering"].includes(state.buzzerState) ||
            typeof state.isGameOver !== "boolean") return
        heartbeat.markHostActivity()

        if (Array.isArray(state.players)) players.value = state.players
        if (typeof state.roundTimeLimit === "number")
          roundTimeLimit.value = state.roundTimeLimit
        if (typeof state.buzzerTimeLimit === "number")
          buzzerTimeLimit.value = state.buzzerTimeLimit

        if (suddenDeath.isSuddenDeath) {
          suddenDeath.isSuddenDeath.value =
            typeof state.isSuddenDeath === "boolean"
              ? state.isSuddenDeath
              : false
        }
        if (suddenDeath.suddenDeathPlayerIds) {
          suddenDeath.suddenDeathPlayerIds.value = Array.isArray(
            state.suddenDeathPlayerIds
          )
            ? state.suddenDeathPlayerIds
            : []
        }

        if (typeof state.roundIndex === "number") {
          gameStore.setRoundIndex(state.roundIndex)
        }

        activePlayerId.value = state.activePlayerId ?? null
        buzzerState.value = state.buzzerState ?? buzzerState.value
        buzzTransitionPending.value = Boolean(state.buzzTransitionPending)
        answerDeadlineAt.value =
          typeof state.answerDeadlineAt === "number"
            ? state.answerDeadlineAt
            : null

        // Darken sync
        if (typeof state.darkenUntilAt === "number") {
          const byId =
            typeof state.darkenByPlayerId === "string"
              ? state.darkenByPlayerId
              : null
          if (state.darkenUntilAt > Date.now()) {
            powerups.setDarkenUntil(state.darkenUntilAt, byId)
          } else {
            powerups.clearDarken()
          }
        } else if (state.darkenUntilAt === null) {
          powerups.clearDarken()
        }
        if (
          state.darkenUsedBy &&
          typeof state.darkenUsedBy === "object" &&
          powerups.darkenUsedBy
        ) {
          powerups.darkenUsedBy.value = state.darkenUsedBy
        }

        // XLZ sync
        if (powerups.xlzCharges) {
          powerups.xlzCharges.value =
            typeof state.xlzCharges === "number" ? state.xlzCharges : 0
        }
        if (powerups.xlzByPlayerId) {
          powerups.xlzByPlayerId.value =
            typeof state.xlzByPlayerId === "string" ? state.xlzByPlayerId : null
        }
        if (
          state.xlzUsedBy &&
          typeof state.xlzUsedBy === "object" &&
          powerups.xlzUsedBy
        ) {
          powerups.xlzUsedBy.value = state.xlzUsedBy
        }

        // Freeze sync
        if (typeof state.freezeUntilAt === "number") {
          const byId =
            typeof state.freezeByPlayerId === "string"
              ? state.freezeByPlayerId
              : null
          if (state.freezeUntilAt > Date.now()) {
            powerups.setFreezeUntil(state.freezeUntilAt, byId)
          } else {
            powerups.clearFreeze()
          }
        } else if (state.freezeUntilAt === null) {
          powerups.clearFreeze()
        }
        if (
          state.freezeUsedBy &&
          typeof state.freezeUsedBy === "object" &&
          powerups.freezeUsedBy
        ) {
          powerups.freezeUsedBy.value = state.freezeUsedBy
        }

        // Devil sync
        if (powerups.devilCharges) {
          powerups.devilCharges.value =
            typeof state.devilCharges === "number" ? state.devilCharges : 0
        }
        if (powerups.devilByPlayerId) {
          powerups.devilByPlayerId.value =
            typeof state.devilByPlayerId === "string" ? state.devilByPlayerId : null
        }
        if (
          state.devilUsedBy &&
          typeof state.devilUsedBy === "object" &&
          powerups.devilUsedBy
        ) {
          powerups.devilUsedBy.value = state.devilUsedBy
        }

        if (powerups.angelPendingByPlayerId) {
          powerups.angelPendingByPlayerId.value = state.angelPendingByPlayerId ?? {}
        }
        if (powerups.wheelPendingByPlayerId) {
          powerups.wheelPendingByPlayerId.value = state.wheelPendingByPlayerId ?? {}
        }
        if (powerups.angelActiveForPlayerId) {
          powerups.angelActiveForPlayerId.value = state.angelActiveForPlayerId ?? null
        }
        if (powerups.wheelActiveForPlayerId) {
          powerups.wheelActiveForPlayerId.value = state.wheelActiveForPlayerId ?? null
        }

        // Rotate sync
        if (typeof state.rotateUntilAt === "number") {
          const byId =
            typeof state.rotateByPlayerId === "string"
              ? state.rotateByPlayerId
              : null
          if (state.rotateUntilAt > Date.now()) {
            powerups.setRotateUntil?.(state.rotateUntilAt, byId)
          } else {
            powerups.clearRotate?.()
          }
        } else if (state.rotateUntilAt === null) {
          powerups.clearRotate?.()
        }
        if (
          state.rotateUsedBy &&
          typeof state.rotateUsedBy === "object" &&
          powerups.rotateUsedBy
        ) {
          powerups.rotateUsedBy.value = state.rotateUsedBy
        }

        // Fart sync
        if (powerups.fartCharges) {
          powerups.fartCharges.value =
            typeof state.fartCharges === "number" ? state.fartCharges : 0
        }
        if (powerups.fartByPlayerId) {
          powerups.fartByPlayerId.value =
            typeof state.fartByPlayerId === "string" ? state.fartByPlayerId : null
        }
        if (
          state.fartUsedBy &&
          typeof state.fartUsedBy === "object" &&
          powerups.fartUsedBy
        ) {
          powerups.fartUsedBy.value = state.fartUsedBy
        }

        if (
          state.playerLastSeen &&
          typeof state.playerLastSeen === "object" &&
          heartbeat.playerLastSeen
        ) {
          heartbeat.playerLastSeen.value = state.playerLastSeen
        }

        if (
          buzzerState.value !== "answering" ||
          activePlayerId.value !== channelStore.playerId
        ) {
          hasAnswered.value = false
        }

        if (Array.isArray(state.buzzedPlayerIds)) {
          buzzedPlayerIds.value = state.buzzedPlayerIds
        }
        channelStore.completePartySync()
        if (state.isGameOver) {
          gameStore.isGameOver = true
          channelStore.setGameRunning(false)
          if (router.currentRoute.value.path === "/party-player") {
            router.push("/gameover-party-player")
          }
        }
      }
    )

    // Powerup broadcast handlers
    bindEvent(
      "client-party-xlz",
      (data?: { charges?: number; byPlayerId?: string | null }) => {
        if (powerups.xlzCharges) {
          powerups.xlzCharges.value =
            typeof data?.charges === "number" ? data.charges : 0
        }
        if (powerups.xlzByPlayerId) {
          powerups.xlzByPlayerId.value =
            typeof data?.byPlayerId === "string" ? data.byPlayerId : null
        }
      }
    )

    bindEvent(
      "client-party-freeze",
      (data?: { untilAt?: number; byPlayerId?: string }) => {
        const untilAt =
          typeof data?.untilAt === "number" ? data.untilAt : Date.now() + 4000
        const byId =
          typeof data?.byPlayerId === "string" ? data.byPlayerId : null
        powerups.setFreezeUntil(untilAt, byId)
      }
    )

    bindEvent(
      "client-party-fart",
      (data?: { byPlayerId?: string; pressesRemaining?: number }) => {
        if (powerups.fartByPlayerId) {
          powerups.fartByPlayerId.value =
            typeof data?.byPlayerId === "string" ? data.byPlayerId : null
        }
        if (powerups.fartCharges) {
          powerups.fartCharges.value =
            typeof data?.pressesRemaining === "number"
              ? data.pressesRemaining
              : 2
        }
      }
    )

    bindEvent(
      "client-party-powerup-award",
      (data?: { targetPlayerId?: string; awardId?: string; allowWheel?: boolean }) => {
        heartbeat.markHostActivity();
        if (!data?.targetPlayerId || !data?.awardId) return;
        if (data.targetPlayerId !== channelStore.playerId) return;
        powerups.receivePowerupAward(data.awardId, data.allowWheel === true);
      },
    );


    bindEvent("client-party-host-heartbeat", () => {
      if (!isHost.value) heartbeat.markHostActivity()
    })

    bindEvent(
      "client-party-heartbeat",
      (data: { playerId?: string; ts?: number }) => {
        if (!data?.playerId) return
        heartbeat.markPlayerSeen(data.playerId, data.ts)
      }
    )

    bindEvent(
      "client-party-state-request",
      (data: { requestedBy?: string }) => {
        broadcastPartyState(`state-request:${data?.requestedBy || "unknown"}`)
        broadcastLobbyBots()
      }
    )

    bindEvent(
      "client-party-lobby-bots-request",
      () => {
        broadcastLobbyBots()
      }
    )

    bindEvent(
      "client-party-lobby-bots",
      (data: { bots?: PartyLobbyBot[] }) => {
        if (isHost.value || !Array.isArray(data?.bots)) return
        remoteLobbyBots.value = data.bots.slice(0, MAX_PLAYERS_PARTY_NON_HOST)
      }
    )

    bindEvent(
      "client-party-lobby-reveal-style",
      (data?: { revealStyle?: string }) => {
        const style = data?.revealStyle
        if (isHost.value || (style !== "classic" && style !== "gravity" && style !== "cell-split")) return
        remoteLobbyRevealStyle.value = style
      }
    )

    bindEvent(
      "client-party-emoji",
      (data: { emoji: string; playerId?: string }) => {
        heartbeat.markHostActivity()
        if (isHost.value) {
          if (data?.playerId) incrementPlayerEmojisSent(data.playerId)
          if (data?.emoji) emojiStatistics.value.push(data.emoji)
        }
        window.dispatchEvent(
          new CustomEvent("emoji-received", { detail: data })
        )
      }
    )

    bindEvent("client-party-game-over", (data: { players: PartyPlayer[] }) => {
      heartbeat.markHostActivity()
      players.value = data.players
      gameStore.isGameOver = true
      channelStore.setGameRunning(false)
      router.push("/gameover-party-player")
    })

    // ── Host-Only Events ───────────────────────────────────────────────────────

    if (isHost.value) {
      bindEvent(
        "client-party-buzz",
        (data: { playerId: string; seq?: number }) => {
          heartbeat.markHostActivity()
          const canAccept = handleBuzz(data.playerId)
          if (data?.seq) {
            channel.value?.trigger("client-party-buzz-ack", {
              targetId: data.playerId,
              seq: data.seq,
              accepted: canAccept,
            })
          }
        }
      )

      bindEvent(
        "client-party-answer",
        (data: {
          playerId: string;
          isCorrect: boolean;
          answer?: string;
          seq?: number;
        }) => {
          heartbeat.markHostActivity()
          if (
            buzzerState.value === "answering" &&
            activePlayerId.value === data.playerId
          ) {
            resolveAnswer(
              data.playerId,
              data.isCorrect,
              data.answer && data.answer !== "Time up" ? data.answer : null,
            )
          }
          if (data?.seq) {
            channel.value?.trigger("client-party-answer-ack", {
              targetId: data.playerId,
              seq: data.seq,
            })
          }
        }
      )

      // Powerup Requests auf dem Host: Führen Aktion aus & erhöhen die Gutschrift im players-Array
      bindEvent(
        "client-party-lightsout-request",
        (data?: { playerId?: string }) => {
          powerups.handleDarkenRequest?.(data)
        }
      )

      bindEvent("client-party-xlz-request", (data?: { playerId?: string }) => {
        powerups.handleXlzRequest?.(data)
      })

      bindEvent(
        "client-party-freeze-request",
        (data?: { playerId?: string }) => {
          powerups.handleFreezeRequest?.(data)
        }
      )

      bindEvent(
        "client-party-fart-request",
        (data?: { playerId?: string }) => {
          powerups.handleFartRequest?.(data)
        }
      )

      bindEvent(
        "client-party-devil-request",
        (data?: { playerId?: string }) => {
          powerups.handleDevilRequest?.(data)
        }
      )

      bindEvent(
        "client-party-angel-request",
        (data?: { playerId?: string }) => {
          powerups.handleAngelRequest?.(data)
        }
      )

      bindEvent(
        "client-party-wheel-request",
        (data?: { playerId?: string }) => {
          powerups.handleWheelRequest?.(data)
        }
      )

      bindEvent(
      "client-party-devil",
      (data?: { charges?: number; byPlayerId?: string | null }) => {
        if (powerups.devilCharges) {
          powerups.devilCharges.value =
            typeof data?.charges === "number" ? data.charges : 0
        }
        if (powerups.devilByPlayerId) {
          powerups.devilByPlayerId.value =
            typeof data?.byPlayerId === "string" ? data.byPlayerId : null
        }
      }
    )

      bindEvent(
        "client-party-upsidedown-request",
        (data?: { playerId?: string }) => {
          powerups.handleRotateRequest?.(data)
        }
      )

      // Periodic state broadcast
      stateBroadcastInterval = workerSetInterval(() => {
        ensureAnswerTimer()
        broadcastPartyState("periodic")
      }, 10000)
    }
  }

  watch(
    () => [channelStore.mode, channel.value, channelStore.isHost] as const,
    ([mode, c]) => {
      if (mode !== "party" || !c) {
        unbindEvents()
        return
      }
      setupEvents()
    },
    { immediate: true }
  )

  // ─── Reset ───────────────────────────────────────────────────────────────────

  const reset = ({ keepEvents = false }: { keepEvents?: boolean } = {}) => {
    if (!keepEvents) unbindEvents()
    if (keepEvents) botController.resetMatch()
    else botController.clear()

    remoteLobbyBots.value = []
    remoteLobbyRevealStyle.value = "classic"
    players.value = []
    buzzerState.value = "locked"
    activePlayerId.value = null
    answerStartedAt.value = null
    buzzTransitionPending.value = false
    buzzedPlayerIds.value = []

    if (buzzerTimer) {
      workerClearTimeout(buzzerTimer)
      buzzerTimer = null
    }
    if (answerTimer) {
      workerClearTimeout(answerTimer)
      answerTimer = null
    }

    powerups.reset()
    suddenDeath.reset()
    heartbeat.reset()
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  return {
    // State
    players,
    bots: botController.bots,
    lobbyBots,
    addBot,
    removeBot,
    tickBots: botController.tick,
    stopBotActions: botController.resetActions,
    buzzerState,
    activePlayerId,
    activePlayer,
    resolveWheelResult,
    roundResult,
    isRevealing,
    roundTimeLimit,
    buzzerTimeLimit,
    buzzTransitionPending,
    wheelAnswerPending,
    hasAnswered,
    answerDeadlineAt,
    emojiStatistics,
    roundSnapshots,
    lastGivenAnswer,
    lastAnswerPlayer,
    lastAnswerIsCorrect,

    // Heartbeat / connection
    connectionStale: heartbeat.connectionStale,
    playerLastSeen: heartbeat.playerLastSeen,

    // Powerups
    isDarken: powerups.isDarken,
    darkenUntilAt: powerups.darkenUntilAt,
    darkenByPlayerId: powerups.darkenByPlayerId,
    darkenUsedBy: powerups.darkenUsedBy,
    darkenUsedByMe: powerups.darkenUsedByMe,
    triggerDarken: powerups.triggerDarken,
    xlzCharge: powerups.xlzCharges,
    xlzByPlayerId: powerups.xlzByPlayerId,
    xlzUsedBy: powerups.xlzUsedBy,
    xlzUsedByMe: powerups.xlzUsedByMe,
    isXlzActive: powerups.isXlzActive,
    triggerXlz: powerups.triggerXlz,
    isFrozen: powerups.isFrozen,
    freezeUntilAt: powerups.freezeUntilAt,
    freezeByPlayerId: powerups.freezeByPlayerId,
    freezeUsedBy: powerups.freezeUsedBy,
    freezeUsedByMe: powerups.freezeUsedByMe,
    triggerFreeze: powerups.triggerFreeze,
    fartByPlayerId: powerups.fartByPlayerId,
    fartCharges: powerups.fartCharges,
    triggerFart: powerups.triggerFart,

    // Rotate
    isRotate: powerups.isRotate,
    rotateUntilAt: powerups.rotateUntilAt,
    rotateByPlayerId: powerups.rotateByPlayerId,
    rotateUsedBy: powerups.rotateUsedBy,
    rotateUsedByMe: powerups.rotateUsedByMe,
    triggerRotate: powerups.triggerRotate,

    // Devil
    isDevilActive: powerups.isDevilActive,
    devilCharges: powerups.devilCharges,
    devilByPlayerId: powerups.devilByPlayerId,
    devilUsedBy: powerups.devilUsedBy,
    devilUsedByMe: powerups.devilUsedByMe,
    triggerDevil: powerups.triggerDevil,

    // Angel
    angelPendingByPlayerId: powerups.angelPendingByPlayerId,
    angelActiveForPlayerId: powerups.angelActiveForPlayerId,
    triggerAngel: powerups.triggerAngel,

    // Wheel
    wheelPendingByPlayerId: powerups.wheelPendingByPlayerId,
    wheelActiveForPlayerId: powerups.wheelActiveForPlayerId,
    triggerWheel: powerups.triggerWheel,

    // Inventory & Rest
    powerupInventory: powerups.powerupInventory,
    receivePowerupAward: powerups.receivePowerupAward,
    removePowerupFromInventory: powerups.removePowerupFromInventory,
    consumeFart: powerups.consumeFartCharge,
    consumeXlz: powerups.consumeXlzCharge,
    consumeDevil: powerups.consumeDevilCharge,

    // Sudden death
    isSuddenDeath: suddenDeath.isSuddenDeath,
    suddenDeathPlayerIds: suddenDeath.suddenDeathPlayerIds,
    showSuddenDeathTransition: suddenDeath.showSuddenDeathTransition,
    getSuddenDeathCandidates: suddenDeath.getSuddenDeathCandidates,
    startSuddenDeath: suddenDeath.startSuddenDeath,
    nextSuddenDeathRound: suddenDeath.nextSuddenDeathRound,

    // Retry state
    pendingBuzz: buzzerRetry.pendingBuzz,
    pendingAnswer: answerRetry.pendingAnswer,

    lobbyRevealStyle,

    // Replay
    allowReplayNavigationWindow,
    consumeReplayNavigationWindow,

    // Actions
    startGame,
    addLatePlayer,
    openBuzzer,
    handleBuzz,
    startAnswerPhase,
    handleRoundTimeout,
    resolveAnswer,
    nextRound,
    skipRound,
    endGame,
    recordRoundSnapshot,
    pressBuzzer: buzzerRetry.pressBuzzer,
    submitAnswer: answerRetry.submitAnswer,
    sendEmoji,
    broadcastPartyState,
    setupEvents,
    reset,

    // Reopen state
    buzzedPlayerIds,
  }
})