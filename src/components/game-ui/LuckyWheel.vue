<template>
  <Teleport to="body">
    <div class="wheel-overlay" :class="mood" role="dialog" aria-modal="true" aria-label="Lucky wheel">
      <div class="rays" aria-hidden="true"></div>

      <div v-if="showTransition" class="intro">
        <span class="intro-emoji" aria-hidden="true">🎡</span>
        <strong class="intro-name">{{ activatorName }}</strong>
        <p class="intro-title">SPINS THE <span>WHEEL</span></p>
      </div>

      <div v-else class="stage">
        <div class="cabinet">
          <h2 class="title">LUCKY<span>WHEEL</span></h2>
          <p class="activator"><b>{{ activatorName }}</b> pulled the lever</p>

          <div class="reels">
            <div class="reel" :class="{ spinning: playerSpinning, landed: playerStopped }">
              <span class="reel-label">WHO?</span>
              <div class="reel-window">
                <div class="reel-strip" :style="stripStyle(playerPosition, PLAYER_SPIN_MS)">
                  <div v-for="(player, index) in playerStrip" :key="index" class="reel-item">
                    <InlineAvatar
                      :avatar-index="player.avatarIndex"
                      :avatar-sprite-sheet="player.avatarSpriteSheet"
                    />
                    <strong>{{ player.label }}</strong>
                  </div>
                </div>
                <div class="payline" aria-hidden="true"></div>
              </div>
            </div>

            <div class="reel" :class="{ spinning: actionSpinning, landed: actionStopped }">
              <span class="reel-label">WHAT?</span>
              <div class="reel-window">
                <div class="reel-strip" :style="stripStyle(actionPosition, ACTION_SPIN_MS)">
                  <div
                    v-for="(action, index) in actionStrip"
                    :key="index"
                    class="reel-item"
                    :class="action.className"
                  >
                    <span class="reel-emoji">{{ action.emoji }}</span>
                    <strong>{{ action.label }}</strong>
                  </div>
                </div>
                <div v-if="!actionUnlocked" class="mystery" aria-hidden="true">?</div>
                <div class="payline" aria-hidden="true"></div>
              </div>
            </div>
          </div>
        </div>

        <div class="result-slot" aria-live="assertive">
          <div v-if="resultSegment && resultAction" class="result">
            <span class="result-player">{{ resultSegment.label }}</span>
            <strong>{{ resultAction.label }}</strong>
            <small>{{ resultHint }}</small>
          </div>
        </div>
      </div>

      <div v-if="resultSegment" class="particles" aria-hidden="true">
        <i v-for="particle in particles" :key="particle.id" :style="particle.style"></i>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import InlineAvatar from "@/components/game-ui/InlineAvatar.vue";
import type { AvatarSpriteSheet } from "@/utils/avatar";
import { useSoundStore } from "@/stores/sound";

type Outcome = number | "angel" | "devil";

type WheelSegment = {
  playerId: string;
  label: string;
  avatarIndex: number;
  avatarSpriteSheet?: AvatarSpriteSheet;
  outcome: Outcome;
  color: string;
};

type ActionOption = {
  outcome: Outcome;
  emoji: string;
  label: string;
  className: string;
};

const props = defineProps<{
  segments: WheelSegment[];
  activatorName: string;
}>();

const emit = defineEmits<{ done: [segment: WheelSegment] }>();
const soundStore = useSoundStore();

const INTRO_MS = 2200;
const PLAYER_START_MS = 500;
const PLAYER_SPIN_MS = 3700;
const ACTION_START_MS = 4500;
const ACTION_SPIN_MS = 2700;
const DONE_MS = 12000;
const MIN_ITEMS_PER_SPIN = 28;

const ACTION_OPTIONS: ActionOption[] = [
  { outcome: 3, emoji: "🍀", label: "LUCKY +3", className: "positive" },
  { outcome: 2, emoji: "✨", label: "LUCKY +2", className: "positive" },
  { outcome: 1, emoji: "⭐", label: "LUCKY +1", className: "positive" },
  { outcome: -1, emoji: "🙄", label: "OH NO -1", className: "negative" },
  { outcome: -2, emoji: "😵", label: "OOPS -2", className: "negative" },
  { outcome: "angel", emoji: "👼", label: "ANGEL", className: "positive" },
  { outcome: "devil", emoji: "😈", label: "DEVIL", className: "negative" },
];

