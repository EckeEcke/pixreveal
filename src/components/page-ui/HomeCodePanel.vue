<template>
  <section class="code-panel" aria-label="Join with a room code">
    <div class="panel-inner">
      <p class="label" :class="{ 'is-error': !!error }" :role="error ? 'alert' : undefined">
        {{ error || "Got a room code?" }}
      </p>

      <div ref="entryRef" class="entry" :class="{ 'is-party-egg': isPartyEasterEgg }">
        <RoomIdInput
          v-model="code"
          :length="ROOM_ID_LENGTH"
          :error="!!error"
          @submit="submit"
        />

        <ButtonSecondary
          class="join-btn"
          :disabled="!canSubmit"
          :primary-when-active="canSubmit"
          data-sfx="click"
          @clicked="submit"
        >
          Join
        </ButtonSecondary>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from "vue"
import { useRouter } from "vue-router"
import confetti from "canvas-confetti"
import { useSoundStore } from "@/stores/sound"
import { useAchievementsStore } from "@/stores/achievements"
import { ROOM_ID_LENGTH, parseModeFromRoomId } from "@/utils/crypto"
import RoomIdInput from "@/components/page-ui/RoomIdInput.vue"
import ButtonSecondary from "@/components/page-ui/ButtonSecondary.vue"

const router = useRouter()
const soundStore = useSoundStore()
const achievementsStore = useAchievementsStore()

const code = ref("")
const error = ref("")
const entryRef = ref(null)

const JOIN_PATHS = {
  party: "/play-party/join",
  online: "/play-online/join",
}

const normalizedCode = computed(() => code.value.toUpperCase().trim())
const canSubmit = computed(() => code.value.length === ROOM_ID_LENGTH)
const isPartyEasterEgg = computed(() => normalizedCode.value === "PARTY")

const triggerPartyConfetti = () => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const rect = entryRef.value?.getBoundingClientRect()
  const origin = rect
    ? {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight,
      }
    : { x: 0.5, y: 0.5 }

  confetti({
    particleCount: 36,
    spread: 65,
    startVelocity: 26,
    scalar: 0.85,
    ticks: 110,
    colors: ["#ff2a85", "#00f5d4", "#fee440", "#ffffff"],
    origin,
    disableForReducedMotion: true,
  })
}

watch(code, () => {
  error.value = ""
})

watch(isPartyEasterEgg, (active) => {
  if (!active) return
  void achievementsStore.unlock("easter-egg-hunter")
  soundStore.playSound("click")
  triggerPartyConfetti()
})

const submit = () => {
  if (!canSubmit.value) return

  // "PARTY" ist kein Raum, sondern nur das Easter Egg
  if (isPartyEasterEgg.value) {
    void achievementsStore.unlock("easter-egg-hunter")
    soundStore.playSound("click")
    triggerPartyConfetti()
    return
  }

  const id = normalizedCode.value
  const mode = parseModeFromRoomId(id)

  if (!mode) {
    error.value = "Invalid code. Check it and try again."
    return
  }

  router.push({ path: JOIN_PATHS[mode], query: { id } })
}

onBeforeUnmount(() => {
  confetti.reset()
})
</script>

<style scoped>
.code-panel {
  container: code-panel / inline-size;
  width: 100%;
}

.panel-inner {
  display: flex;
  flex-direction: column;
  align-items: inherit;
  gap: 10px;
}

.label {
  margin: 0;
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.75);
}

.label.is-error {
  color: #ff6b8b;
}

.entry {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;
}

.entry > :first-child {
  flex: 0 1 auto;
  min-width: 0;
}

.entry :deep(.boxes) {
  grid-template-columns: repeat(var(--len), minmax(0, 44px));
  gap: 6px;
}

.entry :deep(.box) {
  height: auto;
  aspect-ratio: 1 / 1;
  font-size: 20px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #fff;
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.entry :deep(.box:focus-visible) {
  outline: none;
  background: rgba(255, 255, 255, 0.07);
  border-color: color-mix(in srgb, var(--primary) 75%, #fff);
}

.entry.is-party-egg :deep(.box) {
  border-color: #ff2a85;
  box-shadow: 0 0 0 2px rgba(255, 42, 133, 0.35), 0 0 18px rgba(0, 245, 212, 0.25);
  animation: party-pop 0.35s ease;
}

@keyframes party-pop {
  0% {
    transform: translateY(0);
  }
  35% {
    transform: translateY(-4px) rotate(-1.5deg);
  }
  70% {
    transform: translateY(1px) rotate(1.5deg);
  }
  100% {
    transform: translateY(0) rotate(0);
  }
}

.join-btn {
  flex: 0 0 auto;
  width: auto;
  min-width: 72px;
  height: 44px;
  padding: 0 16px;
  font-size: 14px;
}

@container code-panel (min-width: 600px) {
  .panel-inner {
    flex-direction: row;
    justify-content: center;
    align-items: center;
    gap: 20px;
  }

  .label {
    font-size: 16px;
  }

  .entry {
    width: auto;
    margin: 0;
  }

  .entry > :first-child {
    flex: 0 0 244px;
  }
}
</style>