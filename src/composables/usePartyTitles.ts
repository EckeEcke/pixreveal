import { computed, onBeforeUnmount, ref, watch, type Ref } from "vue"
import { usePartyStore } from "@/stores/party"
import { workerClearTimeout, workerSetTimeout } from "@/services/workerTimers"
import type { PartyPlayerStats, PartyRoundSnapshot } from "@/types/party"

const BASE_DURATION = 8000
const MS_PER_EXTRA_CHAR = 65
const SNAPSHOT_EXTRA = 4500
const MAX_DURATION = 18000
const TRANSITION_DELAY_MS = 350

const computeDuration = (message: string, isSnapshot: boolean) => {
  const extraChars = Math.max(0, (message?.length ?? 0) - 40)
  const snapshotBonus = isSnapshot ? SNAPSHOT_EXTRA : 0
  return Math.min(BASE_DURATION + extraChars * MS_PER_EXTRA_CHAR + snapshotBonus, MAX_DURATION)
}

export type SlidePlayer = {
  playerId: string
  playerNameUpper: string
  avatarIndex: number
  avatarSpriteSheet?: PartyPlayerStats["avatarSpriteSheet"]
  avatarEffect: NonNullable<PartyPlayerStats["avatarEffect"]> | "none"
}

export type Slide = {
  key: string
  emoji: string
  title: string
  message: string
  players: SlidePlayer[]
  playerNamesUpper: string
  snapshot?: PartyRoundSnapshot
  durationMs: number
}

type MatchFeedbackOption = {
  emoji: string
  title: string
  message: string
}

type MatchFeedbackContext = {
  players: PartyPlayerStats[]
  sorted: PartyPlayerStats[]
  topScore: number
  secondScore: number
  totalPowerups: number
  totalEmojis: number
  devilHits: number
  isSuddenDeath: boolean
}

type MatchFeedbackScenario = {
  id: string
  priority: number
  when: (ctx: MatchFeedbackContext) => boolean
  options: MatchFeedbackOption[]
}

type SnapshotCopyEntry = readonly [emoji: string, title: string, message: string]

const MATCH_FEEDBACK_SCENARIOS: MatchFeedbackScenario[] = [
  {
    id: "sudden-death",
    priority: 100,
    when: (ctx) => ctx.isSuddenDeath,
    options: [
      { emoji: "⚡", title: "Heart Attack Finale", message: "Same score, zero mercy. Someone's hands were shaking on that last guess." },
      { emoji: "☠️", title: "Sudden Death Survivor", message: "Tie game at the buzzer. The final pixels decided who took the crown." },
      { emoji: "🫀", title: "Flatline Finish", message: "Nobody wanted to let the trophy go until the buzzer finally had enough." },
    ],
  },
  {
    id: "devil-chaos",
    priority: 90,
    when: (ctx) => ctx.devilHits >= 2,
    options: [
      { emoji: "😈", title: "Curse Of The Lobby", message: "Half the room got baited by fake buttons. Trust issues are now official." },
      { emoji: "🔥", title: "Contract Signed", message: "The devil worked overtime tonight and collected way too many souls." },
      { emoji: "📉", title: "Hell's Ledger", message: "Several players took a devil hit on the way to the finish." },
    ],
  },
  {
    id: "photo-finish",
    priority: 80,
    when: (ctx) => ctx.sorted.length >= 2 && ctx.topScore - ctx.secondScore <= 2,
    options: [
      { emoji: "🏁", title: "Photo Finish", message: "That podium was decided by a single buzzer. Someone owes someone a rematch." },
      { emoji: "🤏", title: "Razor Thin", message: "A millimeter of score separated glory from eternal complaining." },
      { emoji: "⏱️", title: "Buzzer Beater", message: "Too close to call until the very last second. Nobody gets to brag safely." },
    ],
  },
  {
    id: "total-domination",
    priority: 70,
    when: (ctx) => ctx.sorted.length >= 2 && ctx.topScore - ctx.secondScore >= 8,
    options: [
      { emoji: "👑", title: "Total Domination", message: "Everyone else was basically playing a warm-up round while the leader ran away with the trophy." },
      { emoji: "🚜", title: "Steamrolled", message: "That wasn't a race, that was a motorcade. Check the rearview mirror next time." },
      { emoji: "📉", title: "Gap Analysis", message: "The gap at the top needs its own loading screen." },
    ],
  },
  {
    id: "lobby-meltdown",
    priority: 60,
    when: (ctx) => ctx.totalPowerups + ctx.totalEmojis >= 20,
    options: [
      { emoji: "💥", title: "Lobby Meltdown", message: "Less guessing, more war crimes. Your group chat will never recover from this match." },
      { emoji: "🧨", title: "Zero Chill", message: "Every button was pressed like it owed money. Pure screen-shaking chaos." },
      { emoji: "🚨", title: "Sabotage Central", message: "Half the lobby was frozen, flipped, or spammed into oblivion." },
    ],
  },
  {
    id: "collective-shrug",
    priority: 50,
    when: (ctx) => ctx.topScore <= 5,
    options: [
      { emoji: "🤷", title: "Collective Shrug", message: "Nobody knew what those pixels were, yet everyone voted with maximum confidence." },
      { emoji: "🌫️", title: "Blindfolded Lobby", message: "Low scores all around, high commitment to being wrong." },
      { emoji: "🧩", title: "Missing Pieces", message: "The canvas stayed mysterious to the bitter end for the entire room." },
    ],
  },
  {
    id: "fallback",
    priority: 0,
    when: () => true,
    options: [
      { emoji: "🎙️", title: "Match Recap", message: "Pixels revealed, friendships tested, excuses ready. Time for the awards." },
      { emoji: "📺", title: "Post-Game Desk", message: "The buzzer cooled down, the receipts are in, and the awards are up." },
      { emoji: "🎲", title: "Wrap Up", message: "Solid rounds, questionable instincts, and plenty of material for the next lobby." },
    ],
  },
]