// Wie oft ein Effekt auf der Walze liegt = wie wahrscheinlich er ist.
// +1 und -1 kommen je dreimal vor, alle anderen einmal.
const REEL_ORDER: Outcome[] = [3, 1, -1, 2, 1, -1, -2, 1, "angel", -1, "devil"];

const showTransition = ref(true);
const playerStrip = ref<WheelSegment[]>([]);
const actionStrip = ref<ActionOption[]>([]);
const playerPosition = ref(1);
const actionPosition = ref(1);
const playerSpinning = ref(false);
const actionSpinning = ref(false);
const playerStopped = ref(false);
const actionStopped = ref(false);
const actionUnlocked = ref(false);
const resultSegment = ref<WheelSegment | null>(null);
const particles = ref<{ id: number; style: Record<string, string> }[]>([]);

const timeouts: ReturnType<typeof setTimeout>[] = [];
let clickInterval: ReturnType<typeof setInterval> | null = null;
const later = (ms: number, fn: () => void) => {
  timeouts.push(setTimeout(fn, ms));
};

const stopClickLoop = () => {
  if (clickInterval) clearInterval(clickInterval);
  clickInterval = null;
};

const startClickLoop = (delay: number) => {
  stopClickLoop();
  soundStore.playSound("click");
  clickInterval = setInterval(() => {
    soundStore.playSound("click");
  }, delay);
};

const resultAction = computed(() =>
  ACTION_OPTIONS.find(action => action.outcome === resultSegment.value?.outcome),
);

const mood = computed(() => (resultAction.value ? `mood-${resultAction.value.className}` : ""));

const resultHint = computed(() => {
  const outcome = resultSegment.value?.outcome;
  if (outcome === "angel") return "Angel active for the buzzer";
  if (outcome === "devil") return "Devil active for the buzzer";
  return "Wheel result";
});

const stripStyle = (position: number, duration: number) => ({
  // Position 1 = zweite Zeile des Strips steht mittig im Fenster
  transform: `translate3d(0, calc(var(--item-h) * ${1 - position}), 0)`,
  transitionDuration: `${duration}ms`,
});

// Baut einen langen Strip, auf dem das Ziel erst nach vielen Runden liegt
const buildReel = <T,>(items: T[], selectedIndex: number) => {
  const loops = Math.ceil(MIN_ITEMS_PER_SPIN / items.length);
  const target = loops * items.length + Math.max(0, selectedIndex);
  const strip = Array.from({ length: target + 3 }, (_, i) => items[i % items.length]!);
  return { strip, target };
};

// Pixelblöcke wie auf der Canvas
const createParticles = () => {
  const colors = ["var(--neon-mint)", "var(--neon-yellow)", "var(--neon-cyan)", "var(--white)"];

  return Array.from({ length: 18 }, (_, id) => {
    const size = `${6 + Math.floor(Math.random() * 2) * 4}px`;
    const color = colors[id % colors.length]!;
    return {
      id,
      style: {
        left: `${Math.random() * 100}%`,
        width: size,
        height: size,
        background: color,
        animationDelay: `${Math.random() * 0.8}s`,
        animationDuration: `${1.8 + Math.random() * 1.6}s`,
      },
    };
  });
};

onMounted(() => {
  soundStore.playSound("wheelActivated");
  // Nur Segmente mit einem Effekt, der auf der Walze liegt
  const eligible = props.segments.filter(segment => REEL_ORDER.includes(segment.outcome));
  if (!eligible.length) return;

  const players = eligible.filter(
    (segment, index, all) =>
      all.findIndex(item => item.playerId === segment.playerId) === index,
  );

  // 1. Spieler losen
  const { playerId } = eligible[Math.floor(Math.random() * eligible.length)]!;
  const playerSegments = eligible.filter(segment => segment.playerId === playerId);

  // 2. Effekt gewichtet losen: jeder Eintrag der Walze ist ein Los
  const actions = REEL_ORDER.filter(outcome =>
    playerSegments.some(segment => segment.outcome === outcome),
  ).map(outcome => ACTION_OPTIONS.find(action => action.outcome === outcome)!);
  const actionIndex = Math.floor(Math.random() * actions.length);
  const selected = playerSegments.find(
    segment => segment.outcome === actions[actionIndex]!.outcome,
  )!;

  const playerReel = buildReel(
    players,
    players.findIndex(player => player.playerId === playerId),
  );
  const actionReel = buildReel(actions, actionIndex);
  playerStrip.value = playerReel.strip;
  actionStrip.value = actionReel.strip;

  later(INTRO_MS, () => {
    showTransition.value = false;

    later(PLAYER_START_MS, () => {
      startClickLoop(130);
      playerSpinning.value = true;
      playerPosition.value = playerReel.target;
    });

    later(PLAYER_START_MS + PLAYER_SPIN_MS, () => {
      stopClickLoop();
      playerSpinning.value = false;
      playerStopped.value = true;
    });

    later(ACTION_START_MS, () => {
      startClickLoop(95);
      actionUnlocked.value = true;
      actionSpinning.value = true;
      actionPosition.value = actionReel.target;
    });

    later(ACTION_START_MS + ACTION_SPIN_MS, () => {
      stopClickLoop();
      actionSpinning.value = false;
      actionStopped.value = true;
      const isPositive =
        ACTION_OPTIONS.find(a => a.outcome === selected.outcome)?.className === "positive";
      particles.value = isPositive ? createParticles() : [];
      soundStore.playSound(isPositive ? "reward" : "partyIncorrect");
      resultSegment.value = selected;
    });

    later(DONE_MS, () => emit("done", selected));
  });
});

onUnmounted(() => {
  timeouts.forEach(clearTimeout);
  stopClickLoop();
});
</script>

<style scoped>
.wheel-overlay {
  --accent: var(--neon-pink);
  --ray: rgba(157, 80, 187, 0.08);
  position: fixed;
  inset: 0;
  z-index: 100000;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  place-items: center;
  padding: 16px;
  overflow: hidden;
  background: rgba(10, 2, 22, 0.92);
  color: var(--text-main);
  font-family: var(--font-display);
  animation: fade-in 0.25s ease-out both;
}

.mood-positive {
  --accent: var(--neon-mint);
  --ray: rgba(0, 255, 179, 0.06);
}

.mood-negative {
  --accent: var(--neon-error);
  --ray: rgba(255, 0, 60, 0.07);
}

/* ---------- Hintergrund ---------- */

.rays {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 220vmax;
  height: 220vmax;
  margin: -110vmax 0 0 -110vmax;
  background: repeating-conic-gradient(var(--ray) 0deg 8deg, transparent 8deg 20deg);
  -webkit-mask-image: radial-gradient(circle, #000 8%, transparent 45%);
  mask-image: radial-gradient(circle, #000 8%, transparent 45%);
  animation: rotate 60s linear infinite;
  pointer-events: none;
}

/* ---------- Intro ---------- */

.intro {
  position: relative;
  display: grid;
  justify-items: center;
  gap: 8px;
  max-width: 100%;
  text-align: center;
  text-transform: uppercase;
}

.intro-emoji {
  font-size: clamp(64px, 14vw, 96px);
  animation: wheel-in 0.9s cubic-bezier(0.18, 1.3, 0.4, 1) both;
}

.intro-name {
  max-width: 100%;
  overflow-wrap: anywhere;
  color: var(--neon-yellow);
  font-size: clamp(32px, 8vw, 56px);
  font-weight: 900;
  line-height: 1.1;
  animation: pop 0.45s 0.25s cubic-bezier(0.18, 1.4, 0.4, 1) both;
}

.intro-title {
  margin: 0;
  color: var(--white);
  font-family: var(--font-pixel, var(--font-display));
  font-size: clamp(24px, 6vw, 40px);
  font-weight: 900;
  text-shadow: 3px 3px 0 #000;
  animation: pop 0.45s 0.5s cubic-bezier(0.18, 1.4, 0.4, 1) both;
}

.intro-title span {
  color: var(--primary);
}

/* ---------- Panel ---------- */

.stage {
  position: relative;
  width: min(520px, 100%);
  text-align: center;
  animation: pop 0.4s cubic-bezier(0.18, 1.25, 0.4, 1) both;
}

.cabinet {
  padding: 22px 20px 20px;
  border: 2px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background: #140c24;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
}

.title {
  margin: 0;
  color: var(--white);
  font-family: var(--font-pixel, var(--font-display));
  font-size: clamp(28px, 7vw, 38px);
  font-weight: 900;
  line-height: 1.1;
  text-shadow: 3px 3px 0 #000;
}

.title span {
  color: var(--primary);
}

.activator {
  margin: 6px 0 14px;
  font-size: 15px;
  font-weight: 700;
}

.activator b {
  color: var(--neon-yellow);
  text-transform: uppercase;
}

.reels {
  --item-h: 104px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.reel {
  display: grid;
  gap: 6px;
  min-width: 0;
}

.reel-label {
  color: var(--color-secondary);
  font-size: 13px;
  font-weight: 800;
}

.reel-window {
  position: relative;
  height: calc(var(--item-h) * 2.2 + 4px);
  overflow: hidden;
  border: 2px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-dark);
}

/* Das Fenster zeigt eine volle Zeile mittig und die Nachbarn angeschnitten */
.reel-strip {
  position: relative;
  top: calc(var(--item-h) * -0.4);
  transition-property: transform;
  transition-timing-function: cubic-bezier(0.15, 0.7, 0.18, 1.025);
  will-change: transform;
}

.reel-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: var(--item-h);
  padding: 0 6px;
  color: var(--white);
}

.reel-item :deep(.inline-avatar) {
  width: 52px !important;
  height: 52px !important;
  border-radius: 8px;
}

.reel-item strong {
  max-width: 100%;
  overflow: hidden;
  font-size: 15px;
  font-weight: 800;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.reel-emoji {
  font-size: 42px;
  line-height: 1.15;
}

.reel-item.positive strong {
  color: var(--neon-mint);
}

.reel-item.negative strong {
  color: var(--primary);
}

.spinning .reel-item {
  animation: blur-out 2.6s ease-out both;
}

.payline {
  position: absolute;
  top: calc(50% - var(--item-h) / 2);
  right: 4px;
  left: 4px;
  height: var(--item-h);
  border: 2px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  box-shadow: 0 0 0 100vmax rgba(10, 10, 12, 0.5);
  pointer-events: none;
}

.landed .reel-window {
  animation: thunk 0.4s ease-out;
}

/* Wie die Karte des Erstplatzierten in den Rankings */
.landed .payline {
  border-color: var(--neon-pink);
  box-shadow:
    0 0 0 100vmax rgba(10, 10, 12, 0.68),
    0 0 10px var(--pink-glow);
}

.mystery {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  background: var(--bg-dark);
  color: var(--primary);
  font-family: var(--font-pixel, var(--font-display));
  font-size: 72px;
  font-weight: 900;
  text-shadow: 4px 4px 0 #000;
}

/* ---------- Ergebnis ---------- */

.result-slot {
  min-height: 124px;
  padding-top: 14px;
}

.result {
  display: grid;
  justify-items: center;
  gap: 2px;
  padding: 10px 16px 12px;
  border: 2px solid var(--accent);
  border-radius: 12px;
  background: #07040f;
  animation: pop 0.45s cubic-bezier(0.18, 1.5, 0.4, 1) both;
}

.result-player {
  color: var(--white);
  font-size: 16px;
  font-weight: 800;
  text-transform: uppercase;
}

.result strong {
  color: var(--accent);
  font-size: clamp(30px, 8vw, 42px);
  font-weight: 900;
  line-height: 1.1;
}

.result small {
  color: var(--color-secondary);
  font-size: 12px;
}

/* ---------- Effekte ---------- */

.particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.particles i {
  position: absolute;
  top: -24px;
  animation: fall linear both;
}

@keyframes fade-in {
  from { opacity: 0; }
}

@keyframes rotate {
  to { transform: rotate(360deg); }
}

@keyframes wheel-in {
  from { opacity: 0; transform: rotate(-360deg) scale(0.2); }
  to { opacity: 1; transform: rotate(0) scale(1); }
}

@keyframes pop {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes blur-out {
  0%, 55% { filter: blur(2px); }
  100% { filter: blur(0); }
}

@keyframes thunk {
  40% { transform: translateY(4px); }
  70% { transform: translateY(-2px); }
}

@keyframes fall {
  to { transform: translateY(110vh) rotate(180deg); }
}

@media (max-width: 480px) {
  .cabinet {
    padding: 18px 14px 14px;
  }

  .reels {
    --item-h: 90px;
    gap: 8px;
  }

  .reel-emoji {
    font-size: 36px;
  }

  .reel-item strong {
    font-size: 12px;
  }
}

@media (max-height: 640px) {
  .reels {
    --item-h: 76px;
  }

  .reel-item :deep(.inline-avatar) {
    width: 38px !important;
    height: 38px !important;
  }

  .reel-emoji {
    font-size: 30px;
  }

  .result-slot {
    min-height: 108px;
    padding-top: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .rays,
  .spinning .reel-item {
    animation: none;
  }

  .particles {
    display: none;
  }
}
</style>