const snapshotCopy: Record<"correct" | "incorrect", readonly SnapshotCopyEntry[]> = {
  correct: [
    ["⚡", "Fastest Guess", "You saw three pixels and chose violence."],
    ["🎯", "Pixel Sniper", "That answer arrived before the picture did."],
    ["🚀", "Blink And It's Gone", "Somehow you guessed faster than the buzzer could panic."],
  ],
  incorrect: [
    ["🧱", "Confidently Wrong", "You waited for the whole masterpiece and still chose chaos."],
    ["🐌", "Last To The Party", "The pixels were practically holding up a sign."],
    ["🔍", "Overthinking Champion", "You gave every pixel a chance to testify."],
  ],
}

const pickRandom = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)] as T

const getPlayerScore = (p: PartyPlayerStats & { score?: number; points?: number }) =>
  p.points ?? p.score ?? 0

export const usePartyTitles = (
  playersRef: Ref<PartyPlayerStats[]>,
  waitingRef: Ref<boolean>,
) => {
  const partyStore = usePartyStore()
  const activeIndex = ref(0)
  let timeoutId: number | null = null
  let hasStartedAfterOverlay = false

  const buildMatchSummarySlide = (): Slide => {
    const players = playersRef.value || []
    const sorted = [...players].sort((a, b) => getPlayerScore(b) - getPlayerScore(a))
    const ctx: MatchFeedbackContext = {
      players,
      sorted,
      topScore: sorted[0] ? getPlayerScore(sorted[0]) : 0,
      secondScore: sorted[1] ? getPlayerScore(sorted[1]) : 0,
      totalPowerups: players.reduce((sum, p) => sum + (p.powerupsUsed ?? 0), 0),
      totalEmojis: partyStore.emojiStatistics?.length ?? 0,
      devilHits: players.filter((p) => p.devilVictim).length,
      isSuddenDeath: Boolean(partyStore.isSuddenDeath),
    }

    const matched = [...MATCH_FEEDBACK_SCENARIOS]
      .filter((s) => s.when(ctx))
      .sort((a, b) => b.priority - a.priority)

    const fallbackScenario = MATCH_FEEDBACK_SCENARIOS[MATCH_FEEDBACK_SCENARIOS.length - 1]
    const scenario = matched[0] ?? fallbackScenario
    if (!scenario) {
      const message = "Pixels revealed, friendships tested, excuses ready. Time for the awards."
      return {
        key: "match-summary-fallback",
        emoji: "🎙️",
        title: "Match Recap",
        message,
        players: [],
        playerNamesUpper: "",
        durationMs: computeDuration(message, false),
      }
    }

    const chosen = pickRandom(scenario.options)

    return {
      key: `match-summary-${scenario.id}`,
      emoji: chosen.emoji,
      title: chosen.title,
      message: chosen.message,
      players: [],
      playerNamesUpper: "",
      durationMs: computeDuration(chosen.message, false),
    }
  }

  const buildAwardSlides = (): Slide[] => {
    const players = playersRef.value || []
    let maxPowerups = 0
    let maxEmojis = 0
    let minQuick: number | null = null

    for (const p of players) {
      maxPowerups = Math.max(maxPowerups, p?.powerupsUsed ?? 0)
      maxEmojis = Math.max(maxEmojis, p?.emojisSent ?? 0)
      const v = p?.quickestAnswer
      if (typeof v === "number" && (minQuick === null || v < minQuick)) {
        minQuick = v
      }
    }

    const raw: Array<{ emoji: string; title: string; message: string } & SlidePlayer> = []

    for (const [index, p] of players.entries()) {
      const nameUpper = String(p.username || "Player").toUpperCase()
      const wrong = p.wrongAnswers ?? 0
      const correct = p.correctAnswers ?? 0
      const quickest = p.quickestAnswer ?? null
      const powerups = p.powerupsUsed ?? 0
      const emojis = p.emojisSent ?? 0

      const playerData: SlidePlayer = {
        playerId: p.playerId,
        playerNameUpper: nameUpper,
        avatarIndex: p.avatarIndex,
        avatarSpriteSheet: p.avatarSpriteSheet,
        avatarEffect: p.avatarEffect ?? "none",
      }

      if (correct > 0 && wrong === 0) {
        raw.push({ emoji: "🎯", title: "Perfect", message: "Flawless victory! Not a single mistake. Are you a genius or just cheating?", ...playerData })
      }
      if (maxPowerups > 0 && powerups === maxPowerups) {
        raw.push({ emoji: "💣", title: "Saboteur", message: "Some people just want to watch the world burn. Thanks for the chaos!", ...playerData })
      }
      if (powerups === 0) {
        raw.push({ emoji: "🕊️", title: "Pacifist", message: "Too pure for this chaotic world. You played with honor (and probably paid the price).", ...playerData })
      }
      if (correct === 0 && wrong > 0) {
        raw.push({ emoji: "🥚", title: "Beginner", message: "Your confidence was inspiring. Your guessing skills? Not so much.", ...playerData })
      }
      if (emojis === 0) {
        raw.push({ emoji: "🤫", title: "The Mime", message: "Zero communication. You played this match with the emotional expression of a brick wall.", ...playerData })
      }
      if (maxEmojis >= 10 && emojis === maxEmojis) {
        raw.push({ emoji: "💬", title: "Spammer", message: "You treated this game like a group chat. Please step away from the keyboard.", ...playerData })
      }
      if (partyStore.isSuddenDeath && index === 0) {
        raw.push({ emoji: "☠️", title: "Survivor", message: "You weathered the storm with the facial expression of a deep-sea crab looking at a shipwreck.", ...playerData })
      }
      if (typeof minQuick === "number" && typeof quickest === "number" && quickest === minQuick) {
        raw.push({ emoji: "⚡", title: "Speedy", message: "Fastest fingers in the lobby! Your reflexes are terrifying—or you're just button-mashing.", ...playerData })
      }
      if (p.isDecrypter) {
        raw.push({ emoji: "🧠", title: "Decrypter", message: "You successfully translated absolute nonsense into actual points. Are you even human?", ...playerData })
      }
      if (p.devilVictim) {
        raw.push({ emoji: "😈", title: "Devil's Fool", message: "The devil got you. Should've trusted your gut instead of the fake button.", ...playerData })
      }
      if (p.devilSurvivor) {
        raw.push({ emoji: "👼", title: "Devil Dodger", message: "Temptation struck and you didn't even flinch. Nice reflexes.", ...playerData })
      }
    }

    const groups = new Map<string, typeof raw>()
    for (const s of raw) {
      const groupKey = `${s.emoji}||${s.title}||${s.message}`
      const list = groups.get(groupKey) || []
      list.push(s)
      groups.set(groupKey, list)
    }

    const result: Slide[] = []
    for (const [groupKey, items] of groups.entries()) {
      const first = items[0]
      if (!first) continue

      const slidePlayers: SlidePlayer[] = [...items]
        .sort((a, b) => a.playerNameUpper.localeCompare(b.playerNameUpper))
        .map((p) => ({
          playerId: p.playerId,
          playerNameUpper: p.playerNameUpper,
          avatarIndex: p.avatarIndex,
          avatarSpriteSheet: p.avatarSpriteSheet,
          avatarEffect: p.avatarEffect,
        }))

      const playersKey = slidePlayers.map((p) => p.playerId).sort().join("-")
      result.push({
        key: `${groupKey}||${playersKey}`,
        emoji: first.emoji,
        title: first.title,
        message: first.message,
        players: slidePlayers,
        playerNamesUpper: slidePlayers.map((p) => p.playerNameUpper).join(" & "),
        durationMs: computeDuration(first.message, false),
      })
    }

    return result
  }

  const buildEmojiStatsSlide = (): Slide | null => {
    const emojis = partyStore.emojiStatistics || []
    const total = emojis.length
    if (total < 10) return null

    const counts = new Map<string, number>()
    for (const e of emojis) {
      if (!e) continue
      counts.set(e, (counts.get(e) || 0) + 1)
    }

    let mostPopular: string | null = null
    let mostPopularCount = 0
    for (const [emoji, count] of counts.entries()) {
      if (count > mostPopularCount) {
        mostPopular = emoji
        mostPopularCount = count
      }
    }

    const message = `Total emojis sent: ${total}\nMost popular emoji: ${mostPopular || "—"}`
    return {
      key: "emoji-stats",
      emoji: "📊",
      title: "Emoji Stats",
      message,
      players: [],
      playerNamesUpper: "",
      durationMs: computeDuration(message, false),
    }
  }

  const createSnapshotSlides = (): Slide[] =>
    (partyStore.roundSnapshots || []).map((snapshot) => {
      const copy = snapshotCopy[snapshot.isCorrect ? "correct" : "incorrect"]
      const [emoji, title, message] = pickRandom(copy)
      return {
        key: `${snapshot.isCorrect ? "best" : "worst"}-snapshot`,
        emoji,
        title,
        message,
        players: [],
        playerNamesUpper: "",
        snapshot,
        durationMs: computeDuration(message, true),
      }
    })

  const buildAllSlides = (): Slide[] => {
    const emojiStatsSlide = buildEmojiStatsSlide()
    const baseSlides = emojiStatsSlide
      ? [...buildAwardSlides(), ...createSnapshotSlides(), emojiStatsSlide]
      : [...buildAwardSlides(), ...createSnapshotSlides()]

    return [buildMatchSummarySlide(), ...baseSlides]
  }

  const allSlides = ref<Slide[]>(buildAllSlides())

  const currentSlide = computed(() => {
    if (!allSlides.value.length) return null
    return allSlides.value[activeIndex.value] ?? allSlides.value[0] ?? null
  })

  const advanceSlide = () => {
    if (!allSlides.value.length) return
    activeIndex.value = (activeIndex.value + 1) % allSlides.value.length
  }

  const stop = () => {
    if (!timeoutId) return
    workerClearTimeout(timeoutId)
    timeoutId = null
  }

  const scheduleNext = () => {
    if (waitingRef.value || !allSlides.value.length) return
    const duration = currentSlide.value?.durationMs ?? BASE_DURATION
    timeoutId = workerSetTimeout(() => {
      if (waitingRef.value) return
      advanceSlide()
      timeoutId = workerSetTimeout(() => {
        if (waitingRef.value) return
        scheduleNext()
      }, TRANSITION_DELAY_MS)
    }, duration)
  }

  const startAfterTransition = () => {
    if (waitingRef.value || timeoutId || !allSlides.value.length) return
    timeoutId = workerSetTimeout(() => {
      timeoutId = null
      if (waitingRef.value) return
      scheduleNext()
    }, TRANSITION_DELAY_MS)
  }

  const handlePillClick = () => {
    if (waitingRef.value) return
    stop()
    advanceSlide()
    startAfterTransition()
  }

  watch(
    waitingRef,
    (waiting) => {
      stop()
      if (!waiting) {
        if (hasStartedAfterOverlay) {
          allSlides.value = buildAllSlides()
          activeIndex.value = 0
        }
        hasStartedAfterOverlay = true
        startAfterTransition()
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => stop())

  return { currentSlide, handlePillClick }
}